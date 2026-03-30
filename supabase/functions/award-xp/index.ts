import { handleCors } from '../_shared/cors.ts';
import { adminClient, getServiceRoleKey, requireAuth } from '../_shared/auth.ts';
import { errorResponse, okResponse } from '../_shared/errors.ts';

const EVENT_XP: Record<string, number> = {
  session_verified: 200,
  email_verified: 150,
};

type AwardRequest = {
  event_type?: string;
  challenge_id?: string | null;
  user_id?: string;
};

Deno.serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST is supported');
  }

  let body: AwardRequest;
  try {
    body = (await req.json()) as AwardRequest;
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }

  const eventType = body.event_type;
  if (!eventType || !EVENT_XP[eventType]) {
    return errorResponse(400, 'INVALID_EVENT', 'Unsupported event_type');
  }

  try {
    const db = adminClient();
    const authHeader = req.headers.get('Authorization');
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const isServiceRole = bearer !== null && bearer === getServiceRoleKey();

    let userId: string;
    if (isServiceRole) {
      if (!body.user_id) {
        return errorResponse(400, 'MISSING_USER_ID', 'Service role calls must include user_id');
      }
      userId = body.user_id;
    } else {
      userId = await requireAuth(req);
    }

    // Idempotency: only one email verification reward per user.
    if (eventType === 'email_verified') {
      const { data: existing } = await db
        .from('user_xp_log')
        .select('id')
        .eq('user_id', userId)
        .eq('event_type', 'email_verified')
        .maybeSingle();

      if (existing) {
        return okResponse({ user_id: userId, event_type: eventType, awarded: 0, deduped: true });
      }
    }

    const { data: profile, error: profileErr } = await db
      .from('users')
      .select('xp')
      .eq('id', userId)
      .single();

    if (profileErr || !profile) {
      return errorResponse(404, 'USER_NOT_FOUND', 'Unable to locate user profile');
    }

    const xpBefore = profile.xp ?? 0;
    const xpDelta = EVENT_XP[eventType];
    const xpAfter = xpBefore + xpDelta;

    const { error: updateErr } = await db.from('users').update({ xp: xpAfter }).eq('id', userId);
    if (updateErr) {
      console.error('[award-xp] update user xp failed', updateErr);
      return errorResponse(500, 'XP_UPDATE_FAILED', 'Failed to update user xp');
    }

    const { error: logErr } = await db.from('user_xp_log').insert({
      user_id: userId,
      challenge_id: body.challenge_id ?? null,
      event_type: eventType,
      xp_before: xpBefore,
      xp_delta: xpDelta,
      xp_after: xpAfter,
      metadata: { source: 'edge_function' },
    });

    if (logErr) {
      console.error('[award-xp] insert log failed', logErr);
      return errorResponse(500, 'XP_LOG_FAILED', 'Failed to insert xp log');
    }

    return okResponse({
      user_id: userId,
      event_type: eventType,
      awarded: xpDelta,
      xp_before: xpBefore,
      xp_after: xpAfter,
      deduped: false,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[award-xp] unexpected error', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
  }
});
