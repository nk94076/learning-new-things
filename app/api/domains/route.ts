import { NextResponse } from 'next/server';
import { db } from '../../../lib/db';
import { currentUser,membership,canWrite } from '../../../lib/auth';
import { domainInput } from '../../../lib/validators';
import { fail } from '../../../lib/http';
import { rejectCrossOrigin } from '../../../lib/request-security';
async function access(){const user=await currentUser();if(!user)return null;const m=await membership(user.id);return m?{user,m}:null;}
export async function GET(){
 const a=await access();if(!a)return fail('Unauthorized',401);
 const {rows}=await db.query('SELECT id,hostname,label,method,status,archived_at,created_at FROM domains WHERE workspace_id=$1 ORDER BY created_at DESC',[a.m.workspace_id]);
 return NextResponse.json({domains:rows});
}
export async function POST(req:Request){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const a=await access();if(!a)return fail('Unauthorized',401);if(!canWrite(a.m.role))return fail('Forbidden',403);
 let input:unknown;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const parsed=domainInput.safeParse(input);if(!parsed.success)return fail('Invalid hostname, label or method');
 try{
  const {rows}=await db.query('INSERT INTO domains(workspace_id,hostname,label,method) VALUES($1,$2,$3,$4) RETURNING id,hostname,label,method,status,created_at',[a.m.workspace_id,parsed.data.hostname,parsed.data.label,parsed.data.method]);
  await db.query('INSERT INTO audit_logs(actor_id,workspace_id,action,entity_id) VALUES($1,$2,$3,$4)',[a.user.id,a.m.workspace_id,'domain.create',rows[0].id]);
  return NextResponse.json({domain:rows[0]},{status:201});
 }catch(e){if((e as {code?:string}).code==='23505')return fail('Domain already exists',409);return fail('Unable to create domain',500);}
}
