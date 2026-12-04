import {NextResponse} from 'next/server';
import {z} from 'zod';
import {db} from '../../../../../lib/db';
import {currentUser,membership,canWrite} from '../../../../../lib/auth';
import {trafficFilterConfig} from '../../../../../lib/traffic-filter-schema';
import {rejectCrossOrigin} from '../../../../../lib/request-security';
import {fail} from '../../../../../lib/http';
type C={params:Promise<{id:string}>};
async function auth(id:string){
 const u=await currentUser();if(!u)return null;
 const m=await membership(u.id);if(!m)return null;
 const d=await db.query('SELECT 1 FROM domains WHERE id=$1 AND workspace_id=$2 AND archived_at IS NULL',[id,m.workspace_id]);
 return d.rowCount?m:null;
}
export async function GET(_req:Request,c:C){
 const {id}=await c.params;if(!await auth(id))return fail('Not found',404);
 const {rows}=await db.query('SELECT id,label,config,created_at FROM domain_filter_templates WHERE domain_id=$1 ORDER BY label LIMIT 50',[id]);
 return NextResponse.json({templates:rows});
}
export async function POST(req:Request,c:C){
 const origin=rejectCrossOrigin(req);if(origin)return origin;
 const {id}=await c.params;const m=await auth(id);if(!m)return fail('Not found',404);
 if(!canWrite(m.role))return fail('Forbidden',403);
 let input:unknown;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const parsed=z.object({label:z.string().trim().min(1).max(70),config:trafficFilterConfig}).safeParse(input);
 if(!parsed.success)return fail('Invalid template configuration');
 const count=await db.query('SELECT count(*)::int as total FROM domain_filter_templates WHERE domain_id=$1',[id]);
 if(count.rows[0].total>=50)return fail('Template limit reached',409);
 const {rows}=await db.query(`INSERT INTO domain_filter_templates(domain_id,label,config)
 VALUES($1,$2,$3::jsonb) ON CONFLICT(domain_id,label) DO UPDATE SET config=$3::jsonb RETURNING id,label,config,created_at`,
 [id,parsed.data.label,JSON.stringify(parsed.data.config)]);
 return NextResponse.json({template:rows[0]},{status:201});
}
