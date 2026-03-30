import { handleCors } from '../_shared/cors.ts';
import { requireAuth, adminClient } from '../_shared/auth.ts';
import { isInsideGeofence } from '../_shared/geofence.ts';
import { errorResponse, okResponse } from '../_shared/errors.ts';

interface EntryBody {
  challenge_id: string;
  lat: number;
  lng: number;
  accuracy_m: number;
}

Deno.serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST is supported');
  }

  try {
    const userId = await requireAuth(req);
    const db = adminClient();

    let body: EntryBody;
    try {
      body = await req.json();
    } catch {
      return errorResponse(400, 'INVALID_BODY', 'Request body must be valid JSON');
    }

    const { challenge_id, lat, lng, accuracy_m } = body;

    if (!challenge_id || lat === undefined || lng === undefined || accuracy_m === undefined) {
      return errorResponse(400, 'MISSING_FIELDS', 'challenge_id, lat, lng, accuracy_m required');
    }

    if (
      typeof challenge_id !== 'string' ||
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      typeof accuracy_m !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      !Number.isFinite(accuracy_m)
    ) {
      return errorResponse(400, 'INVALID_FIELDS', 'lat, lng, accuracy_m must be numbers');
    }

    if (accuracy_m > 50) {
      return errorResponse(400, 'GPS_ACCURACY', `GPS accuracy ${accuracy_m}m exceeds 50m limit`);
    }

    const { data: challenge, error: challengeErr } = await db
      .from('challenges')
      .select('id, geofence_polygon, status')
      .eq('id', challenge_id)
      .single();

    if (challengeErr || !challenge) {
      return errorResponse(404, 'CHALLENGE_NOT_FOUND', 'Challenge not found');
    }

    if (challenge.status !== 'active') {
      return errorResponse(400, 'CHALLENGE_INACTIVE', 'Challenge is not active');
    }

    if (!challenge.geofence_polygon) {
      return errorResponse(
        400,
        'GEOFENCE_NOT_CONFIGURED',
        'Challenge geofence is not configured yet',
      );
    }

    const inside = isInsideGeofence(lat, lng, challenge.geofence_polygon, 15);
    if (!inside) {
      return errorResponse(403, 'GEOFENCE_MISS', 'Location is not inside the challenge geofence');
    }

    const { data: member, error: memberErr } = await db
      .from('challenge_members')
      .select('id')
      .eq('challenge_id', challenge_id)
      .eq('user_id', userId)
      .maybeSingle();

    if (memberErr || !member) {
      return errorResponse(403, 'NOT_A_MEMBER', 'You are not a member of this challenge');
    }

    const today = new Date().toISOString().split('T')[0];
    const { data: existingSession, error: existingSessionErr } = await db
      .from('geofence_sessions')
      .select('id, camera_session_token')
      .eq('challenge_id', challenge_id)
      .eq('user_id', userId)
      .eq('session_date', today)
      .eq('status', 'active')
      .maybeSingle();

    if (existingSessionErr) {
      console.error('[geofence-entry] Existing session lookup failed:', existingSessionErr);
      return errorResponse(500, 'SESSION_LOOKUP_FAILED', 'Failed to load the current session');
    }

    if (existingSession) {
      return okResponse({
        inside: true,
        camera_session_token: existingSession.camera_session_token,
        session_id: existingSession.id,
        message: 'Session already active. Timer still running.',
      });
    }

    const cameraSessionToken = crypto.randomUUID();
    const sessionToken = crypto.randomUUID();
    const now = new Date().toISOString();

    const { data: newSession, error: insertErr } = await db
      .from('geofence_sessions')
      .insert({
        user_id: userId,
        challenge_id,
        session_token: sessionToken,
        camera_session_token: cameraSessionToken,
        status: 'active',
        session_date: today,
        entered_at: now,
        last_ping_at: now,
        ping_count: 1,
        entry_lat: lat,
        entry_lng: lng,
      })
      .select('id')
      .single();

    if (insertErr || !newSession) {
      console.error('[geofence-entry] Insert failed:', insertErr);
      return errorResponse(500, 'SESSION_CREATE_FAILED', 'Failed to create geofence session');
    }

    return okResponse({
      inside: true,
      camera_session_token: cameraSessionToken,
      session_id: newSession.id,
      message: 'Timer started. Keep the session clean and stay inside the zone.',
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[geofence-entry] Unexpected error:', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
  }
});
