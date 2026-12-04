import { NextResponse } from 'next/server';
import { db } from '../../../lib/db';
import { currentUser,membership } from '../../../lib/auth';
import { fail } from '../../../lib/http';
export async function GET(req:Request){
 const u=await currentUser();if(!u)return fail('Unauthorized',401);
 const m=await membership(u.id);if(!m||m.role!=='owner')return fail('Owner access required',403);
 const pageRaw=Number(new URL(req.url).searchParams.get('page')||'1');
 if(!Number.isSafeInteger(pageRaw)||pageRaw<1||pageRaw>10000)return fail('Invalid page');
 const limit=50;
 const {rows}=await db.query(`SELECT l.id,l.action,l.entity_id,l.created_at,
 COALESCE(u.email,'deleted user') AS actor FROM audit_logs l
 LEFT JOIN users u ON u.id=l.actor_id
 WHERE l.workspace_id=$1 ORDER BY l.created_at DESC,l.id DESC LIMIT $2 OFFSET $3`,
 [m.workspace_id,limit,(pageRaw-1)*limit]);
 return NextResponse.json({events:rows,page:pageRaw,pageSize:limit});
}
