import { handleCors, corsHeaders } from '../_shared/cors.ts';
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
  // Handle CORS preflight
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST is supported');
  }

  try {
    // 1. Verify JWT → get user_id
    const userId = await requireAuth(req);
    const db = adminClient();

    // 2. Parse + validate body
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

    if (typeof lat !== 'number' || typeof lng !== 'number' || typeof accuracy_m !== 'number') {
      return errorResponse(400, 'INVALID_FIELDS', 'lat, lng, accuracy_m must be numbers');
    }

    // 3. GPS accuracy check
    if (accuracy_m > 50) {
      return errorResponse(400, 'GPS_ACCURACY', `GPS accuracy ${accuracy_m}m exceeds 50m limit`);
    }

    // 4. Load challenge + geofence polygon
    const { data: challenge, error: challengeErr } = await db
      .from('challenges')
      .select('id, name, geofence_polygon, min_session_minutes, status')
      .eq('id', challenge_id)
      .single();

    if (challengeErr || !challenge) {
      return errorResponse(404, 'CHALLENGE_NOT_FOUND', 'Challenge not found');
    }

    if (challenge.status !== 'active') {
      return errorResponse(400, 'CHALLENGE_INACTIVE', 'Challenge is not active');
    }

    // 5. Server-side geofence re-validation with 15m buffer
    const inside = isInsideGeofence(lat, lng, challenge.geofence_polygon, 15);
    if (!inside) {
      return errorResponse(403, 'GEOFENCE_MISS', 'Location is not inside the challenge geofence');
    }

    // 6. Verify user is a challenge member
    const { data: member, error: memberErr } = await db
      .from('challenge_members')
      .select('id, status')
      .eq('challenge_id', challenge_id)
      .eq('user_id', userId)
      .single();

    if (memberErr || !member) {
      return errorResponse(403, 'NOT_A_MEMBER', 'You are not a member of this challenge');
    }

    if (member.status !== 'active') {
      return errorResponse(403, 'MEMBER_INACTIVE', 'Your challenge membership is not active');
    }

    // 7. Check no existing active session today
    const today = new Date().toISOString().split('T')[0];
    const { data: existingSession } = await db
      .from('geofence_sessions')
      .select('id, status')
      .eq('challenge_id', challenge_id)
      .eq('user_id', userId)
      .eq('session_date', today)
      .eq('status', 'active')
      .maybeSingle();

    if (existingSession) {
      // Return the existing session token rather than creating a duplicate
      return okResponse({
        inside: true,
        camera_session_token: existingSession.camera_session_token,
        session_id: existingSession.id,
        message: 'Session already active. Timer still running.',
      });
    }

    // 8. Generate tokens
    const cameraSessionToken = crypto.randomUUID();
    const sessionToken = crypto.randomUUID();

    // 9. Insert geofence_sessions row
    const { data: newSession, error: insertErr } = await db
      .from('geofence_sessions')
      .insert({
        user_id: userId,
        challenge_id,
        session_token: sessionToken,
        camera_session_token: cameraSessionToken,
        status: 'active',
        session_date: today,
        entered_at: new Date().toISOString(),
        gps_lat_entry: lat,
        gps_lng_entry: lng,
        accuracy_m_entry: accuracy_m,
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
      message: "Finally showed up? Timer started. Don't ghost.",
    });
  } catch (err) {
    if (err instanceof Response) return err; // Re-throw structured errors
    console.error('[geofence-entry] Unexpected error:', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
  }
});
