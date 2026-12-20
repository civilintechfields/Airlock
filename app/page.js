'use client';
import {useState,useEffect,useCallback} from 'react';
async function api(a,d={}){const r=await fetch('/api/act',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,...d})});return {ok:r.ok,...(await r.json().catch(()=>({err:'Server error'})))}}
const fmt=s=>{s=Math.max(0,Math.floor(s));return `${Math.floor(s/3600)}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
const gen=()=>{const c='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',a=crypto.getRandomValues(new Uint32Array(16));return [...a].map(n=>c[n%c.length]).join('')};
const T=x=>new Date(x).getTime();
const PRE={impulse:'Impulse guard: 30 min wait, phrase',standard:'Standard: 24 h, 2 check-ins, reflection, phrase',strict:'Strict: 72 h, 3 daily check-ins, reflection, phrase'};
const toJpeg=f=>new Promise(res=>{const i=new Image();i.onload=()=>{const k=Math.min(1,1200/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.7))};i.src=URL.createObjectURL(f)});
const Secret=({s})=>s.kind==='photo'?<img src={s.secret} alt="" style={{maxWidth:'100%',borderRadius:4}}/>:<div className="secret">{s.secret}</div>;

const Logo=({s=34})=><svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="3"/><circle cx="24" cy="24" r="12" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="6 4"/><rect x="21.5" y="3" width="5" height="9" rx="1.5" fill="var(--warn)"/><circle cx="24" cy="24" r="4" fill="var(--warn)"/></svg>;
const Steps=({list})=>{const c=list.findIndex(x=>!x[1]);return <ol className="steps">{list.map(([n,dn],i)=><li key={n} className={dn?'done':i===c?'now':''}>{dn?'✓ ':''}{n}</li>)}</ol>};

export default function Home(){
  const [view,setView]=useState('loading'),[tab,setTab]=useState('vaults'),[me,setMe]=useState(null);
  const [d,setD]=useState(null),[kh,setKh]=useState(null),[off,setOff]=useState(0),[,tick]=useState(0);
  const [err,setErr]=useState(''),[msg,setMsg]=useState(''),[show,setShow]=useState({});
  const [mode,setMode]=useState('login'),[au,setAu]=useState({username:'',pw:'',code:''}),[need,setNeed]=useState(false);
  const [tf,setTf]=useState(null),[code,setCode]=useState(''),[codes,setCodes]=useState(null),[cp,setCp]=useState({old:'',nw:''});
  const [f,setF]=useState({title:'Router admin',secret:'',kind:'text',mode:'vault',preset:'standard',extras:0,unlock:'',keyholder:'',ok:false});

  const boot=useCallback(async()=>{const r=await api('me');if(!r.ok){setView('auth');return}setMe(r);setView(r.has2fa?(r.mfa?'app':'auth'):'setup')},[]);
  useEffect(()=>{boot()},[boot]);
  const load=useCallback(async()=>{const r=await api('list');if(!r.ok){if(r.err==='auth')setView('auth');return}
    setD(r);setOff(T(r.now)-Date.now());const k=await api('kh_list');if(k.ok)setKh(k)},[]);
  useEffect(()=>{if(view!=='app')return;load();const t=setInterval(()=>tick(x=>x+1),1000),u=setInterval(load,15000);return()=>{clearInterval(t);clearInterval(u)}},[view,load]);
  const now=Date.now()+off;
  const run=async(a,x={})=>{setErr('');const r=await api(a,x);if(!r.ok){if(r.err==='auth')setView('auth');else setErr(r.err||'Failed')}await load();return r};
  const logout=async()=>{await api('logout');location.href='/'};
  const set=k=>e=>setAu({...au,[k]:e.target.value});
  const sw=m=>{setMode(m);setErr('');setMsg('')};

  const go=async()=>{setErr('');setMsg('');
    if(mode==='login'){const r=await api('login',au);if(r.ok){setAu({username:'',pw:'',code:''});setNeed(false);await boot()}else{setNeed(!!r.need);setErr(r.need&&!au.code?'Enter your 2FA code (or a recovery code).':(r.err||''))}}
    else if(mode==='signup'){const r=await api('signup',au);if(r.ok){setAu({username:'',pw:'',code:''});await boot()}else setErr(r.err)}
    else{const r=await api('reset',au);if(r.ok){setMode('login');setAu({...au,pw:'',code:''});setMsg('Password changed. Log in.')}else setErr(r.err)}};

  if(view==='loading')return <main className="narrow"><p className="sub">Loading…</p></main>;
  if(view==='auth')return <main className="narrow"><div className="hero"><Logo s={56}/><h1>Airlock</h1><p className="sub">Lock away what you cannot be trusted with in a weak moment.</p></div>
    <form className="card" onSubmit={e=>{e.preventDefault();go()}}>
      <h2>{{login:'Log in',signup:'Create your account',forgot:'Reset your password'}[mode==='reset'?'forgot':mode]}</h2>
      {msg&&<p className="ok">{msg}</p>}
      <label>Username<input autoComplete="username" autoCapitalize="none" value={au.username} onChange={set('username')} required/></label>
      {mode==='forgot'&&<label>2FA code or recovery code<input autoComplete="one-time-code" value={au.code} onChange={set('code')} required/></label>}
      <label>{mode==='forgot'?'New password (10+ characters)':mode==='signup'?'Password (10+ characters)':'Password'}<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} value={au.pw} onChange={set('pw')} required/></label>
      {mode==='login'&&need&&<label>2FA code or recovery code<input autoComplete="one-time-code" value={au.code} onChange={set('code')} autoFocus/></label>}
      <button type="submit" className="wide">{{login:'Log in',signup:'Create account',forgot:'Set new password'}[mode]}</button>
      {err&&<p className="err" role="alert">{err}</p>}
      <div className="links">
        {mode!=='login'&&<button type="button" className="link" onClick={()=>sw('login')}>Log in</button>}
        {mode!=='signup'&&<button type="button" className="link" onClick={()=>sw('signup')}>Create account</button>}
        {mode==='login'&&<button type="button" className="link" onClick={()=>sw('forgot')}>Forgot password</button>}</div>
      {mode==='forgot'&&<p className="mute">There is no email reset. You prove it is you with your authenticator code or one of your saved recovery codes.</p>}</form></main>;
  if(view==='setup')return <main className="narrow"><div className="hero"><Logo s={56}/><h1>Two-factor login</h1><p className="sub">Required. Airlock stays closed until this is on.</p></div>
    <div className="card">{codes?<><p className="note">Save these recovery codes now. Each works once if you lose your phone. They will not be shown again.</p>
      <div className="secret small">{codes.join('   ')}</div><button className="wide" onClick={()=>{setCodes(null);setView('app')}}>I saved them</button></>
      :tf?<form onSubmit={async e=>{e.preventDefault();setErr('');const r=await api('totp_confirm',{code});if(r.ok){setCodes(r.codes);setCode('')}else setErr(r.err)}}>
        <p>Add this key to an authenticator app (time-based), or <a href={tf.uri}>tap here on a phone</a>. Then enter the 6-digit code.</p>
        <div className="secret small">{tf.secret}</div>
        <label>6-digit code<input inputMode="numeric" autoComplete="one-time-code" placeholder="123456" value={code} onChange={e=>setCode(e.target.value)} required/></label>
        <button className="wide" type="submit">Turn on 2FA</button></form>
      :<button className="wide" onClick={async()=>{setErr('');const r=await api('totp_start');r.ok?setTf(r):setErr(r.err)}}>Start setup</button>}
      {err&&<p className="err" role="alert">{err}</p>}</div><div className="center"><button className="link" onClick={logout}>Log out</button></div></main>;

  if(!d)return <main className="narrow"><p className="sub">Loading…</p></main>;
  const cap=f.mode==='capsule';
  const act=async(a,rid)=>{setErr('');const r=await api(a,{rid});if(!r.ok)setErr(r.err||'Failed');load()};
  return <main>
    <header className="top"><div className="brand"><Logo/><span>Airlock</span></div><span className="who">{me?.username}</span></header>
    <nav className="tabs">{[['vaults','My vaults'],['keyholder',`Keyholder${kh?.rows?.length?` · ${kh.rows.length}`:''}`],['security','Security']].map(([k,v])=><button key={k} className={tab===k?'on':''} onClick={()=>setTab(k)}>{v}</button>)}</nav>
    {err&&<p className="err banner" role="alert">{err}</p>}
    {tab==='vaults'&&<>
      <div className="stats"><div className="stat"><b>{d.days}</b><span>days since last reveal</span></div><div className="stat"><b>{d.cancelled}</b><span>requests cancelled</span></div></div>
      {d.items.length===0&&<div className="card empty"><h2>Nothing locked yet</h2><p className="mute">Save a password, PIN or photo below. You will name a keyholder, someone you trust who must approve any reveal.</p></div>}
      {d.items.map(it=><Card key={it.id} it={it} d={d} now={now} run={run} show={show} setShow={setShow}/>)}
      <details className="card add" open={d.items.length===0}><summary>Add a secret</summary>
        <label>Name<input value={f.title} onChange={e=>setF({...f,title:e.target.value})}/></label>
        <div className="grid2"><label>Type<select value={f.kind} onChange={e=>setF({...f,kind:e.target.value,secret:''})}><option value="text">Password, PIN or text</option><option value="photo">Photo</option></select></label>
          <label>Mode<select value={f.mode} onChange={e=>setF({...f,mode:e.target.value})}><option value="vault">Vault: wait, tasks, keyholder</option><option value="capsule">Time capsule: opens on a date</option></select></label></div>
        {f.kind==='text'?<label>Secret<div className="row"><input style={{flex:1,minWidth:200}} value={f.secret} onChange={e=>setF({...f,secret:e.target.value})}/><button className="ghost" onClick={()=>setF({...f,secret:gen()})}>Generate</button></div></label>
          :<label>Photo<input type="file" accept="image/*" onChange={async e=>e.target.files[0]&&setF({...f,secret:await toJpeg(e.target.files[0])})}/></label>}
        {cap?<label>Unlocks at<input type="datetime-local" value={f.unlock} onChange={e=>setF({...f,unlock:e.target.value})}/></label>
          :<><label>Rules<select value={f.preset} onChange={e=>setF({...f,preset:e.target.value})}>{Object.entries(PRE).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
          <label>Random extra tasks (reading, puzzle, copy-a-passage)<select value={f.extras} onChange={e=>setF({...f,extras:+e.target.value})}><option value={0}>None</option><option value={1}>1 picked at random each request</option><option value={2}>2 picked at random each request</option></select></label>
          <label>Keyholder's code (optional, you can add one later)<input autoCapitalize="none" placeholder="abcde-12345" value={f.keyholder} onChange={e=>setF({...f,keyholder:e.target.value})}/></label>
          <p className="mute">The keyholder needs their own Airlock account. They find their code under Security and send it to you.</p>
          {f.keyholder&&<label className="check"><input type="checkbox" checked={f.ok} onChange={e=>setF({...f,ok:e.target.checked})}/>The keyholder can never be changed or removed, and must approve every reveal.</label>}</>}
        <button className="wide" disabled={!f.secret||!f.title||(cap&&!f.unlock)||(!cap&&f.keyholder&&!f.ok)} onClick={async()=>{const x=await run('add',{...f,unlock:f.unlock?new Date(f.unlock).toISOString():''});if(x.ok)setF({...f,secret:'',keyholder:'',ok:false})}}>Save to vault</button>
        {cap&&<p className="mute">A capsule cannot be opened or deleted before its time.</p>}</details></>}
    {tab==='keyholder'&&<>
      <p className="sub">Requests from people who named you as their keyholder. Never approve unless you have verified them yourself.</p>
      {(!kh||kh.rows.length===0)&&<div className="card empty"><h2>All quiet</h2><p className="mute">No active requests. This page refreshes by itself, so keep it open when someone is working through their steps.</p></div>}
      <div className="card"><h2>Your keyholder code</h2><p className="mute">Give this code to someone who wants you as their keyholder.</p><div className="secret small">{me?.kcode}</div></div>
      {kh?.rows.map(r=><section className="card" data-s={r.stage==='approve'&&!r.approved?'wait':''} key={r.id}><div className="chead"><h2>{r.title}</h2><span className={'chip '+(r.stage==='working'?'lock':r.approved?'ok':'wait')}>{r.stage==='working'?'In progress':r.approved?'Approved':'Needs you'}</span></div>
        <p className="mute">From {r.owner}. Started {new Date(r.started).toLocaleString()}. {r.progress}</p>
        {r.stage==='working'&&<p>Still working through the steps. Nothing needed from you yet.</p>}
        {r.stage==='read'&&<><p className="note">They passed the quiz on <b>{r.confirm}</b>. Call or video them and ask about the passage in your own words. Confirm only if they clearly read it.</p>
          <button onClick={()=>act('kh_confirm',r.id)}>I checked. Reading verified</button></>}
        {r.stage==='approve'&&(r.approved?<p className="ok">You approved. They have 30 minutes to reveal it.</p>:<><p className="note">All steps done. Verify it is really them (call or video) before approving.</p>
          <div className="row"><button onClick={()=>act('kh_approve',r.id)}>I verified them. Approve</button><button className="ghost" onClick={()=>act('kh_deny',r.id)}>Deny</button></div></>)}
        {r.stage!=='approve'&&<button className="ghost" onClick={()=>act('kh_deny',r.id)}>Deny and close request</button>}</section>)}</>}
    {tab==='security'&&<form className="card" onSubmit={async e=>{e.preventDefault();const r=await run('chpw',{old:cp.old,nw:cp.nw});if(r.ok){setCp({old:'',nw:''});setMsg('Password changed.')}}}><h2>Security</h2><p className="ok">Two-factor login is on.</p>
      <label>Your keyholder code<div className="secret small">{me?.kcode}</div></label><p className="mute">Share it with someone who wants you as their keyholder. Anyone with it can pick you, so share it only with people you know.</p>
      <label>Current password<input type="password" autoComplete="current-password" value={cp.old} onChange={e=>setCp({...cp,old:e.target.value})}/></label>
      <label>New password (10+ characters)<input type="password" autoComplete="new-password" value={cp.nw} onChange={e=>setCp({...cp,nw:e.target.value})}/></label>
      <button type="submit" disabled={!cp.old||!cp.nw}>Change password</button>
      {msg&&<p className="ok">{msg}</p>}<div style={{marginTop:16}}><button type="button" className="ghost" onClick={logout}>Log out</button></div></form>}
  </main>;
}

function Card({it,d,now,run,show,setShow}){
  const r=it.req,s=show[it.id],cap=it.mode==='capsule';
  const left=r?(T(r.started_at)+it.cooldown_min*6e4-now)/1000:0,total=it.cooldown_min*60;
  const n=it.checkins,done=r?.checkins_done||0,ckOk=done>=n;
  const due=r?T(r.last_checkin_at)+it.gap_min*6e4:0,miss=due+it.window_min*6e4;
  const revealed=s&&T(s.until)>now,unlock=cap?(T(it.unlock_at)-now)/1000:0;
  const reveal=async()=>{const x=await run('reveal',{id:it.id});if(x.ok)setShow({...show,[it.id]:x})};
  const canDel=!r&&(!cap||unlock<=0),reflOk=!it.reflect||r?.has_refl,exDone=(r?.ex||[]).every(x=>x.done);
  const rev=!!revealed&&!cap;
  const st=cap?(unlock>0?['Sealed','lock']:['Open','ok']):r?(rev?['Revealed','warn']:r.phrase_at?(it.kh&&!r.approved?['Awaiting keyholder','wait']:['Ready','ok']):['In progress','wait']):['Locked','lock'];
  const steps=r?[['Wait',left<=0],...(n>0?[['Check-ins',ckOk]]:[]),...(it.reflect?[['Reflection',!!r.has_refl]]:[]),...(it.extras>0?[['Tasks',exDone]]:[]),['Phrase',!!r.phrase_at],...(it.kh?[['Keyholder',!!r.approved]]:[]),['Reveal',rev]]:null;
  return <section className="card" data-s={st[1]}>
    <div className="chead"><h2>{it.title}</h2><span className={'chip '+st[1]}>{st[0]}</span></div>
    {steps&&<Steps list={steps}/>}
    {!cap&&!it.kh&&!r&&<AddKh onSave={c=>run('set_kh',{id:it.id,keyholder:c})}/>}
    {it.kh&&<p className="mute">Keyholder: {it.kh} (permanent)</p>}
    {cap&&unlock>0&&<><div className="clock">{fmt(unlock)}</div><p className="mute">Time capsule. Locked until {new Date(it.unlock_at).toLocaleString()}.</p></>}
    {cap&&unlock<=0&&!s&&<button onClick={async()=>{const x=await run('open',{id:it.id});if(x.ok)setShow({...show,[it.id]:{...x,until:'2999-01-01'}})}}>Open capsule</button>}
    {cap&&s&&<Secret s={s}/>}
    {!cap&&it.rotate_due&&!r&&<RotateBox onSave={x=>run('rotate',{id:it.id,secret:x})}/>}
    {!cap&&!r&&!it.rotate_due&&<><p className="mute">{PRE[it.preset]}</p>
      <button onClick={()=>run('request',{id:it.id})}>Request access</button>
      <label className="mute">Change rules (weaker rules take 7 days)<select value={it.preset} onChange={e=>run('rules',{id:it.id,preset:e.target.value})}>{Object.entries(PRE).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      {it.pend_preset&&<p className="note">Weaker rules ({it.pend_preset}) apply on {new Date(it.pend_at).toLocaleString()}.</p>}</>}
    {r&&left>0&&<><div className="clock">{fmt(left)}</div><div className="bar"><i style={{width:`${100-left/total*100}%`}}/></div><p className="mute">Cooldown running on server time.</p></>}
    {r&&n>0&&!ckOk&&<div className="note">Check-ins {done}/{n}. {now<due?`Next opens in ${fmt((due-now)/1000)}.`:`Open now, closes in ${fmt((miss-now)/1000)}. Missing it resets progress.`}
      <div><button disabled={now<due} onClick={()=>run('checkin',{id:it.id})}>I'm still sure</button></div></div>}
    {r&&left<=0&&ckOk&&it.reflect&&!r.has_refl&&<Reflect onDone={t=>run('reflect',{id:it.id,text:t})}/>}
    {r&&left<=0&&ckOk&&reflOk&&!exDone&&<Extra key={it.id+'-'+r.ex.filter(x=>x.done).length+'-'+r.ex.filter(x=>x.quiz).length} id={it.id} run={run} ex={r.ex}/>}
    {r&&left<=0&&ckOk&&reflOk&&exDone&&!r.phrase_at&&<Phrase phrase={d.phrase} onDone={t=>run('phrase',{id:it.id,text:t})}/>}
    {r&&left<=0&&r.phrase_at&&!revealed&&(it.kh&&!r.approved?<p className="note">Waiting for {it.kh} to approve. Message them to open Airlock, Keyholder tab. They must verify it is really you. Approval lasts 30 minutes.</p>
      :<><p className="ok">{it.kh?'Keyholder approved.':'All steps done.'}</p><button onClick={reveal}>Reveal for 5 minutes</button></>)}
    {revealed&&!cap&&<><Secret s={s}/><div className="clock" style={{fontSize:'1.4rem'}}>{fmt((T(s.until)-now)/1000)}</div><p className="note">After it hides, change the password on the device, then save the new one here.</p></>}
    {r&&!r.reveal_until&&<button className="ghost" onClick={()=>run('cancel',{id:it.id})}>Cancel request</button>}
    {canDel&&(it.delete_after?<div className="note">Deletion scheduled for {new Date(it.delete_after).toLocaleString()}.
      <div className="row"><button className="ghost" disabled={T(it.delete_after)>now} onClick={()=>run('del_confirm',{id:it.id})}>Delete now</button><button className="ghost" onClick={()=>run('del_cancel',{id:it.id})}>Keep it</button></div></div>
      :<button className="ghost" onClick={()=>run('del_request',{id:it.id})}>Schedule deletion (7 days)</button>)}
  </section>;
}
function Phrase({phrase,onDone}){
  const [t,setT]=useState('');
  return <><p>Type this exactly (pasting is disabled):</p><p className="note">{phrase}</p>
    <textarea rows={3} value={t} onChange={e=>setT(e.target.value)} onPaste={e=>e.preventDefault()} onDrop={e=>e.preventDefault()} autoCapitalize="off" autoCorrect="off" spellCheck={false}/>
    <button disabled={t!==phrase} onClick={()=>onDone(t)}>Confirm</button></>;
}
function Reflect({onDone}){
  const [t,setT]=useState(''),w=t.trim().split(/\s+/).filter(Boolean).length;
  return <><p>Why do you need this right now? Write at least 100 words. It is saved to your history.</p>
    <textarea rows={7} value={t} onChange={e=>setT(e.target.value)} onPaste={e=>e.preventDefault()}/>
    <div className="row"><button disabled={w<100} onClick={()=>onDone(t)}>Submit</button><span className="mute">{w}/100 words</span></div></>;
}
function RotateBox({onSave}){
  const [v,setV]=useState('');
  return <><p className="note">This secret was revealed. Change it on the device now, then save the new one.</p>
    <div className="row"><input style={{flex:1,minWidth:200}} value={v} onChange={e=>setV(e.target.value)}/><button className="ghost" onClick={()=>setV(gen())}>Generate</button></div>
    <button disabled={!v} onClick={()=>onSave(v)}>Save new secret</button></>;
}

function Extra({id,run,ex}){
  const [x,setX]=useState(null),[a,setA]=useState([]),[act,setAct]=useState(0);
  const get=useCallback(async()=>{const r=await api('x_get',{id});setA([]);setX(r)},[id]);
  useEffect(()=>{get()},[get]);
  const reading=!!(x&&x.verses);
  useEffect(()=>{if(!reading)return;setAct(x.active);const m=x.min;
    const t=setInterval(async()=>{if(document.visibilityState!=='visible')return;const r=await api('x_beat',{id});if(r.ok){setAct(r.active);if(r.active>=m)get()}},5000);
    return()=>clearInterval(t)},[reading,id,get]);
  const head=<p className="mute">Extra task {ex.findIndex(e=>!e.done)+1} of {ex.length}</p>;
  if(!x)return <p className="mute">Loading task…</p>;
  if(x.err)return <>{head}<p className="err">{x.err}</p></>;
  if(x.waiting)return <>{head}<p className="note">Quiz passed on {x.ref}. Your keyholder must now confirm, in their own account, that they checked your reading with you.</p></>;
  if(x.verses)return <>{head}<p>Read {x.ref} carefully, then answer questions without the text. The timer only counts while this tab is open and visible.</p>
    <div className="bar"><i style={{width:Math.min(100,act/x.min*100)+'%'}}/></div><p className="mute">{Math.floor(act)} of {x.min} seconds</p>
    <div className="note noselect" onCopy={e=>e.preventDefault()} onContextMenu={e=>e.preventDefault()}>{x.verses.map(v=><span key={v.n}><sup>{v.n}</sup> {v.s} </span>)}</div></>;
  if(x.t==='copy')return <>{head}<p>Type these verses of {x.ref} exactly (capitals and punctuation are ignored):</p><div className="note noselect">{x.text}</div>
    <textarea rows={5} value={a[0]||''} onChange={e=>setA([e.target.value])} onPaste={e=>e.preventDefault()}/>
    <button onClick={async()=>{const r=await run('x_answer',{id,answers:[a[0]||'']});if(!r.ok)get()}}>Submit</button></>;
  return <>{head}<p>{x.t==='read'?`Answer from memory about ${x.ref}. A wrong answer resets your reading time.`:'Solve these.'}</p>
    {x.qs.map((q,i)=><label key={i}>{q}<input value={a[i]||''} onChange={e=>{const c=[...a];c[i]=e.target.value;setA(c)}}/></label>)}
    <button onClick={async()=>{const r=await run('x_answer',{id,answers:a});if(!r.ok)get()}}>Submit answers</button></>;
}

function AddKh({onSave}){
  const [o,setO]=useState(false),[c,setC]=useState(''),[ok,setOk]=useState(false);
  if(!o)return <p className="mute">No keyholder yet. <button type="button" className="link" onClick={()=>setO(true)}>Add a keyholder</button> for stronger protection.</p>;
  return <div className="note"><label>Keyholder's code<input autoCapitalize="none" placeholder="abcde-12345" value={c} onChange={e=>setC(e.target.value)}/></label>
    <label className="check"><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/>Permanent: they can never be changed or removed, and must approve every reveal.</label>
    <div className="row"><button disabled={!c||!ok} onClick={()=>onSave(c)}>Add keyholder</button><button className="ghost" onClick={()=>setO(false)}>Cancel</button></div></div>;
}
