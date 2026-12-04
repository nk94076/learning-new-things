import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { db } from './db';
const key=()=>{
 const secret=process.env.SESSION_SECRET;
 if(!secret || secret.length<32)throw new Error('SESSION_SECRET must be at least 32 characters');
 return new TextEncoder().encode(secret);
};
export async function createSession(userId:string){
 return new SignJWT({}).setProtectedHeader({alg:'HS256'}).setSubject(userId).setIssuedAt().setExpirationTime('7d').sign(key());
}
export async function currentUser(){
 const token=(await cookies()).get('tc_session')?.value;
 if(!token)return null;
 try{
  const {payload}=await jwtVerify(token,key(),{algorithms:['HS256']});
  const id=payload.sub;
  if(!id)return null;
  const {rows}=await db.query('SELECT id,email,display_name FROM users WHERE id=$1',[id]);
  return rows[0] as {id:string,email:string,display_name:string}|undefined ?? null;
 }catch{return null;}
}
export async function membership(userId:string){
 const {rows}=await db.query("SELECT workspace_id,role FROM workspace_members WHERE user_id=$1 ORDER BY CASE WHEN role='owner' THEN 0 ELSE 1 END LIMIT 1",[userId]);
 return rows[0] as {workspace_id:string,role:'owner'|'admin'|'viewer'}|undefined;
}
export const canWrite=(role:string)=>role==='owner'||role==='admin';
