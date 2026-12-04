import { NextResponse } from 'next/server';
import { resolve4,resolveNs,resolveCname,resolve6 } from 'node:dns/promises';
import { db } from '../../../../../lib/db';
import { currentUser,membership } from '../../../../../lib/auth';
import { fail } from '../../../../../lib/http';
type C={params:Promise<{id:string}>};
async function lookup(fn:()=>Promise<string[]>) {
 try{return await fn();}catch(e) {
  const code=(e as NodeJS.ErrnoException).code;
  if(code==='ENODATA'||code==='ENOTFOUND'||code==='ENOTIMP'||code==='ENOTFOUND')return [];
  throw e;
 }
}
export async function GET(_req:Request,c:C) {
 const user=await currentUser();if(!user)return fail('Unauthorized',401);
 const m=await membership(user.id);if(!m)return fail('Forbidden',403);
 const {id}=await c.params;
 const {rows}=await db.query('SELECT hostname,method,status FROM domains WHERE id=$1 AND workspace_id=$2',[id,m.workspace_id]);
 if(!rows[0])return fail('Domain not found',404);
 const host=rows[0].hostname as string;
 try{
  const [a,aaaa,ns,cname]=await Promise.all([
   lookup(()=>resolve4(host)),lookup(()=>resolve6(host)),lookup(()=>resolveNs(host)),lookup(()=>resolveCname(host))
  ]);
  return NextResponse.json({hostname:host,connectionMethod:rows[0].method,domainStatus:rows[0].status,dns:{a,aaaa,ns,cname},checkedAt:new Date().toISOString(),note:'Read-only public DNS lookup. DNS records do not automatically prove ownership or SSL readiness.'});
 }catch(e){console.warn('DNS diagnostics lookup failed', (e as Error).message);return fail('DNS resolver unavailable; try again later',503);}
}
