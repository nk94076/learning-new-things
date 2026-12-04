import { createHash } from 'node:crypto';
import { db } from './db';
import { fail } from './http';

/**
 * Requests with session cookies must have a same-origin Origin header on writes.
 * Use stricter CSRF tokens as a follow-up defense in depth before production.
 */
export function sameOrigin(req: Request): boolean {
  const origin=req.headers.get('origin');
  if(!origin)return false;
  try {
    const supplied=new URL(origin);
    const host=req.headers.get('host');
    if(!host)return false;
    const isLocal=/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
    if(isLocal)return supplied.protocol==='http:' && supplied.host.toLowerCase()===host.toLowerCase();
    const expected=process.env.APP_BASE_URL;
    if(!expected)return supplied.protocol==='https:' && supplied.host.toLowerCase()===host.toLowerCase();
    const canonical=new URL(expected);
    return supplied.origin===canonical.origin && canonical.host.toLowerCase()===host.toLowerCase();
  }catch{return false;}
}
export function rejectCrossOrigin(req: Request) {
  return sameOrigin(req) ? null : fail('Invalid request origin', 403);
}

/** Database-backed fixed-window throttle. Forwarded IP only trusted behind controlled Nginx. */
export async function throttle(req: Request, category: string, maximum = 8, windowSeconds = 900) {
  const address = req.headers.get('x-real-ip') || 'unknown';
  const key = createHash('sha256').update(category + ':' + address).digest('hex');
  const { rows } = await db.query(
    `INSERT INTO auth_rate_limits(bucket,attempts,expires_at)
     VALUES ($1,1,now()+($2::integer * interval '1 second'))
     ON CONFLICT(bucket) DO UPDATE SET
       attempts = CASE WHEN auth_rate_limits.expires_at < now() THEN 1 ELSE auth_rate_limits.attempts+1 END,
       expires_at = CASE WHEN auth_rate_limits.expires_at < now() THEN now()+($2::integer * interval '1 second') ELSE auth_rate_limits.expires_at END
     RETURNING attempts`, [key, windowSeconds]
  );
  if (rows[0].attempts > maximum) return fail('Too many attempts. Try again later.', 429);
  return null;
}
