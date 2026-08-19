import { adminClient, getServiceRoleKey, requireAuth } from '../_shared/auth.ts';
import { handleCors } from '../_shared/cors.ts';
import { errorResponse, okResponse } from '../_shared/errors.ts';

type MemberAction = 'ice_cream_confirmed' | 'reel_submitted' | 'custom_resolution_submitted';
type AdminAction = 'approve' | 'reject' | 'reopen';
type PenaltyAction = MemberAction | AdminAction;

type RequestBody = {
  penalty_id?: string;
  action?: PenaltyAction;
  social_url?: string | null;
  submission_note?: string | null;
  review_notes?: string | null;
  user_id?: string;
};

type PenaltyRow = {
  id: string;
  challenge_id: string;
  user_id: string;
  member_id: string | null;
  penalty_type: string;
  penalty_description: string | null;
  status: string | null;
  fulfilled_at: string | null;
  resolution_type: string | null;
  resolution_payload: Record<string, unknown> | null;
  review_notes: string | null;
  challenges: {
    id: string;
    name: string;
    stake_type: string;
    stake_description: string | null;
  } | null;
  users: {
    display_name: string | null;
    username: string | null;
  } | null;
};

function normalizeHttpsUrl(rawUrl: string) {
  const candidate = rawUrl.trim();
  const withProtocol = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
  const url = new URL(withProtocol);

  if (url.protocol !== 'https:') {
    throw new Error('Links must use HTTPS.');
  }

  return url;
}

function isInstagramHost(hostname: string) {
  return hostname === 'instagram.com' || hostname.endsWith('.instagram.com');
}

function isTikTokHost(hostname: string) {
  return hostname === 'tiktok.com' || hostname.endsWith('.tiktok.com');
}

function isYoutubeHost(hostname: string) {
  return hostname === 'youtu.be' || hostname === 'youtube.com' || hostname.endsWith('.youtube.com');
}

function getPenaltyOwnerLabel(user: PenaltyRow['users']) {
  return user?.display_name?.trim() || user?.username?.trim() || 'Pack member';
}

function isMemberAction(action: PenaltyAction): action is MemberAction {
  return (
    action === 'ice_cream_confirmed' ||
    action === 'reel_submitted' ||
    action === 'custom_resolution_submitted'
  );
}

async function requireChallengeAdmin(
  db: ReturnType<typeof adminClient>,
  userId: string,
  challengeId: string,
) {
  const { data, error } = await db
    .from('challenge_members')
    .select('id, role')
    .eq('challenge_id', challengeId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.role !== 'admin') {
    throw errorResponse(403, 'FORBIDDEN', 'Only pack admins can review penalties.');
  }
}

async function insertSystemMessage(
  db: ReturnType<typeof adminClient>,
  input: {
    challengeId: string;
    userId: string;
    eventType: string;
    content: string;
    metadata: Record<string, unknown>;
  },
) {
  const { error } = await db.from('pack_messages').insert({
    challenge_id: input.challengeId,
    user_id: input.userId,
    message_type: 'system',
    is_system_message: true,
    system_event_type: input.eventType,
    content: input.content,
    metadata: input.metadata,
  });

  if (error) {
    throw new Error(error.message);
  }
}

