import { NextResponse } from 'next/server';
import { db } from '../../../../lib/db';
import { currentUser,membership,canWrite } from '../../../../lib/auth';
import { domainPatch } from '../../../../lib/validators';
import { fail } from '../../../../lib/http';
import { rejectCrossOrigin } from '../../../../lib/request-security';
type Ctx={params:Promise<{id:string}>};
async function access(){const user=await currentUser();if(!user)return null;const m=await membership(user.id);return m?{user,m}:null;}
export async function GET(_req:Request,ctx:Ctx){
 const a=await access();if(!a)return fail('Unauthorized',401);const {id}=await ctx.params;
 const {rows}=await db.query('SELECT id,hostname,label,status,method,archived_at,created_at FROM domains WHERE id=$1 AND workspace_id=$2',[id,a.m.workspace_id]);
 return rows.length?NextResponse.json({domain:rows[0]}):fail('Domain not found',404);
}
export async function PATCH(req:Request,ctx:Ctx){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const a=await access();if(!a)return fail('Unauthorized',401);if(!canWrite(a.m.role))return fail('Forbidden',403);
 let input:unknown;try{input=await req.json();}catch{return fail('Invalid JSON');}const parsed=domainPatch.safeParse(input);if(!parsed.success)return fail('Invalid update');
 const {id}=await ctx.params;const {rows}=await db.query("UPDATE domains SET label=COALESCE($1,label), archived_at=CASE WHEN $2='archive' THEN now() WHEN $2='unarchive' THEN NULL ELSE archived_at END WHERE id=$3 AND workspace_id=$4 RETURNING id,hostname,label,status,method,archived_at,created_at",[parsed.data.label??null,parsed.data.action??null,id,a.m.workspace_id]);
 if(!rows.length)return fail('Domain not found',404);
 await db.query('INSERT INTO audit_logs(actor_id,workspace_id,action,entity_id) VALUES($1,$2,$3,$4)',[a.user.id,a.m.workspace_id,'domain.update',id]);
 return NextResponse.json({domain:rows[0]});
}
export async function DELETE(_req:Request,ctx:Ctx){
 const cross=rejectCrossOrigin(_req);if(cross)return cross;
 const a=await access();if(!a)return fail('Unauthorized',401);if(!canWrite(a.m.role))return fail('Forbidden',403);const {id}=await ctx.params;
 const res=await db.query('DELETE FROM domains WHERE id=$1 AND workspace_id=$2 RETURNING id',[id,a.m.workspace_id]);
 if(!res.rowCount)return fail('Domain not found',404);
 await db.query('INSERT INTO audit_logs(actor_id,workspace_id,action,entity_id) VALUES($1,$2,$3,$4)',[a.user.id,a.m.workspace_id,'domain.delete',id]);
 return NextResponse.json({success:true});
}
