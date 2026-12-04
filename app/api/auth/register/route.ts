import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { hash } from 'bcryptjs';
import { db } from '../../../../lib/db';
import { createSession } from '../../../../lib/auth';
import { credentials } from '../../../../lib/validators';
import { fail } from '../../../../lib/http';
export async function POST(req:Request){
 let input:unknown;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const parsed=credentials.safeParse(input);if(!parsed.success)return fail('Invalid email or password');
 const {email,password}=parsed.data;
 const client=await db.connect();
 try{
  await client.query('BEGIN');
  const passwordHash=await hash(password,12);
  const user=await client.query('INSERT INTO users(email,password_hash) VALUES($1,$2) RETURNING id,email',[email,passwordHash]);
  const space=await client.query('INSERT INTO workspaces(name) VALUES($1) RETURNING id',[email.split('@')[0]+"'s Team"]);
  await client.query('INSERT INTO workspace_members(workspace_id,user_id,role) VALUES($1,$2,$3)',[space.rows[0].id,user.rows[0].id,'owner']);
  await client.query('COMMIT');
  const token=await createSession(user.rows[0].id);
  (await cookies()).set('tc_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});
  return NextResponse.json({user:{id:user.rows[0].id,email},workspaceId:space.rows[0].id},{status:201});
 }catch(e){await client.query('ROLLBACK');if((e as {code?:string}).code==='23505')return fail('Account already exists',409);return fail('Registration failed',500);}finally{client.release();}
}
