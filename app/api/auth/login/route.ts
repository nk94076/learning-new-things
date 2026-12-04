import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { compare } from 'bcryptjs';
import { db } from '../../../../lib/db';
import { createSession } from '../../../../lib/auth';
import { credentials } from '../../../../lib/validators';
import { fail } from '../../../../lib/http';
export async function POST(req:Request){
 let input:unknown;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const parsed=credentials.safeParse(input);if(!parsed.success)return fail('Invalid credentials',401);
 const {rows}=await db.query('SELECT id,email,password_hash FROM users WHERE email=$1',[parsed.data.email]);
 if(!rows.length||!(await compare(parsed.data.password,rows[0].password_hash)))return fail('Invalid credentials',401);
 const token=await createSession(rows[0].id);
 (await cookies()).set('tc_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});
 return NextResponse.json({user:{id:rows[0].id,email:rows[0].email}});
}
