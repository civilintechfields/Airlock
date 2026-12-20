'use client';
import {useState,useEffect,useCallback} from 'react';
async function api(a,d={}){const r=await fetch('/api/act',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,...d})});return {ok:r.ok,...(await r.json().catch(()=>({err:'Server error'})))}}
const fmt=s=>{s=Math.max(0,Math.floor(s));if(s>=172800)return `${Math.floor(s/86400)}d ${Math.floor(s%86400/3600)}h ${Math.floor(s%3600/60)}m`;return `${Math.floor(s/3600)}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
const gen=()=>{const c='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',a=crypto.getRandomValues(new Uint32Array(16));return [...a].map(n=>c[n%c.length]).join('')};
const T=x=>new Date(x).getTime();
const PRE={impulse:'Impulse guard: 30 min wait, phrase',standard:'Standard: 24 h, 2 check-ins, reflection, phrase',strict:'Strict: 72 h, 3 daily check-ins, reflection, phrase'};
const toJpeg=f=>new Promise(res=>{const i=new Image();i.onload=()=>{const k=Math.min(1,1200/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.7))};i.src=URL.createObjectURL(f)});
const Secret=({s})=>s.kind==='photo'?<img src={s.secret} alt="Revealed" style={{maxWidth:'100%',borderRadius:8}}/>:<div className="secret">{s.secret}</div>;

const IC={lock:'M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z',shield:'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',clock:'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',check:'M5 12.5l4.5 4.5L19 7.5',user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',plus:'M12 5v14M5 12h14',out:'M10 5H5v14h5M15 8l4 4-4 4M19 12H9',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',key:'M15 7a4 4 0 11-3.2 6.4L4 21H3v-3l8-8A4 4 0 0115 7z'};
const Ico=({n})=><svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={IC[n]}/></svg>;
const Logo=({s=34})=><svg className="logo" width={s} height={s} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="3"/><circle cx="24" cy="24" r="12" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="6 4"/><rect x="21.5" y="3" width="5" height="9" rx="1.5" fill="var(--amber)"/><circle cx="24" cy="24" r="4" fill="var(--amber)"/></svg>;
const Doors=({list})=>{const c=list.findIndex(x=>!x[1]);return <ol className="doors">{list.map(([n,dn],i)=><li key={n} className={dn?'done':i===c?'now':''}><span className="node">{dn?<Ico n="check"/>:i+1}</span><span>{n}</span></li>)}</ol>};
const Gauge=({value,label,sub})=>{const R=52,C=2*Math.PI*R;return <div className="gauge"><svg viewBox="0 0 132 132" aria-hidden="true">
  {Array.from({length:60},(_,i)=>{const a=i/60*2*Math.PI,l=i%5===0?6:3;return <line key={i} className="tick" x1={66+Math.sin(a)*(63-l)} y1={66-Math.cos(a)*(63-l)} x2={66+Math.sin(a)*63} y2={66-Math.cos(a)*63}/>})}
  <circle className="g-track" cx="66" cy="66" r={R}/><circle className="g-val" cx="66" cy="66" r={R} strokeDasharray={C} strokeDashoffset={C*(1-value)} transform="rotate(-90 66 66)"/></svg>
  <div className="g-txt"><b>{label}</b><span>{sub}</span></div></div>};

export default function Home(){
  const [view,setView]=useState('loading'),[tab,setTab]=useState('vaults'),[me,setMe]=useState(null);
  const [d,setD]=useState(null),[kh,setKh]=useState(null),[off,setOff]=useState(0),[,tick]=useState(0);
  const [err,setErr]=useState(''),[msg,setMsg]=useState(''),[show,setShow]=useState({});
  const [mode,setMode]=useState('login'),[au,setAu]=useState({username:'',pw:'',code:''}),[need,setNeed]=useState(false);
  const [tf,setTf]=useState(null),[code,setCode]=useState(''),[codes,setCodes]=useState(null),[cp,setCp]=useState({old:'',nw:''});
  const [f,setF]=useState({title:'Router admin',secret:'',kind:'text',mode:'vault',preset:'standard',extras:0,unlock:'',keyholder:'',ok:false,rotate:true});
  const [imp,setImp]=useState({text:'',preset:'standard',extras:0,keyholder:'',ok:false,rotate:true,rotateNow:true}),[impMsg,setImpMsg]=useState('');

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
  if(view==='auth')return <div className="split"><aside className="brandpane"><div className="bp-in"><Logo s={46}/><h1>Airlock</h1>
      <p className="lead">Put what you cannot be trusted with in a weak moment behind a waiting room.</p>
      <ul className="points"><li><Ico n="clock"/><span><b>Time you cannot skip.</b> Waits run on the server, so changing your phone's clock does nothing.</span></li>
        <li><Ico n="check"/><span><b>Effort that proves intent.</b> Check-ins, a written reflection, and reading tasks.</span></li>
        <li><Ico n="user"/><span><b>A person in the loop.</b> A keyholder you choose approves every reveal.</span></li></ul></div></aside>
    <section className="formpane"><form className="authcard" onSubmit={e=>{e.preventDefault();go()}}>
      <h2>{{login:'Welcome back',signup:'Create your account',forgot:'Reset your password'}[mode==='reset'?'forgot':mode]}</h2>
      <p className="sub">{{login:'Log in to your vaults.',signup:'Two-factor login is set up right after.',forgot:'Prove it is you with your authenticator or a recovery code.'}[mode==='reset'?'forgot':mode]}</p>
      {msg&&<p className="ok">{msg}</p>}
      <label>Username<input autoComplete="username" autoCapitalize="none" value={au.username} onChange={set('username')} required/></label>
      {mode==='forgot'&&<label>2FA code or recovery code<input autoComplete="one-time-code" value={au.code} onChange={set('code')} required/></label>}
      <label>{mode==='forgot'?'New password (10+ characters)':mode==='signup'?'Password (10+ characters)':'Password'}<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} value={au.pw} onChange={set('pw')} required/></label>
      {mode==='login'&&need&&<label>2FA code or recovery code<input autoComplete="one-time-code" value={au.code} onChange={set('code')} autoFocus/></label>}
      <button type="submit" className="wide">{{login:'Log in',signup:'Create account',forgot:'Set new password'}[mode]}</button>
      {err&&<p className="err" role="alert" style={{marginTop:12}}>{err}</p>}
      <div className="links">
        {mode!=='login'&&<button type="button" className="link" onClick={()=>sw('login')}>Log in</button>}
        {mode!=='signup'&&<button type="button" className="link" onClick={()=>sw('signup')}>Create account</button>}
        {mode==='login'&&<button type="button" className="link" onClick={()=>sw('forgot')}>Forgot password</button>}</div></form></section></div>;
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
  const parsed=imp.text.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^([^:\t]+)[:\t]\s*(.+)$/);return m?{title:m[1].trim(),secret:m[2].trim()}:null}),rows=parsed.filter(Boolean),bad=parsed.length-rows.length;
  const act=async(a,rid)=>{setErr('');const r=await api(a,{rid});if(!r.ok)setErr(r.err||'Failed');load()};
  const TABS=[['vaults','My vaults','lock'],['keyholder','Keyholder','shield'],['security','Security','key']];
  return <>
    <header className="appbar"><div className="bar-in"><div className="brand"><Logo s={28}/><span>Airlock</span></div>
      <nav className="tabs">{TABS.map(([k,v,ic])=><button key={k} className={tab===k?'on':''} onClick={()=>setTab(k)}><Ico n={ic}/>{v}{k==='keyholder'&&kh?.rows?.length?` (${kh.rows.length})`:''}</button>)}</nav>
      <div className="acct"><span className="who"><Ico n="user"/>{me?.username}</span><button className="icon" onClick={logout} aria-label="Log out" title="Log out"><Ico n="out"/></button></div></div></header>
    <main className="wrap">
    {err&&<p className="err banner" role="alert">{err}</p>}
    {tab==='vaults'&&<>
      <p className="streak"><Ico n="shield"/><span>You have gone <b>{d.days} {d.days===1?'day':'days'}</b> since your last reveal and cancelled <b>{d.cancelled}</b> {d.cancelled===1?'request':'requests'}.</span></p>
      {d.items.length===0&&<div className="card empty"><span className="badge"><Ico n="lock"/></span><h2>Nothing locked yet</h2><p className="mute">Save a password, PIN or photo below. You can name a keyholder now or add one later.</p></div>}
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
          {f.keyholder&&<label className="check"><input type="checkbox" checked={f.ok} onChange={e=>setF({...f,ok:e.target.checked})}/>The keyholder can never be changed or removed, and must approve every reveal.</label>}
          {f.kind==='text'&&<label className="check"><input type="checkbox" checked={f.rotate} onChange={e=>setF({...f,rotate:e.target.checked})}/>Require a new secret after every reveal (recommended). Turning this off later takes 7 days.</label>}</>}
        <button className="wide" disabled={!f.secret||!f.title||(cap&&!f.unlock)||(!cap&&f.keyholder&&!f.ok)} onClick={async()=>{const x=await run('add',{...f,unlock:f.unlock?new Date(f.unlock).toISOString():''});if(x.ok)setF({...f,secret:'',keyholder:'',ok:false})}}>Save to vault</button>
        {cap&&<p className="mute">A capsule cannot be opened or deleted before its time.</p>}</details>
      <details className="card add"><summary>Import existing secrets</summary>
        <p className="mute">Move passwords you already use into Airlock. One per line as <b>name: secret</b>. They are encrypted before they are stored. Clear this box afterwards.</p>
        <label>Secrets<textarea rows={6} spellCheck={false} autoCapitalize="none" autoComplete="off" value={imp.text} onChange={e=>setImp({...imp,text:e.target.value})} placeholder={'Router admin: s3cret\nPhone passcode: 482193'}/></label>
        <p className={bad?'err':'mute'}>{rows.length} ready{bad?`, ${bad} line${bad>1?'s':''} not understood (use name: secret)`:''}</p>
        <div className="grid2"><label>Rules<select value={imp.preset} onChange={e=>setImp({...imp,preset:e.target.value})}>{Object.entries(PRE).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
          <label>Random extra tasks<select value={imp.extras} onChange={e=>setImp({...imp,extras:+e.target.value})}><option value={0}>None</option><option value={1}>1 per request</option><option value={2}>2 per request</option></select></label></div>
        <label>Keyholder's code (optional)<input autoCapitalize="none" placeholder="abcde-12345" value={imp.keyholder} onChange={e=>setImp({...imp,keyholder:e.target.value})}/></label>
        {imp.keyholder&&<label className="check"><input type="checkbox" checked={imp.ok} onChange={e=>setImp({...imp,ok:e.target.checked})}/>The keyholder can never be changed or removed, and must approve every reveal.</label>}
        <label className="check"><input type="checkbox" checked={imp.rotate} onChange={e=>setImp({...imp,rotate:e.target.checked})}/>Require a new secret after every reveal (recommended)</label>
        <label className="check"><input type="checkbox" checked={imp.rotateNow} onChange={e=>setImp({...imp,rotateNow:e.target.checked})}/>I will change each one on its device right after importing (recommended). Airlock then asks for the new value, so the old one you still remember stops working.</label>
        <button className="wide" disabled={!rows.length||bad>0||(imp.keyholder&&!imp.ok)} onClick={async()=>{setImpMsg('');const x=await run('import',{items:rows,preset:imp.preset,extras:imp.extras,keyholder:imp.keyholder,rotate:imp.rotate,rotateNow:imp.rotateNow});if(x.ok){setImp({...imp,text:'',keyholder:'',ok:false});setImpMsg(`Imported ${x.count} secret${x.count>1?'s':''}.`)}}}>Import {rows.length||''} secret{rows.length===1?'':'s'}</button>
        {impMsg&&<p className="ok">{impMsg}</p>}</details></>}
    {tab==='keyholder'&&<>
      <p className="sub">Requests from people who named you as their keyholder. Never approve unless you have verified them yourself.</p>
      {(!kh||kh.rows.length===0)&&<div className="card empty"><span className="badge"><Ico n="shield"/></span><h2>All quiet</h2><p className="mute">No active requests. This page refreshes by itself, so keep it open when someone is working through their steps.</p></div>}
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
  </main></>;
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
  const ico=cap?(unlock>0?'lock':'eye'):r?(rev?'eye':'clock'):'lock';
  return <section className="card item" data-s={st[1]}>
    <div className="ihead"><span className="badge"><Ico n={ico}/></span><div className="ititle"><h2>{it.title}</h2>
      <p>{cap?'Time capsule':PRE[it.preset].split(':')[0]}, {it.kh?`keyholder ${it.kh}`:'no keyholder'}</p></div><span className={'chip '+st[1]}>{st[0]}</span></div>
    {steps&&<Doors list={steps}/>}
    {!cap&&!it.kh&&!r&&<AddKh onSave={c=>run('set_kh',{id:it.id,keyholder:c})}/>}
    {cap&&unlock>0&&<><div className="timer">{fmt(unlock)}</div><p className="mute">Sealed until {new Date(it.unlock_at).toLocaleString()}. It cannot be opened or deleted before then.</p></>}
    {cap&&unlock<=0&&!s&&<button onClick={async()=>{const x=await run('open',{id:it.id});if(x.ok)setShow({...show,[it.id]:{...x,until:'2999-01-01'}})}}>Open capsule</button>}
    {cap&&s&&<Secret s={s}/>}
    {!cap&&it.rotate_due&&!r&&<RotateBox onSave={x=>run('rotate',{id:it.id,secret:x})}/>}
    {!cap&&!r&&!it.rotate_due&&<div className="panel"><p className="mute" style={{margin:0}}>{PRE[it.preset]}</p>
      <div className="row"><button onClick={()=>run('request',{id:it.id})}>Request access</button></div>
      <label>Change rules <span className="mute">(weaker rules take 7 days)</span><select value={it.preset} onChange={e=>run('rules',{id:it.id,preset:e.target.value})}>{Object.entries(PRE).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      {it.kind==='text'&&<label>After a reveal <span className="mute">(turning rotation off takes 7 days)</span><select value={it.rotate?'on':'off'} onChange={e=>run('set_rotate',{id:it.id,rotate:e.target.value==='on'})}><option value="on">Require a new secret</option><option value="off">Allow keeping the same secret</option></select></label>}
      {it.rot_off_at&&<p className="note">Rotation turns off on {new Date(it.rot_off_at).toLocaleString()}. <button type="button" className="link" onClick={()=>run('set_rotate',{id:it.id,rotate:true})}>Cancel</button></p>}
      {it.pend_preset&&<p className="note">Weaker rules ({it.pend_preset}) apply on {new Date(it.pend_at).toLocaleString()}.</p>}</div>}
    {r&&left>0&&<div className="gaugebox"><Gauge value={Math.min(1,Math.max(0,1-left/total))} label={fmt(left)} sub="until the next step"/>
      <p className="mute" style={{flex:1,minWidth:180}}>The cooldown runs on server time, so changing your device clock does nothing. You can leave and come back.</p></div>}
    {r&&n>0&&!ckOk&&<div className="panel"><b>Check-in {done+1} of {n}.</b> {now<due?`Opens in ${fmt((due-now)/1000)}.`:`Open now, closes in ${fmt((miss-now)/1000)}. Missing it resets your progress.`}
      <div className="row"><button disabled={now<due} onClick={()=>run('checkin',{id:it.id})}>I'm still sure</button></div></div>}
    {r&&left<=0&&ckOk&&it.reflect&&!r.has_refl&&<div className="panel"><Reflect onDone={t=>run('reflect',{id:it.id,text:t})}/></div>}
    {r&&left<=0&&ckOk&&reflOk&&!exDone&&<div className="panel"><Extra key={it.id+'-'+r.ex.filter(x=>x.done).length+'-'+r.ex.filter(x=>x.quiz).length} id={it.id} run={run} ex={r.ex}/></div>}
    {r&&left<=0&&ckOk&&reflOk&&exDone&&!r.phrase_at&&<div className="panel"><Phrase phrase={d.phrase} onDone={t=>run('phrase',{id:it.id,text:t})}/></div>}
    {r&&left<=0&&r.phrase_at&&!revealed&&(it.kh&&!r.approved?<p className="note">Waiting for {it.kh} to approve. Message them to open Airlock, Keyholder tab. They must verify it is really you. Approval lasts 30 minutes.</p>
      :<div className="panel"><p className="ok" style={{margin:0}}><b>{it.kh?'Keyholder approved.':'All steps done.'}</b> The secret will show for 5 minutes.</p><div className="row"><button onClick={reveal}>Reveal now</button></div></div>)}
    {revealed&&!cap&&<div className="panel warn"><Secret s={s}/><div className="bar"><i style={{width:`${Math.max(0,(T(s.until)-now)/3e3)}%`}}/></div>
      <p style={{margin:0}}>Hides in <b>{fmt((T(s.until)-now)/1000)}</b>. {it.rotate?'After it hides, change the password on the device, then save the new one here.':'Rotation is off for this item, so the same secret stays valid afterwards.'}</p></div>}
    <div className="row">
      {r&&!r.reveal_until&&<button className="ghost" onClick={()=>run('cancel',{id:it.id})}>Cancel request</button>}
      {canDel&&!it.delete_after&&<button className="ghost" onClick={()=>run('del_request',{id:it.id})}>Schedule deletion (7 days)</button>}</div>
    {canDel&&it.delete_after&&<div className="note">Deletion scheduled for {new Date(it.delete_after).toLocaleString()}.
      <div className="row"><button className="ghost" disabled={T(it.delete_after)>now} onClick={()=>run('del_confirm',{id:it.id})}>Delete now</button><button className="ghost" onClick={()=>run('del_cancel',{id:it.id})}>Keep it</button></div></div>}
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
  return <><p className="note">Change this secret on the device now, then save the new value here so the old one stops working.</p>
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
