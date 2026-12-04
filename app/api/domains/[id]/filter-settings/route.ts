import {NextResponse} from 'next/server';
import {db} from '../../../../../lib/db';
import {currentUser,membership,canWrite} from '../../../../../lib/auth';
import {trafficFilterConfig} from '../../../../../lib/traffic-filter-schema';
import {rejectCrossOrigin} from '../../../../../lib/request-security';
import {fail} from '../../../../../lib/http';
type C={params:Promise<{id:string}>};
async function authorize(id:string){
 const user=await currentUser();if(!user)return null;
 const m=await membership(user.id);if(!m)return null;
 const {rowCount}=await db.query('SELECT id FROM domains WHERE id=$1 AND workspace_id=$2 AND archived_at IS NULL',[id,m.workspace_id]);
 return rowCount?{user,m}:null;
}
export async function GET(_req:Request,c:C){
 const {id}=await c.params;const a=await authorize(id);if(!a)return fail('Domain not found or unauthorized',404);
 const {rows}=await db.query('SELECT config,updated_at FROM domain_filter_configs WHERE domain_id=$1',[id]);
 return NextResponse.json({
  config:rows[0]?.config??{mode:'all',logic:'AND',rules:[]},
  updatedAt:rows[0]?.updated_at??null,
  enforcement:false,
  note:'These rules only filter recorded analytics events. They do not affect live HTTP requests, visitor pages, or ad review.'
 });
}
export async function PUT(req:Request,c:C){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const {id}=await c.params;const a=await authorize(id);if(!a)return fail('Domain not found or unauthorized',404);
 if(!canWrite(a.m.role))return fail('Forbidden',403);
 let input:unknown;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const parsed=trafficFilterConfig.safeParse(input);
 if(!parsed.success)return fail('Invalid traffic filter configuration');
 await db.query(`INSERT INTO domain_filter_configs(domain_id,config,updated_by)
 VALUES($1,$2::jsonb,$3) ON CONFLICT(domain_id) DO UPDATE SET config=$2::jsonb,updated_by=$3,updated_at=now()`,[id,JSON.stringify(parsed.data),a.user.id]);
 await db.query('INSERT INTO audit_logs(actor_id,workspace_id,action,entity_id) VALUES($1,$2,$3,$4)',[a.user.id,a.m.workspace_id,'traffic_filter.config_saved',id]);
 return NextResponse.json({saved:true,enforcement:false});
}
