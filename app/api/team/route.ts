import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../lib/db';
import { currentUser,membership } from '../../../lib/auth';
import { rejectCrossOrigin } from '../../../lib/request-security';
import { fail } from '../../../lib/http';
const update=z.object({userId:z.string().uuid(),role:z.enum(['admin','viewer'])});
export async function GET(){
 const u=await currentUser();if(!u)return fail('Unauthorized',401);
 const m=await membership(u.id);if(!m)return fail('Forbidden',403);
 const {rows}=await db.query(`SELECT u.id,u.email,u.display_name,wm.role FROM workspace_members wm
 JOIN users u ON u.id=wm.user_id WHERE wm.workspace_id=$1 ORDER BY u.email`,[m.workspace_id]);
 return NextResponse.json({members:rows,canManage:m.role==='owner',note:'Invitations are not enabled without verified email delivery.'});
}
export async function PATCH(req:Request){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const u=await currentUser();if(!u)return fail('Unauthorized',401);
 const m=await membership(u.id);if(!m||m.role!=='owner')return fail('Owner role required',403);
 let input;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const parsed=update.safeParse(input);if(!parsed.success)return fail('Invalid team update');
 // Prevent modifications to the original owner by requiring an existing non-owner membership.
 const {rows}=await db.query(`UPDATE workspace_members SET role=$1 WHERE workspace_id=$2 AND user_id=$3 AND role <> 'owner'
 RETURNING user_id,role`,[parsed.data.role,m.workspace_id,parsed.data.userId]);
 if(!rows.length)return fail('Member not found or owner is protected',404);
 await db.query('INSERT INTO audit_logs(actor_id,workspace_id,action,entity_id) VALUES($1,$2,$3,$4)',[u.id,m.workspace_id,'member.role_update',parsed.data.userId]);
 return NextResponse.json({member:rows[0]});
}
