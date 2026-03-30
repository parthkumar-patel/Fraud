import { handleCors } from '../_shared/cors.ts';
import { requireAuth } from '../_shared/auth.ts';
import { errorResponse } from '../_shared/errors.ts';

const LIVE_PROOF_DISABLED_MESSAGE =
  'Live video proof submission is fenced off in this build while the proof migration is still pending. Use the current in-app photo proof flow instead.';

Deno.serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST is supported');
  }

  try {
    await requireAuth(req);

    return errorResponse(409, 'LIVE_PROOF_DISABLED', LIVE_PROOF_DISABLED_MESSAGE);
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[submit-proof] Unexpected error:', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
  }
});
