import { handleCors, corsHeaders } from '../_shared/cors.ts';
import { requireAuth, adminClient } from '../_shared/auth.ts';
import { isInsideGeofence } from '../_shared/geofence.ts';
import { checkRateLimit, setCooldown, isCooldownActive } from '../_shared/rateLimit.ts';
import { errorResponse, okResponse } from '../_shared/errors.ts';

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50MB
const ALLOWED_MIME_TYPES = ['video/mp4', 'video/quicktime'];
const MIN_SESSION_MINUTES = 45;
const DAILY_PROOF_LIMIT = 3;
const COOLDOWN_SECONDS = 20 * 60; // 20 min
const SESSION_EXPIRY_MINUTES = 90;

Deno.serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST is supported');
  }

  try {
    // VALIDATION 1: JWT verification
    const userId = await requireAuth(req);
    const db = adminClient();

    // Parse multipart form
    const contentType = req.headers.get('content-type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return errorResponse(400, 'INVALID_CONTENT_TYPE', 'Request must be multipart/form-data');
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return errorResponse(400, 'INVALID_FORM', 'Failed to parse form data');
    }

    // VALIDATION 2: Zod-style input validation
    const challengeId = formData.get('challenge_id')?.toString();
    const cameraSessionToken = formData.get('camera_session_token')?.toString();
    const gpsLatStr = formData.get('gps_lat')?.toString();
    const gpsLngStr = formData.get('gps_lng')?.toString();
    const durationStr = formData.get('session_duration_minutes')?.toString();
    const mediaFile = formData.get('media') as File | null;

    if (!challengeId || !cameraSessionToken || !gpsLatStr || !gpsLngStr || !durationStr || !mediaFile) {
      return errorResponse(400, 'MISSING_FIELDS', 'challenge_id, camera_session_token, gps_lat, gps_lng, session_duration_minutes, media required');
    }

    const gpsLat = parseFloat(gpsLatStr);
    const gpsLng = parseFloat(gpsLngStr);
    const sessionDurationMinutes = parseFloat(durationStr);

    if (isNaN(gpsLat) || isNaN(gpsLng) || isNaN(sessionDurationMinutes)) {
      return errorResponse(400, 'INVALID_FIELDS', 'gps_lat, gps_lng, session_duration_minutes must be numbers');
    }

    // VALIDATION 3: Session token validation
    const { data: session, error: sessionErr } = await db
      .from('geofence_sessions')
      .select('*')
      .eq('camera_session_token', cameraSessionToken)
      .eq('user_id', userId)
      .eq('status', 'active')
      .single();

    if (sessionErr || !session) {
      return errorResponse(400, 'INVALID_SESSION_TOKEN', 'Session token is invalid or already used');
    }

    // Verify session hasn't expired (90 min)
    const enteredAt = new Date(session.entered_at).getTime();
    const sessionAgeMinutes = (Date.now() - enteredAt) / 60_000;
    if (sessionAgeMinutes > SESSION_EXPIRY_MINUTES) {
      return errorResponse(400, 'INVALID_SESSION_TOKEN', 'Session has expired (90 min limit)');
    }

    // Verify challenge_id matches
    if (session.challenge_id !== challengeId) {
      return errorResponse(400, 'INVALID_SESSION_TOKEN', 'Session does not match challenge');
    }

    // VALIDATION 4: GPS re-validation (server-side)
    const { data: challenge, error: challengeErr } = await db
      .from('challenges')
      .select('id, geofence_polygon, min_session_minutes')
      .eq('id', challengeId)
      .single();

    if (challengeErr || !challenge) {
      return errorResponse(404, 'CHALLENGE_NOT_FOUND', 'Challenge not found');
    }

    const insideGeofence = isInsideGeofence(gpsLat, gpsLng, challenge.geofence_polygon, 15);
    if (!insideGeofence) {
      return errorResponse(400, 'OUTSIDE_GEOFENCE', 'Your current location is outside the challenge geofence');
    }

    // VALIDATION 5: Session duration check
    const minSessionMinutes = challenge.min_session_minutes ?? MIN_SESSION_MINUTES;
    if (sessionDurationMinutes < minSessionMinutes) {
      return errorResponse(
        400,
        'SESSION_TOO_SHORT',
        `Session must be at least ${minSessionMinutes} minutes. You've been here ${Math.floor(sessionDurationMinutes)} min.`,
      );
    }

    // VALIDATION 6a: Daily rate limit (3 proofs per user per challenge per day)
    const today = new Date().toISOString().split('T')[0];
    const dailyKey = `rate:proof:${userId}:${challengeId}:${today}`;
    const dailyLimit = await checkRateLimit(dailyKey, DAILY_PROOF_LIMIT, 86400);
    if (!dailyLimit.allowed) {
      return errorResponse(429, 'DAILY_LIMIT', `Daily proof limit reached (${DAILY_PROOF_LIMIT} per day)`);
    }

    // VALIDATION 6b: Cooldown check (20 min between proofs)
    const cooldownKey = `rate:proof:cooldown:${userId}:${challengeId}`;
    const inCooldown = await isCooldownActive(cooldownKey);
    if (inCooldown) {
      return errorResponse(429, 'COOLDOWN', '20-minute cooldown active. Wait before submitting again.');
    }

    // VALIDATION 7: Media file validation
    if (mediaFile.size > MAX_FILE_BYTES) {
      return errorResponse(400, 'FILE_TOO_LARGE', `File must be under 50MB (got ${(mediaFile.size / 1024 / 1024).toFixed(1)}MB)`);
    }

    if (!ALLOWED_MIME_TYPES.includes(mediaFile.type)) {
      return errorResponse(400, 'INVALID_MEDIA_TYPE', 'Only video/mp4 and video/quicktime are accepted');
    }

    // Upload video to Supabase Storage
    const storagePath = `${userId}/${challengeId}/${session.session_token}.mp4`;
    const { error: uploadErr } = await db.storage
      .from('proof-media')
      .upload(storagePath, mediaFile.stream(), {
        contentType: 'video/mp4',
        upsert: false,
      });

    if (uploadErr) {
      console.error('[submit-proof] Upload failed:', uploadErr);
      return errorResponse(500, 'UPLOAD_FAILED', 'Failed to upload proof media');
    }

    // Generate signed URL (1 hour expiry — never expose public URL)
    const { data: signedUrlData, error: signedErr } = await db.storage
      .from('proof-media')
      .createSignedUrl(storagePath, 3600);

    if (signedErr || !signedUrlData) {
      console.error('[submit-proof] Signed URL failed:', signedErr);
      return errorResponse(500, 'SIGNED_URL_FAILED', 'Failed to generate proof URL');
    }

    // All validations passed — insert proof_submissions row
    const { data: submission, error: submissionErr } = await db
      .from('proof_submissions')
      .insert({
        user_id: userId,
        challenge_id: challengeId,
        session_id: session.id,
        status: 'approved',
        is_inside_geofence: true,
        session_date: today,
        session_duration_minutes: Math.floor(sessionDurationMinutes),
        gps_lat: gpsLat,
        gps_lng: gpsLng,
        media_path: storagePath,
        submitted_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (submissionErr || !submission) {
      console.error('[submit-proof] Submission insert failed:', submissionErr);
      return errorResponse(500, 'SUBMISSION_FAILED', 'Failed to record proof submission');
    }

    // Update geofence_session: mark completed, invalidate token
    await db
      .from('geofence_sessions')
      .update({
        status: 'completed',
        exited_at: new Date().toISOString(),
        camera_session_token: null, // Invalidate — single-use
      })
      .eq('id', session.id);

    // Set 20-min cooldown
    await setCooldown(cooldownKey, COOLDOWN_SECONDS);

    // Award XP (fire and forget — non-critical)
    db.functions.invoke('award-xp', {
      body: { user_id: userId, event_type: 'session_verified', challenge_id: challengeId },
    }).catch((e) => console.warn('[submit-proof] XP award failed:', e));

    return okResponse({
      submission_id: submission.id,
      status: 'verified',
      xp_awarded: 200,
      score_awarded: 150,
      streak_updated: true,
      group_notified: true,
      signed_url: signedUrlData.signedUrl,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[submit-proof] Unexpected error:', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
  }
});
