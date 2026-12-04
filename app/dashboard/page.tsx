import { redirect } from 'next/navigation';
import { currentUser, membership } from '../../lib/auth';
import { db } from '../../lib/db';
import Dashboard from '../../components/Dashboard';
export const dynamic = 'force-dynamic';
export default async function Page() {
 const user = await currentUser(); if(!user) redirect('/login');
 const m = await membership(user.id); if(!m) redirect('/login');
 const [d,w] = await Promise.all([
 db.query('SELECT id,hostname,label,method,status,archived_at,created_at FROM domains WHERE workspace_id=$1 ORDER BY created_at DESC',[m.workspace_id]),
 db.query('SELECT name FROM workspaces WHERE id=$1',[m.workspace_id])]);
 return <Dashboard user={user} role={m.role} workspaceName={w.rows[0]?.name??'Workspace'} initialDomains={d.rows}/>;
}
