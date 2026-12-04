import { NextResponse } from 'next/server';
import { mkdir,rm,rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { db } from '../../../../../lib/db';
import { currentUser,membership,canWrite } from '../../../../../lib/auth';
import { rejectCrossOrigin } from '../../../../../lib/request-security';
import { fail } from '../../../../../lib/http';
import { unpackStaticZip,newDeploymentId } from '../../../../../lib/static-upload';
export const runtime='nodejs';
const maxZip=8*1024*1024;
type C={params:Promise<{id:string}>};
export async function POST(req:Request,c:C) {
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const user=await currentUser();if(!user)return fail('Unauthorized',401);
 const m=await membership(user.id);if(!m||!canWrite(m.role))return fail('Forbidden',403);
 const {id}=await c.params;
 const domain=await db.query('SELECT hostname FROM domains WHERE id=$1 AND workspace_id=$2 AND archived_at IS NULL',[id,m.workspace_id]);
 if(!domain.rowCount)return fail('Domain not found',404);
 if(Number(req.headers.get('content-length')||0)>maxZip+100000)return fail('ZIP exceeds 8 MB limit',413);
 let form:FormData;try{form=await req.formData();}catch{return fail('Invalid multipart form');}
 const candidate=form.get('file');
 if(!(candidate instanceof File))return fail('ZIP file missing');
 if(candidate.size===0||candidate.size>maxZip)return fail('ZIP must be 1 byte to 8 MB',413);
 if(!candidate.name.toLowerCase().endsWith('.zip'))return fail('Upload a .zip archive');
 const payload=Buffer.from(await candidate.arrayBuffer());
 const deploymentId=newDeploymentId();
 const root=process.env.SITE_ROOT||'/data/sites';
 const base=resolve(root,'sites',id);
 const temporary=resolve(base,'.tmp-'+deploymentId);
 const final=resolve(base,deploymentId);
 let moved=false;
 try{
  await mkdir(base,{recursive:true});
  const manifest=await unpackStaticZip(payload,temporary);
  await rename(temporary,final);
  moved=true;
  const {rows}=await db.query(`INSERT INTO site_deployments(id,domain_id,label,manifest,status)
   VALUES($1,$2,$3,$4,'preview') RETURNING id,label,status,created_at`,
   [deploymentId,id,candidate.name,JSON.stringify(manifest)]);
  return NextResponse.json({deployment:rows[0],previewPath:'/sites/'+id+'/'+deploymentId+'/index.html',note:'Preview available only through the isolated static preview origin. This does not publish to your customer domain.'},{status:201});
 }catch(e){
  console.error('Static upload rejected:',(e as Error).message);
  if(moved)await rm(final,{recursive:true,force:true}).catch(()=>{});
  return fail('ZIP upload failed: '+((e as Error).message||'invalid archive'),400);
 }finally{
  await rm(temporary,{recursive:true,force:true}).catch(()=>{});
 }
}
