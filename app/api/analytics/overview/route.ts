import { NextResponse } from 'next/server';
import { db } from '../../../../lib/db';
import { currentUser,membership } from '../../../../lib/auth';
import { fail } from '../../../../lib/http';
export async function GET(){
 const user=await currentUser();if(!user)return fail('Unauthorized',401);
 const m=await membership(user.id);if(!m)return fail('Forbidden',403);
 const [{rows:totals},{rows:daily},{rows:byDomain}]=await Promise.all([
  db.query(`SELECT kind,count(*)::int AS total FROM domain_events e JOIN domains d ON d.id=e.domain_id WHERE d.workspace_id=$1 AND e.occurred_at>=now()-interval '30 days' GROUP BY kind`,[m.workspace_id]),
  db.query(`SELECT date_trunc('day',e.occurred_at)::date::text AS day,e.kind,count(*)::int AS total FROM domain_events e JOIN domains d ON d.id=e.domain_id WHERE d.workspace_id=$1 AND e.occurred_at>=now()-interval '30 days' GROUP BY 1,2 ORDER BY 1`,[m.workspace_id]),
  db.query(`SELECT d.hostname,e.kind,count(*)::int AS total FROM domain_events e JOIN domains d ON d.id=e.domain_id WHERE d.workspace_id=$1 AND e.occurred_at>=now()-interval '30 days' GROUP BY d.hostname,e.kind ORDER BY d.hostname`,[m.workspace_id])
 ]);
 return NextResponse.json({period:'30 days',totals,daily,byDomain,source:'Trusted server-side events only',liveVisitorCollection:false});
}
