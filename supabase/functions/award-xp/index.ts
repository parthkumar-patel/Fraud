import { handleCors } from '../_shared/cors.ts';
import { adminClient, getServiceRoleKey, requireAuth } from '../_shared/auth.ts';
import { errorResponse, okResponse } from '../_shared/errors.ts';

const SUPPORTED_EVENTS = new Set(['session_verified', 'email_verified']);

type AwardRequest = {
  event_type?: string;
  challenge_id?: string | null;
  source_type?: string | null;
  source_id?: string | null;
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
  if (!eventType || !SUPPORTED_EVENTS.has(eventType)) {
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

    if (eventType === 'session_verified' && (!body.source_type || !body.source_id)) {
      return errorResponse(
        400,
        'MISSING_SOURCE',
        'session_verified requires source_type and source_id',
      );
    }

    const { data: progressionRows, error: progressionError } = await db.rpc(
      'apply_progression_event',
      {
        p_user_id: userId,
        p_event_type: eventType,
        p_challenge_id: body.challenge_id ?? null,
        p_source_type: body.source_type ?? null,
        p_source_id: body.source_id ?? null,
        p_metadata: { source: 'edge_function' },
      },
    );

    if (progressionError) {
      const message = progressionError.message ?? 'Failed to apply progression event';
      console.error('[award-xp] progression rpc failed', progressionError);

      if (message.includes('UNSUPPORTED_EVENT_TYPE')) {
        return errorResponse(400, 'INVALID_EVENT', 'Unsupported event_type');
      }
      if (message.includes('SESSION_SOURCE_REQUIRED')) {
        return errorResponse(
          400,
          'MISSING_SOURCE',
          'session_verified requires source_type and source_id',
        );
      }
      if (message.includes('USER_NOT_FOUND')) {
        return errorResponse(404, 'USER_NOT_FOUND', 'Unable to locate user profile');
      }

      return errorResponse(500, 'PROGRESSION_APPLY_FAILED', 'Failed to apply progression event');
    }

    const progression = progressionRows?.[0];
    if (!progression) {
      return errorResponse(500, 'PROGRESSION_EMPTY', 'Progression event returned no payload');
    }

    return okResponse({
      user_id: progression.user_id,
      event_type: progression.event_type,
      challenge_id: progression.challenge_id,
      awarded: progression.xp_delta,
      xp_before: progression.xp_before,
      xp_after: progression.xp_after,
      score_delta: progression.score_delta,
      fraud_score_before: progression.fraud_score_before,
      fraud_score_after: progression.fraud_score_after,
      level_before: progression.level_before,
      level_after: progression.level_after,
      tier_after: progression.tier_after,
      title_after: progression.title_after,
      idempotency_key: progression.idempotency_key,
      deduped: progression.deduped,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[award-xp] unexpected error', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
  }
});
