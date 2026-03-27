import { corsHeaders } from './cors.ts';

export interface ErrorBody {
  error: string;
  code: string;
}

/**
 * Creates a JSON error Response with consistent shape { error, code }.
 * Throw this from any Edge Function to return a structured error.
 */
export function errorResponse(status: number, code: string, error: string): Response {
  return new Response(JSON.stringify({ error, code } satisfies ErrorBody), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function okResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
