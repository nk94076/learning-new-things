'use client';
import {useEffect,useState} from 'react';
export default function ProfilePanel() {
 const [user,setUser]=useState<{email:string,display_name:string}|null>(null);
 const [name,setName]=useState('');
 const [oldPassword,setOldPassword]=useState(''),[newPassword,setNewPassword]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{let alive=true;fetch('/api/profile',{cache:'no-store'}).then(r=>r.json()).then(d=>{
   if(alive){if(d.user){setUser(d.user);setName(d.user.display_name);}else setError(d.error||'Profile unavailable');}
 }).catch(()=>alive&&setError('Unable to load profile'));return()=>{alive=false};},[]);
 async function submit(method:'PATCH'|'PUT',body:unknown){
  setBusy(true);setError('');setMessage('');
  try{
    const r=await fetch('/api/profile',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d=await r.json();
    if(!r.ok)throw new Error(d.error||'Request failed');
    if(method==='PATCH')setUser(u=>u?{...u,display_name:name}:u);
    if(method==='PUT'){setOldPassword('');setNewPassword('');}
    setMessage(method==='PATCH'?'Display name saved':d.message);
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 return <div className="moduleconsole">
   {error&&<p className="error" role="alert">{error}</p>}
   {message&&<p className="notice" role="status">{message}</p>}
   <div className="panel card"><h3>Account information</h3>
    <label>Email<input readOnly value={user?.email||''}/></label>
    <label>Display name<input value={name} maxLength={80} onChange={e=>setName(e.target.value)}/></label>
    <button className="primary" disabled={busy||!user||!name.trim()} onClick={()=>submit('PATCH',{displayName:name})}>Save changes</button>
   </div>
   <div className="panel card"><h3>Change password</h3><p className="note">Changing your password invalidates older sessions. A minimum of 12 characters is required.</p>
    <label>Current password<input type="password" autoComplete="current-password" value={oldPassword} onChange={e=>setOldPassword(e.target.value)}/></label>
    <label>New password<input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label>
    <button className="primary" disabled={busy||oldPassword.length===0||newPassword.length<12} onClick={()=>submit('PUT',{currentPassword:oldPassword,newPassword})}>Update password</button>
   </div>
 </div>;
}
