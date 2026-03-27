/**
 * Upstash Redis sliding-window rate limiter for Edge Functions.
 * Uses the Upstash Redis REST API directly (no npm dependency needed in Deno).
 */

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetIn: number;
}

async function redisCommand(command: string[]): Promise<unknown> {
  const url = Deno.env.get('UPSTASH_REDIS_REST_URL');
  const token = Deno.env.get('UPSTASH_REDIS_REST_TOKEN');

  if (!url || !token) {
    throw new Error('Missing Upstash Redis credentials');
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });

  const data = await res.json();
  return data.result;
}

/**
 * Check if a key has exceeded maxRequests within windowSeconds.
 * Uses Redis INCR + EXPIRE pattern (approximate sliding window).
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const count = (await redisCommand(['INCR', key])) as number;

  if (count === 1) {
    // First request — set expiry
    await redisCommand(['EXPIRE', key, String(windowSeconds)]);
  }

  const ttl = (await redisCommand(['TTL', key])) as number;

  return {
    allowed: count <= maxRequests,
    remaining: Math.max(0, maxRequests - count),
    resetIn: ttl > 0 ? ttl : windowSeconds,
  };
}

/**
 * Set a cooldown key that expires after ttlSeconds.
 * Used to enforce submission cooldown after a proof is submitted.
 */
export async function setCooldown(key: string, ttlSeconds: number): Promise<void> {
  await redisCommand(['SETEX', key, String(ttlSeconds), '1']);
}

/**
 * Check if a cooldown key exists (i.e., user is in cooldown).
 */
export async function isCooldownActive(key: string): Promise<boolean> {
  const result = await redisCommand(['EXISTS', key]);
  return result === 1;
}
