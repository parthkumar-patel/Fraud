import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { errorResponse } from './errors.ts';

export function getServiceRoleKey() {
  return (
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
    Deno.env.get('SERVICE_ROLE_KEY') ??
    ''
  );
}

/**
 * Verifies the JWT from the Authorization header and returns the authenticated user_id.
 * Throws a 401 response if the token is missing or invalid.
 */
export async function requireAuth(req: Request): Promise<string> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    throw errorResponse(401, 'UNAUTHORIZED', 'Missing or invalid Authorization header');
  }

  const token = authHeader.slice(7);
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw errorResponse(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  return user.id;
}

/**
 * Returns a Supabase admin client using the service role key.
 * Only used server-side in Edge Functions.
 */
export function adminClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    getServiceRoleKey(),
    { auth: { persistSession: false } },
  );
}
