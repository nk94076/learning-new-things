import { NextResponse } from 'next/server';
import { db } from '../../../../../lib/db';
import { currentUser,membership } from '../../../../../lib/auth';
import { fail } from '../../../../../lib/http';
type C={params:Promise<{id:string}>};
export async function GET(_req:Request,c:C){
 const u=await currentUser();if(!u)return fail('Unauthorized',401);
 const m=await membership(u.id);if(!m)return fail('Forbidden',403);
 const {id}=await c.params;
 const d=await db.query('SELECT id FROM domains WHERE workspace_id=$1 AND id=$2',[m.workspace_id,id]);
 if(!d.rowCount)return fail('Domain not found',404);
 const {rows}=await db.query(`SELECT date_trunc('day',occurred_at) AS day,kind,COUNT(*)::int AS total
 FROM domain_events WHERE domain_id=$1 AND occurred_at>=now()-interval '30 days'
 GROUP BY 1,2 ORDER BY 1 DESC,2`,[id]);
 return NextResponse.json({series:rows,hasInstrumentation:rows.length>0,note:'Displays events submitted by trusted, consent-aware server-side integrations; no automatic visitor tracking is enabled.'});
}
