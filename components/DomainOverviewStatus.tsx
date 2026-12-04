'use client';
import {useEffect,useState} from 'react';

type Verification={
 verification:{issued_at:string;verified_at:string|null;last_checked_at:string|null}|null;
 txtRecord:string;
};
type DnsResult={
 checkedAt:string;
 dns:{a:string[];aaaa:string[];ns:string[];cname:string[]};
};
async function getData<T>(url:string):Promise<T>{
 const response=await fetch(url,{cache:'no-store'});
 const body=await response.json();
 if(!response.ok)throw new Error(body.error||'Unable to retrieve status');
 return body as T;
}
export default function DomainOverviewStatus({id,hostname,method,createdAt,onVerify}:{id:string;hostname:string;method:string;createdAt:string;onVerify:()=>void}){
 const [verification,setVerification]=useState<Verification|null>(null);
 const [dns,setDns]=useState<DnsResult|null>(null);
 const [busy,setBusy]=useState(false);
 const [warning,setWarning]=useState('');
 async function refresh(){
  setBusy(true);setWarning('');
  const base='/api/domains/'+encodeURIComponent(id);
  const results=await Promise.allSettled([
   getData<Verification>(base+'/verification'),
   getData<DnsResult>(base+'/dns-status')
  ]);
  setVerification(results[0].status==='fulfilled'?results[0].value:null);
  setDns(results[1].status==='fulfilled'?results[1].value:null);
  const failures=results.filter(r=>r.status==='rejected') as PromiseRejectedResult[];
  if(failures.length)setWarning(failures.map(f=>f.reason instanceof Error?f.reason.message:'Status unavailable').join('; '));
  setBusy(false);
 }
 useEffect(()=>{void refresh();/* eslint-disable-next-line react-hooks/exhaustive-deps */},[id]);
 const v=verification?.verification;
 return <div className="panel card">
  <div className="domain-status-head"><h3>Domain status</h3><button className="secondary" disabled={busy} onClick={()=>void refresh()}>{busy?'Checking…':'Refresh status'}</button></div>
  <div className="statline">Hostname <b>{hostname}</b></div>
  <div className="statline">Connection method <b>{method}</b></div>
  <div className="statline">Added <b>{new Date(createdAt).toLocaleDateString()}</b></div>
  <div className="statline">Domain ownership <b>{busy&&!verification?'Checking…':verification?(v?.verified_at?'Verified':v?'Verification pending':'Not started'):'Unavailable'}</b></div>
  {v?.last_checked_at&&<p className="note">Last ownership check: {new Date(v.last_checked_at).toLocaleString()}</p>}
  {verification&&!v?.verified_at&&<button className="secondary" onClick={onVerify}>Set up DNS TXT verification</button>}
  <div className="statline">DNS records <b>{dns?dns.dns.a.length+dns.dns.aaaa.length+dns.dns.ns.length+dns.dns.cname.length+' found':'Unavailable'}</b></div>
  {dns&&<div className="domain-dns-summary">
   <small>Public DNS (read-only, not proof of ownership)</small>
   {(['a','aaaa','ns','cname'] as const).map(type=><div className="statline" key={type}>{type.toUpperCase()} <span>{dns.dns[type].length?dns.dns[type].join(', '):'None detected'}</span></div>)}
   <small>Checked {new Date(dns.checkedAt).toLocaleString()}</small>
  </div>}
  <div className="statline">SSL provisioning <b>Not managed by TrafficCloud</b></div>
  <p className="note">DNS ownership verification works via TXT records. Certificate issuance/renewal is not integrated; manage SSL separately through your hosting or DNS provider. A public DNS record alone does not confirm HTTPS readiness.</p>
  {warning&&<p className="error" role="alert">{warning}</p>}
 </div>;
}
