import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../lib/db';
import { currentUser,membership,canWrite } from '../../../../../lib/auth';
import { rejectCrossOrigin } from '../../../../../lib/request-security';
import { fail } from '../../../../../lib/http';
type C={params:Promise<{id:string}>};
const schema=z.object({label:z.string().min(1).max(100),files:z.array(z.object({path:z.string().max(200),sha256:z.string().regex(/^[a-f0-9]{64}$/)})).max(1000)});
async function access(id:string){
 const u=await currentUser();if(!u)return null;
 const m=await membership(u.id);if(!m)return null;
 const d=await db.query('SELECT id FROM domains WHERE id=$1 AND workspace_id=$2',[id,m.workspace_id]);
 return d.rowCount?m:null;
}
export async function GET(_req:Request,c:C){
 const {id}=await c.params;const m=await access(id);if(!m)return fail('Not found',404);
 const {rows}=await db.query('SELECT id,label,status,created_at FROM site_deployments WHERE domain_id=$1 ORDER BY created_at DESC LIMIT 100',[id]);
 return NextResponse.json({deployments:rows,hostingEnabled:false});
}
export async function POST(req:Request,c:C){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const {id}=await c.params;const m=await access(id);if(!m)return fail('Not found',404);if(!canWrite(m.role))return fail('Forbidden',403);
 let input;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const parsed=schema.safeParse(input);if(!parsed.success)return fail('Invalid deployment manifest');
 const paths=parsed.data.files.map(f=>f.path);
 if(paths.some(p=>p.startsWith('/')||p.includes('\\')||p.split('/').some(s=>s==='..'||s==='.'||!s))||new Set(paths).size!==paths.length)return fail('Invalid file path');
 const {rows}=await db.query('INSERT INTO site_deployments(domain_id,label,manifest) VALUES($1,$2,$3) RETURNING id,label,status,created_at',[id,parsed.data.label,JSON.stringify(parsed.data.files)]);
 return NextResponse.json({deployment:rows[0],note:'Manifest is a draft only; uploaded static files cannot be served from the dashboard origin.'},{status:201});
}
