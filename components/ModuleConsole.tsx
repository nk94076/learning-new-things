'use client';
import { useEffect, useState } from 'react';
import ProfilePanel from './ProfilePanel';
import AnalyticsPanel from './AnalyticsPanel';
import EventLogsPanel from './EventLogsPanel';
import TrafficFilterPanel from './TrafficFilterPanel';
type Props={section:string;domainId?:string;role:string};
type Value=Record<string,unknown>;
async function api(url:string,method='GET',body?:unknown){
 const r=await fetch(url,{method,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 const data=await r.json().catch(()=>({error:'Unexpected non-JSON response'}));
 if(!r.ok)throw new Error(data.error??'Request failed');
 return data;
}
export default function ModuleConsole({section,domainId,role}:Props){
 const [data,setData]=useState<Value|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [draft,setDraft]=useState({enabled:false,blocked_countries:'',blocked_cidrs:'',rate_limit_per_minute:'120'});
 const [label,setLabel]=useState(''),[scopes,setScopes]=useState<string[]>(['domains:read']),[secret,setSecret]=useState('');
 const [left,setLeft]=useState(''),[right,setRight]=useState('');
 const [zipFile,setZipFile]=useState<File|null>(null);
 const editable=role==='owner'||role==='admin';
 const members=Array.isArray(data?.members)?data.members as Array<{id:string;email:string;role:string}>:[];
 const keys=Array.isArray(data?.keys)?data.keys as Array<{id:string;label:string;scopes:string[];revoked_at:string|null}>:[];
 let endpoint:string|null=null;
 if(section==='Firewall'&&domainId)endpoint='/api/domains/'+domainId+'/security';
 if(section==='Observability'&&domainId)endpoint='/api/domains/'+domainId+'/analytics';
 if(section==='Analytics')endpoint=null;
 if(section==='Sites'&&domainId)endpoint='/api/domains/'+domainId+'/deployments';
 if(section==='Overview'&&domainId)endpoint='/api/domains/'+domainId+'/verification';
 if(section==='Team')endpoint='/api/team';
 if(section==='Audit logs')endpoint='/api/audit-logs';
 if(section==='API keys')endpoint='/api/api-keys';
 if(section==='Review lab')endpoint='/api/review-lab';
 useEffect(()=>{setData(null);setError('');setNotice('');setSecret('');
  if(!endpoint)return;
  let alive=true;api(endpoint).then(x=>{if(alive){setData(x);if(section==='Firewall'&&x.policy){const p=x.policy;setDraft({enabled:p.enabled,blocked_countries:p.blocked_countries.join(','),blocked_cidrs:p.blocked_cidrs.join(','),rate_limit_per_minute:String(p.rate_limit_per_minute)});}}}).catch(e=>alive&&setError(e.message));
  return()=>{alive=false};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[section,domainId]);
 async function change(method:string,body?:unknown,url=endpoint){
  if(!url)return;setBusy(true);setError('');setNotice('');
  try{const v=await api(url,method,body);setData(url==='/api/api-keys' && v.secret ? {key:v.key,warning:v.warning} : v);setNotice('Request completed successfully');return v;}
  catch(e){setError((e as Error).message);return null;}finally{setBusy(false);}
 }
 async function reload(){if(endpoint)await change('GET');}
 async function uploadZip(){
  if(!zipFile||!domainId)return;
  setBusy(true);setError('');setNotice('');
  try{const form=new FormData();form.append('file',zipFile);
   const r=await fetch('/api/domains/'+domainId+'/upload',{method:'POST',body:form});const d=await r.json();if(!r.ok)throw new Error(d.error||'Upload failed');
   setNotice('ZIP uploaded to isolated preview storage. Preview path: '+d.previewPath);
   const list=await api('/api/domains/'+domainId+'/deployments');setData(list);setZipFile(null);
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 return <div className="moduleconsole">
  {error&&<p className="error" role="alert">{error}</p>}
  {notice&&<p className="notice" role="status">{notice}</p>}
  {section==='Firewall'&&domainId&&<div className="panel card"><h3>Firewall configuration — draft only</h3><p className="note">These settings are stored but NOT enforced on live HTTP traffic. An independent edge gateway must be integrated and tested first.</p>
   <label className="modcheck"><input type="checkbox" checked={draft.enabled} onChange={e=>setDraft(v=>({...v,enabled:e.target.checked}))}/> Policy enabled (draft)</label>
   <label>Country codes (comma-separated)<input value={draft.blocked_countries} onChange={e=>setDraft(v=>({...v,blocked_countries:e.target.value}))} placeholder="US,CA"/></label>
   <label>IP / CIDR entries (comma-separated)<input value={draft.blocked_cidrs} onChange={e=>setDraft(v=>({...v,blocked_cidrs:e.target.value}))} placeholder="192.0.2.0/24"/></label>
   <label>Requests per minute<input type="number" min="1" max="100000" value={draft.rate_limit_per_minute} onChange={e=>setDraft(v=>({...v,rate_limit_per_minute:e.target.value}))}/></label>
   <button className="primary" disabled={!editable||busy} onClick={()=>change('PUT',{enabled:draft.enabled,blocked_countries:draft.blocked_countries.split(',').map(s=>s.trim().toUpperCase()).filter(Boolean),blocked_cidrs:draft.blocked_cidrs.split(',').map(s=>s.trim()).filter(Boolean),rate_limit_per_minute:Number(draft.rate_limit_per_minute)})}>Save draft policy</button></div>}
  {section==='Traffic filter'&&domainId&&<TrafficFilterPanel domainId={domainId}/>}
  {section==='Analytics'&&<AnalyticsPanel/>}
  {section==='Observability'&&domainId&&<><AnalyticsPanel domainId={domainId}/><EventLogsPanel domainId={domainId}/></>}
  {section==='Sites'&&domainId&&<div className="panel card"><h3>Deployment registry</h3><p className="note">ZIP files are extracted into isolated, versioned preview storage. Preview requires a separate subdomain and does not publish to the customer domain.</p>
   <label>Static website ZIP<input type="file" accept=".zip,application/zip" onChange={e=>setZipFile(e.target.files?.[0]??null)}/></label><button className="primary" disabled={!editable||busy||!zipFile} onClick={uploadZip}>Upload ZIP</button><button className="secondary" disabled={busy} onClick={reload}>Refresh deployments</button>
   {data&&<pre className="modpre">{JSON.stringify(data,null,2)}</pre>}</div>}
  {section==='Team'&&<div className="panel card"><h3>Workspace members</h3><p className="note">Invitations need verified email delivery. Owner-only role changes are available through the API.</p>
   <button className="secondary" disabled={busy} onClick={reload}>Refresh</button>
   {members.map(member=><div className="statline" key={member.id}><span>{member.email} · {member.role}</span>{role==='owner'&&member.role!=='owner'&&<select disabled={busy} value={member.role} onChange={async e=>{const selected=e.target.value;const result=await change('PATCH',{userId:member.id,role:selected},'/api/team');if(result)await change('GET',undefined,'/api/team');}}><option value="admin">Admin</option><option value="viewer">Viewer</option></select>}</div>)}
   {!members.length&&<p className="note">No members loaded.</p>}</div>}
  {section==='API keys'&&<div className="panel card"><h3>Scoped API keys</h3><p className="note">Keys are stored as hashes and can be revoked; Scoped v1 read-domain and server-side event APIs accept these keys. Keep them out of browser JavaScript.</p>
   <label>Key label<input value={label} onChange={e=>setLabel(e.target.value)} placeholder="Development key" maxLength={80}/></label>
   <div className="modcheck">{['domains:read','domains:write','analytics:read','analytics:write'].map(s=><label key={s}><input type="checkbox" checked={scopes.includes(s)} onChange={e=>setScopes(a=>e.target.checked?[...a,s]:a.filter(v=>v!==s))}/>{s}</label>)}</div>
   <button className="primary" disabled={!editable||busy||!label||scopes.length===0} onClick={async()=>{const v=await change('POST',{label,scopes});if(v?.secret)setSecret(v.secret as string)}}>Generate key</button>
   {secret&&<div className="notice"><b>Copy this key now (shown once):</b><code className="modsecret">{secret}</code><button className="secondary" onClick={()=>navigator.clipboard.writeText(secret)}>Copy</button></div>}
   <button className="secondary" onClick={reload}>Refresh keys</button>
   {keys.map(key=><div className="statline" key={key.id}><span><strong>{key.label}</strong><small style={{display:'block'}}>{key.scopes.join(', ')} · {key.revoked_at?'Revoked':'Active'}</small></span>{!key.revoked_at&&editable&&<button className="secondary" disabled={busy} onClick={async()=>{if(!window.confirm('Revoke this API key?'))return;const result=await change('DELETE',{id:key.id},'/api/api-keys');if(result)await change('GET',undefined,'/api/api-keys');}}>Revoke</button>}</div>)}
   {!keys.length&&<p className="note">No API keys listed.</p>}</div>}
  {section==='Profile'&&<ProfilePanel/>}
  {section==='Audit logs'&&<div className="panel card"><h3>Workspace audit history</h3><p className="note">Owner-only change history. No financial or personal secrets are included.</p><button className="secondary" onClick={reload} disabled={busy}>Refresh events</button>{data&&<pre className="modpre">{JSON.stringify(data,null,2)}</pre>}</div>}
  {section==='Review lab'&&<div className="panel card"><h3>Offline content-consistency lab</h3><p className="note">Compare two HTML samples in a local sandbox. No advertising reviewer impersonation or access to external URLs.</p>
   <label>Original HTML<textarea rows={7} value={left} onChange={e=>setLeft(e.target.value)} placeholder="<html>Original test HTML</html>"/></label>
   <label>Comparison HTML<textarea rows={7} value={right} onChange={e=>setRight(e.target.value)} placeholder="<html>Comparison HTML</html>"/></label>
   <button className="primary" disabled={busy||!editable||!left||!right} onClick={()=>change('POST',{label:'Manual comparison',originalHtml:left,comparisonHtml:right})}>Compare content</button>
   {data&&<pre className="modpre">{JSON.stringify(data,null,2)}</pre>}</div>}
  {section==='Domain verification'&&domainId&&<div className="panel card"><h3>DNS TXT ownership verification</h3><p className="note">Create the TXT record in your domain DNS manager. Only successful DNS lookup can verify ownership.</p>
   <button className="primary" disabled={!editable||busy} onClick={()=>change('POST',{},'/api/domains/'+domainId+'/verification')}>Generate new verification token</button>
   <button className="secondary" disabled={!editable||busy} onClick={()=>change('PUT',{},'/api/domains/'+domainId+'/verification')}>Check DNS record</button><button className="secondary" disabled={busy} onClick={()=>change('GET',undefined,'/api/domains/'+domainId+'/cloudflare')}>Cloudflare zone status (read-only)</button><button className="secondary" disabled={busy} onClick={()=>change('GET',undefined,'/api/domains/'+domainId+'/dns-status')}>Check DNS records</button>
   {data&&<pre className="modpre">{JSON.stringify(data,null,2)}</pre>}</div>}
  {!['Firewall','Analytics','Observability','Sites','Team','API keys','Review lab','Domain verification','Profile','Audit logs','Traffic filter'].includes(section)&&<div className="panel placeholder"><h3>{section}</h3><p>Module requires separate verified integrations; no live functionality is claimed here.</p></div>}
 </div>;
}
