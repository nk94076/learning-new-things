import { createHash, randomBytes } from 'node:crypto';
import { resolveTxt } from 'node:dns/promises';
export const makeToken = () => randomBytes(24).toString('hex');
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
export const recordName = (hostname: string) => '_trafficcloud-verify.' + hostname;
export const recordValue = (token: string) => 'trafficcloud-verification=' + token;
export async function checkDnsTxt(hostname: string, hashedToken: string): Promise<boolean> {
  const records = await resolveTxt(recordName(hostname));
  return records.some(chunks => {
    const joined = chunks.join('');
    if (!joined.startsWith('trafficcloud-verification=')) return false;
    return tokenHash(joined.slice('trafficcloud-verification='.length)) === hashedToken;
  });
}
