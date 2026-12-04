import { NextResponse } from 'next/server';
import {z} from 'zod';
import {isIP} from 'node:net';
import {db} from '../../../../../lib/db';
import {currentUser,membership,canWrite} from '../../../../../lib/auth';
import {cfGet,cfPost,type Zone} from '../../../../../lib/cloudflare';
import {rejectCrossOrigin} from '../../../../../lib/request-security';
import {fail} from '../../../../../lib/http';
const bodySchema=z.object({
 name:z.string().trim().toLowerCase().min(1).max(63).regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/),
 type:z.enum(['A','AAAA','CNAME','TXT']),
 content:z.string().trim().min(1).max(512),
 confirm:z.literal(true)
});
type C={params:Promise<{id:string}>};
export async function POST(req:Request,c:C){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 if(process.env.ENABLE_CLOUDFLARE_WRITES!=='true')return fail('Cloudflare DNS changes disabled by administrator',403);
 const user=await currentUser();if(!user)return fail('Unauthorized',401);
 const member=await membership(user.id);if(!member||!canWrite(member.role))return fail('Forbidden',403);
 const {id}=await c.params;
 const domain=await db.query(`SELECT d.hostname FROM domains d
 JOIN domain_verifications v ON v.domain_id=d.id AND v.verified_at IS NOT NULL
 WHERE d.id=$1 AND d.workspace_id=$2 AND d.archived_at IS NULL`,[id,member.workspace_id]);
 if(!domain.rowCount)return fail('Verified domain required',403);
 let input:unknown;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const p=bodySchema.safeParse(input);if(!p.success)return fail('Invalid DNS record parameters');
 const d=p.data;
 if(d.type==='A'&&isIP(d.content)!==4)return fail('Invalid IPv4 address');
 if(d.type==='AAAA'&&isIP(d.content)!==6)return fail('Invalid IPv6 address');
 if(d.type==='CNAME'&&!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\.?$/.test(d.content.toLowerCase()))return fail('Invalid CNAME destination');
 if(d.type==='TXT'&&d.content.length>255)return fail('TXT record too long');
 const host=domain.rows[0].hostname as string;
 try{
  const zones=await cfGet<Zone[]>('/zones?name='+encodeURIComponent(host)+'&per_page=1');
  const zone=zones.find(z=>z.name===host);
  if(!zone)return fail('Matching authorized Cloudflare zone not found',404);
  const record=await cfPost<{id:string;name:string;type:string}>('/zones/'+encodeURIComponent(zone.id)+'/dns_records',{
    type:d.type,name:d.name+'.'+host,content:d.content,ttl:1,proxied:false
  });
  await db.query('INSERT INTO audit_logs(actor_id,workspace_id,action,entity_id) VALUES($1,$2,$3,$4)',[user.id,member.workspace_id,'dns.record_create',record.id]);
  return NextResponse.json({record:{id:record.id,name:record.name,type:record.type},warning:'Live DNS change created. Verify propagation and record correctness.'},{status:201});
 }catch(e){console.warn('DNS create failed:',(e as Error).message);return fail('Cloudflare DNS change failed; check scoped token permissions',502);}
}
