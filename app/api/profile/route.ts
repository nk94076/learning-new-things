import { NextResponse } from 'next/server';
import { z } from 'zod';
import { compare,hash } from 'bcryptjs';
import { db } from '../../../lib/db';
import { currentUser,createSession } from '../../../lib/auth';
import { rejectCrossOrigin,throttle } from '../../../lib/request-security';
import { fail } from '../../../lib/http';
import { cookies } from 'next/headers';
const profile=z.object({displayName:z.string().trim().min(1).max(80)});
const password=z.object({currentPassword:z.string(),newPassword:z.string().min(12).max(128)});
export async function GET(){
 const user=await currentUser();if(!user)return fail('Unauthorized',401);
 return NextResponse.json({user});
}
export async function PATCH(req:Request){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const user=await currentUser();if(!user)return fail('Unauthorized',401);
 let body:unknown;try{body=await req.json();}catch{return fail('Invalid JSON');}
 const p=profile.safeParse(body);if(!p.success)return fail('Display name required (max 80 characters)');
 await db.query('UPDATE users SET display_name=$1 WHERE id=$2',[p.data.displayName,user.id]);
 return NextResponse.json({success:true,displayName:p.data.displayName});
}
export async function PUT(req:Request){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const user=await currentUser();if(!user)return fail('Unauthorized',401);
 const limited=await throttle(req,'password-change',5,3600);if(limited)return limited;
 let body:unknown;try{body=await req.json();}catch{return fail('Invalid JSON');}
 const p=password.safeParse(body);if(!p.success)return fail('Password must have at least 12 characters');
 if(p.data.currentPassword===p.data.newPassword)return fail('Choose a new password');
 const {rows}=await db.query('SELECT password_hash FROM users WHERE id=$1',[user.id]);
 if(!rows.length||!(await compare(p.data.currentPassword,rows[0].password_hash)))return fail('Current password is incorrect',403);
 const changed=await db.query('UPDATE users SET password_hash=$1,session_version=session_version+1 WHERE id=$2 RETURNING session_version',[await hash(p.data.newPassword,12),user.id]);
 const token=await createSession(user.id,changed.rows[0].session_version);
 (await cookies()).set('tc_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});
 return NextResponse.json({success:true,message:'Password changed; older sessions have been invalidated'});
}
