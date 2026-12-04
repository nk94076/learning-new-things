import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../lib/db';
import { authenticateApiKey } from '../../../../lib/api-key-auth';
import { fail } from '../../../../lib/http';
const schema=z.object({
 domainId:z.string().uuid(),
 kind:z.enum(['page_view','conversion','error','test']),
 metadata:z.record(z.union([z.string().max(200),z.number().finite(),z.boolean()])).default({})
});
/** Server-side consent-aware event intake. Browser clients must not receive API keys. */
export async function POST(req:Request){
 const key=await authenticateApiKey(req,'analytics:write');if(!key)return fail('Missing or insufficient API key',401);
 let input;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const p=schema.safeParse(input);if(!p.success)return fail('Invalid event');
 const meta=JSON.stringify(p.data.metadata);
 if(meta.length>4000)return fail('Event metadata too large');
 const result=await db.query(`INSERT INTO domain_events(domain_id,kind,metadata)
 SELECT d.id,$3,$4::jsonb FROM domains d
 WHERE d.id=$1 AND d.workspace_id=$2 AND d.archived_at IS NULL RETURNING id`,
 [p.data.domainId,key.workspaceId,p.data.kind,meta]);
 if(!result.rowCount)return fail('Domain not found',404);
 return NextResponse.json({accepted:true},{status:202});
}