Deno.serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST is supported');
  }

  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }

  if (!body.penalty_id) {
    return errorResponse(400, 'MISSING_PENALTY_ID', 'penalty_id is required');
  }
  if (!body.action) {
    return errorResponse(400, 'MISSING_ACTION', 'action is required');
  }

  try {
    const db = adminClient();
    const authHeader = req.headers.get('Authorization');
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const isServiceRole = bearer !== null && bearer === getServiceRoleKey();

    let actorUserId: string;
    if (isServiceRole) {
      if (!body.user_id) {
        return errorResponse(400, 'MISSING_USER_ID', 'Service role calls must include user_id');
      }
      actorUserId = body.user_id;
    } else {
      actorUserId = await requireAuth(req);
    }

    const { data: penaltyData, error: penaltyError } = await db
      .from('penalties')
      .select(
        'id, challenge_id, user_id, member_id, penalty_type, penalty_description, status, fulfilled_at, resolution_type, resolution_payload, review_notes, challenges(id, name, stake_type, stake_description), users(display_name, username)',
      )
      .eq('id', body.penalty_id)
      .single();

    if (penaltyError) {
      if (penaltyError.code === 'PGRST116') {
        return errorResponse(404, 'PENALTY_NOT_FOUND', 'Penalty could not be found');
      }
      throw new Error(penaltyError.message);
    }

    const penalty = penaltyData as PenaltyRow;
    const challenge = penalty.challenges;
    if (!challenge) {
      return errorResponse(500, 'CHALLENGE_MISSING', 'Penalty challenge context is unavailable');
    }

    if (isMemberAction(body.action)) {
      if (actorUserId !== penalty.user_id) {
        return errorResponse(403, 'FORBIDDEN', 'You can only resolve your own penalties.');
      }

      if (penalty.status === 'resolved') {
        return okResponse({
          penalty_id: penalty.id,
          status: penalty.status,
          deduped: true,
        });
      }

      if (penalty.status === 'submitted' && penalty.resolution_type === body.action) {
        return okResponse({
          penalty_id: penalty.id,
          status: penalty.status,
          deduped: true,
        });
      }

      if (penalty.status !== 'issued' && penalty.status !== 'rejected') {
        return errorResponse(
          409,
          'INVALID_STATUS',
          'This penalty is not ready for a new member submission.',
        );
      }

      const payload: Record<string, unknown> = {
        ...(penalty.resolution_payload ?? {}),
        challenge_stake_type: challenge.stake_type,
      };

      if (challenge.stake_type === 'ice_cream') {
        if (body.action !== 'ice_cream_confirmed') {
          return errorResponse(
            400,
            'INVALID_ACTION',
            'Ice cream penalties only accept ice_cream_confirmed.',
          );
        }
      }

      if (challenge.stake_type === 'squats_reel') {
        if (body.action !== 'reel_submitted') {
          return errorResponse(
            400,
            'INVALID_ACTION',
            'Squats reel penalties only accept reel_submitted.',
          );
        }
        const socialUrl = body.social_url?.trim();
        if (!socialUrl) {
          return errorResponse(400, 'MISSING_SOCIAL_URL', 'A reel URL is required.');
        }
        const normalizedUrl = normalizeHttpsUrl(socialUrl);
        const hostname = normalizedUrl.hostname.toLowerCase();
        if (!isInstagramHost(hostname) && !isTikTokHost(hostname) && !isYoutubeHost(hostname)) {
          return errorResponse(
            400,
            'INVALID_SOCIAL_URL',
            'Reel submissions must use Instagram, TikTok, or YouTube.',
          );
        }
        payload.social_url = normalizedUrl.toString();
      }

      if (challenge.stake_type === 'custom_vote') {
        if (body.action !== 'custom_resolution_submitted') {
          return errorResponse(
            400,
            'INVALID_ACTION',
            'Custom penalties only accept custom_resolution_submitted.',
          );
        }
        const submissionNote = body.submission_note?.trim() ?? '';
        if (submissionNote.length < 8) {
          return errorResponse(
            400,
            'MISSING_SUBMISSION_NOTE',
            'A short explanation is required for custom penalty submissions.',
          );
        }
        payload.submission_note = submissionNote;
        if (body.social_url?.trim()) {
          payload.social_url = normalizeHttpsUrl(body.social_url).toString();
        }
      }

      if (challenge.stake_type === 'ice_cream' && body.submission_note?.trim()) {
        payload.submission_note = body.submission_note.trim();
      }

      const { error: updateError } = await db
        .from('penalties')
        .update({
          status: 'submitted',
          resolution_type: body.action,
          resolution_payload: payload,
          resolution_submitted_at: new Date().toISOString(),
          review_notes: null,
          resolved_by: null,
        })
        .eq('id', penalty.id);

      if (updateError) {
        throw new Error(updateError.message);
      }

      return okResponse({
        penalty_id: penalty.id,
        status: 'submitted',
        resolution_type: body.action,
        deduped: false,
      });
    }

    await requireChallengeAdmin(db, actorUserId, penalty.challenge_id);

    if (body.action === 'approve') {
      if (penalty.status === 'resolved') {
        return okResponse({
          penalty_id: penalty.id,
          status: 'resolved',
          deduped: true,
        });
      }

      if (penalty.status !== 'submitted') {
        return errorResponse(
          409,
          'INVALID_STATUS',
          'Only submitted penalties can be approved.',
        );
      }

      const { error: approveError } = await db
        .from('penalties')
        .update({
          status: 'resolved',
          fulfilled_at: new Date().toISOString(),
          resolved_by: actorUserId,
          review_notes: body.review_notes?.trim() || null,
        })
        .eq('id', penalty.id);

      if (approveError) {
        throw new Error(approveError.message);
      }

      if (penalty.member_id) {
        const { data: memberData, error: memberError } = await db
          .from('challenge_members')
          .select('total_penalties_paid')
          .eq('id', penalty.member_id)
          .single();

        if (memberError) {
          throw new Error(memberError.message);
        }

        const { error: memberUpdateError } = await db
          .from('challenge_members')
          .update({
            total_penalties_paid: Math.max(1, (memberData.total_penalties_paid ?? 0) + 1),
          })
          .eq('id', penalty.member_id);

        if (memberUpdateError) {
          throw new Error(memberUpdateError.message);
        }
      }

      const ownerLabel = getPenaltyOwnerLabel(penalty.users);
      await insertSystemMessage(db, {
        challengeId: penalty.challenge_id,
        userId: penalty.user_id,
        eventType: 'penalty_resolved',
        content: `${ownerLabel} cleared the ${penalty.penalty_type.replace(/_/g, ' ')} tax.`,
        metadata: {
          penalty_id: penalty.id,
          resolution_type: penalty.resolution_type,
        },
      });

      return okResponse({
        penalty_id: penalty.id,
        status: 'resolved',
        deduped: false,
      });
    }

    if (body.action === 'reject') {
      const reviewNotes = body.review_notes?.trim() ?? '';
      if (reviewNotes.length < 4) {
        return errorResponse(
          400,
          'MISSING_REVIEW_NOTES',
          'Rejecting a penalty requires a short review note.',
        );
      }

      if (penalty.status !== 'submitted') {
        return errorResponse(
          409,
          'INVALID_STATUS',
          'Only submitted penalties can be rejected.',
        );
      }

      const { error: rejectError } = await db
        .from('penalties')
        .update({
          status: 'rejected',
          review_notes: reviewNotes,
          resolved_by: actorUserId,
        })
        .eq('id', penalty.id);

      if (rejectError) {
        throw new Error(rejectError.message);
      }

      return okResponse({
        penalty_id: penalty.id,
        status: 'rejected',
        deduped: false,
      });
    }

    if (penalty.status === 'issued') {
      return okResponse({
        penalty_id: penalty.id,
        status: 'issued',
        deduped: true,
      });
    }

    const updates: Record<string, unknown> = {
      status: 'issued',
      fulfilled_at: null,
      resolved_by: null,
    };

    if (penalty.status === 'resolved' && penalty.member_id) {
      const { data: memberData, error: memberError } = await db
        .from('challenge_members')
        .select('total_penalties_paid')
        .eq('id', penalty.member_id)
        .single();

      if (memberError) {
        throw new Error(memberError.message);
      }

      const { error: memberUpdateError } = await db
        .from('challenge_members')
        .update({
          total_penalties_paid: Math.max(0, (memberData.total_penalties_paid ?? 0) - 1),
        })
        .eq('id', penalty.member_id);

      if (memberUpdateError) {
        throw new Error(memberUpdateError.message);
      }
    }

    const { error: reopenError } = await db.from('penalties').update(updates).eq('id', penalty.id);

    if (reopenError) {
      throw new Error(reopenError.message);
    }

    const ownerLabel = getPenaltyOwnerLabel(penalty.users);
    await insertSystemMessage(db, {
      challengeId: penalty.challenge_id,
      userId: penalty.user_id,
      eventType: 'penalty_reopened',
      content: `${ownerLabel}'s ${penalty.penalty_type.replace(/_/g, ' ')} tax is back in play.`,
      metadata: {
        penalty_id: penalty.id,
      },
    });

    return okResponse({
      penalty_id: penalty.id,
      status: 'issued',
      deduped: false,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[resolve-penalty] unexpected error', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
  }
});
