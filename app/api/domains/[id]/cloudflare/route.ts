import { NextResponse } from 'next/server';
import { db } from '../../../../../lib/db';
import { currentUser,membership } from '../../../../../lib/auth';
import { cfGet,type Zone,type RecordInfo } from '../../../../../lib/cloudflare';
import { fail } from '../../../../../lib/http';
type C={params:Promise<{id:string}>};
export async function GET(_req:Request,c:C){
 const u=await currentUser();if(!u)return fail('Unauthorized',401);
 const m=await membership(u.id);if(!m)return fail('Forbidden',403);
 const {id}=await c.params;
 const {rows}=await db.query(`SELECT d.hostname,v.verified_at FROM domains d
 JOIN domain_verifications v ON v.domain_id=d.id
 WHERE d.id=$1 AND d.workspace_id=$2 AND d.archived_at IS NULL`,[id,m.workspace_id]);
 if(!rows.length)return fail('Generate domain verification first',409);
 if(!rows[0].verified_at)return fail('Verify domain ownership first',403);
 const hostname=rows[0].hostname as string;
 if(!process.env.CLOUDFLARE_API_TOKEN)return NextResponse.json({configured:false,note:'Set CLOUDFLARE_API_TOKEN on VPS to enable read-only zone status.'});
 try{
  const zones=await cfGet<Zone[]>('/zones?name='+encodeURIComponent(hostname)+'&per_page=1');
  const zone=zones.find(z=>z.name===hostname);
  if(!zone)return NextResponse.json({configured:true,zone:null,note:'No exact Cloudflare zone found for this hostname.'});
  const records=await cfGet<RecordInfo[]>('/zones/'+encodeURIComponent(zone.id)+'/dns_records?per_page=100');
  // Return only basic metadata needed for domain status UI.
  return NextResponse.json({configured:true,zone:{name:zone.name,status:zone.status,nameServers:zone.name_servers??[]},records:records.map(r=>({type:r.type,name:r.name,proxied:r.proxied??false,ttl:r.ttl??null})),readOnly:true});
 }catch(e){console.warn('Cloudflare lookup failed', (e as Error).message);return fail('Cloudflare lookup failed; check scoped token and account zone',502);}
}
