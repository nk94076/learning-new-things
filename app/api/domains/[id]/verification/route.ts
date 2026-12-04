import { NextResponse } from 'next/server';
import { db } from '../../../../../lib/db';
import { currentUser, membership, canWrite } from '../../../../../lib/auth';
import { makeToken, tokenHash, recordName, recordValue, checkDnsTxt } from '../../../../../lib/domain-verification';
import { rejectCrossOrigin } from '../../../../../lib/request-security';
import { fail } from '../../../../../lib/http';
type Context = { params: Promise<{ id: string }> };
async function lookup(id: string, writeAccess = true) {
  const user = await currentUser(); if (!user) return null;
  const m = await membership(user.id); if (!m || (writeAccess && !canWrite(m.role))) return null;
  const { rows } = await db.query('SELECT id,hostname FROM domains WHERE id=$1 AND workspace_id=$2 AND archived_at IS NULL',[id,m.workspace_id]);
  return rows[0] ? { user, workspace: m.workspace_id, domain: rows[0] as {id:string;hostname:string} } : null;
}
/** Generates a new DNS TXT verification token; only the hash persists. */
export async function POST(req: Request, ctx: Context) {
  const cross = rejectCrossOrigin(req); if (cross) return cross;
  const {id} = await ctx.params;
  const a = await lookup(id); if (!a) return fail('Not found or forbidden',404);
  const token = makeToken();
  await db.query(`INSERT INTO domain_verifications(domain_id,token_hash,verified_at,issued_at)
    VALUES($1,$2,NULL,now())
    ON CONFLICT(domain_id) DO UPDATE SET token_hash=$2,verified_at=NULL,issued_at=now()`,[id,tokenHash(token)]);
  return NextResponse.json({name:recordName(a.domain.hostname),type:'TXT',value:recordValue(token),message:'Add this DNS record and then request verification. Generating a new token invalidates the old one.'});
}
/** Requests actual DNS TXT lookup, no automatic ownership approval. */
export async function PUT(req: Request, ctx: Context) {
  const cross = rejectCrossOrigin(req); if(cross) return cross;
  const {id} = await ctx.params;
  const a = await lookup(id); if(!a) return fail('Not found or forbidden',404);
  const {rows}=await db.query('SELECT token_hash FROM domain_verifications WHERE domain_id=$1',[id]);
  if(!rows[0])return fail('Generate verification token first',409);
  let verified=false;
  try{verified=await checkDnsTxt(a.domain.hostname,rows[0].token_hash);}catch(e){
    // NXDOMAIN and intermittent resolver errors must not mark a domain verified.
    console.warn('DNS verification query failed', (e as Error).message);
  }
  await db.query('UPDATE domain_verifications SET last_checked_at=now(),verified_at=CASE WHEN $2 THEN now() ELSE verified_at END WHERE domain_id=$1',[id,verified]);
  return NextResponse.json({verified,hostname:a.domain.hostname});
}
export async function GET(_req: Request, ctx: Context) {
  const {id}=await ctx.params;
  const a=await lookup(id,false);if(!a)return fail('Not found or forbidden',404);
  const {rows}=await db.query('SELECT issued_at,verified_at,last_checked_at FROM domain_verifications WHERE domain_id=$1',[id]);
  return NextResponse.json({verification:rows[0]??null,txtRecord:recordName(a.domain.hostname)});
}
