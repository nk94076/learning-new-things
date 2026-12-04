import { NextResponse } from 'next/server';
import { createHash,randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '../../../lib/db';
import { currentUser,membership,canWrite } from '../../../lib/auth';
import { rejectCrossOrigin } from '../../../lib/request-security';
import { fail } from '../../../lib/http';
const inputSchema=z.object({label:z.string().trim().min(1).max(80),scopes:z.array(z.enum(['domains:read','domains:write','analytics:read','analytics:write'])).min(1).max(4)});
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
async function access(){
 const u=await currentUser();if(!u)return null;
 const m=await membership(u.id);return m?{u,m}:null;
}
export async function GET(){
 const a=await access();if(!a)return fail('Unauthorized',401);
 const {rows}=await db.query('SELECT id,label,scopes,created_at,revoked_at FROM api_keys WHERE workspace_id=$1 ORDER BY created_at DESC',[a.m.workspace_id]);
 return NextResponse.json({keys:rows,note:'API keys are generated and stored hashed, but bearer-key authorization for v1 endpoints is not enabled yet.'});
}
export async function POST(req:Request){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const a=await access();if(!a)return fail('Unauthorized',401);if(!canWrite(a.m.role))return fail('Forbidden',403);
 let body;try{body=await req.json();}catch{return fail('Invalid JSON');}
 const p=inputSchema.safeParse(body);if(!p.success)return fail('Invalid key configuration');
 const raw='tc_sk_'+randomBytes(32).toString('hex');
 const {rows}=await db.query('INSERT INTO api_keys(workspace_id,creator_id,label,key_hash,scopes) VALUES($1,$2,$3,$4,$5) RETURNING id,label,scopes,created_at',[a.m.workspace_id,a.u.id,p.data.label,digest(raw),p.data.scopes]);
 return NextResponse.json({key:rows[0],secret:raw,warning:'Copy now; the secret will not be shown again. It cannot authenticate APIs until key middleware is enabled.'},{status:201});
}
export async function DELETE(req:Request){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const a=await access();if(!a)return fail('Unauthorized',401);if(!canWrite(a.m.role))return fail('Forbidden',403);
 let body;try{body=await req.json();}catch{return fail('Invalid JSON');}
 const p=z.object({id:z.string().uuid()}).safeParse(body);if(!p.success)return fail('Invalid key ID');
 const res=await db.query('UPDATE api_keys SET revoked_at=now() WHERE id=$1 AND workspace_id=$2 AND revoked_at IS NULL',[p.data.id,a.m.workspace_id]);
 return NextResponse.json({revoked:Boolean(res.rowCount)});
}
