import {cookies} from 'next/headers';
import {sql,init} from '@/lib/db';
import {enc,dec} from '@/lib/crypto';
import {session,readSession,hashPw,checkPw,sha} from '@/lib/auth';
import {mail} from '@/lib/mail';
import {newSecret,verify} from '@/lib/totp';
import {randomBytes,randomInt} from 'crypto';
import {assign,quiz,puzzle,copyText,minRead,letters} from '@/lib/tasks';
const PHRASE='I am choosing to open this on purpose and I accept what happens next.';
const EMAIL=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const mask=e=>e?e.replace(/^(.).*(@.*)$/,'$1***$2'):null;
const J=(o,s=200)=>Response.json(o,{status:s});
const P={impulse:{c:30,n:0,g:0,w:0,r:false},standard:{c:1440,n:2,g:120,w:240,r:true},strict:{c:4320,n:3,g:1200,w:480,r:true}};
const setRules=(id,k)=>{const p=P[k];return sql`update al_items set preset=${k},cooldown_min=${p.c},checkins=${p.n},gap_min=${p.g},window_min=${p.w},reflect=${p.r},pend_preset=null,pend_at=null where id=${id}`};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const DUMMY=hashPw('dummy-password');
const COOKIE={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',maxAge:604800,path:'/'};
export async function POST(req){try{return await handle(req)}catch(e){console.error(e);return J({err:String(e?.message).includes('DATABASE_URL')?'Server is not configured: DATABASE_URL is missing.':'Server error. Please try again.'},500)}}
async function handle(req){
  let b;try{b=await req.json()}catch{return J({err:'bad request'},400)}
  const jar=await cookies();await init();const a=String(b.a||'');
  const email=String(b.email||'').trim().toLowerCase(),pwIn=String(b.pw||'');

  // ---------- public ----------
  if(a==='signup'){
    if(!EMAIL.test(email)||pwIn.length<10||pwIn.length>200)return J({err:'Enter a valid email and a password of at least 10 characters'},400);
    const [u]=await sql`select verified from al_users where email=${email}`;
    if(u?.verified)return J({});
    const t=randomBytes(24).toString('hex');
    await sql`insert into al_users(email,pw,verify_hash) values(${email},${hashPw(pwIn)},${sha(t)}) on conflict (email) do update set pw=excluded.pw,verify_hash=excluded.verify_hash where al_users.verified=false`;
    const ok=await mail(email,'Verify your Airlock account',`Confirm your email to finish creating your Airlock account:\n${process.env.APP_URL}/?verify=${t}`);
    return ok?J({}):J({err:'Could not send the verification email. Try again later.'},502);
  }
  if(a==='verify'){
    const r=await sql`update al_users set verified=true,verify_hash=null where verify_hash=${sha(b.t||'')} and verified=false returning id`;
    return r.length?J({}):J({err:'This link is invalid or already used.'},400);
  }
  if(a==='forgot'){
    const [u]=await sql`select id from al_users where email=${email} and verified`;
    if(u){const t=randomBytes(24).toString('hex');
      await sql`update al_users set reset_hash=${sha(t)},reset_exp=now()+interval '1 hour' where id=${u.id}`;
      await mail(email,'Reset your Airlock password',`Reset link (valid 1 hour). You will still need your 2FA code to log in afterwards.\n${process.env.APP_URL}/?reset=${t}`);}
    return J({});
  }
  if(a==='reset'){
    if(pwIn.length<10||pwIn.length>200)return J({err:'Password must be at least 10 characters'},400);
    const r=await sql`update al_users set pw=${hashPw(pwIn)},reset_hash=null,reset_exp=null,failed=0,locked_until=null where reset_hash=${sha(b.t||'')} and reset_exp>now() returning id`;
    return r.length?J({}):J({err:'This reset link is invalid or expired.'},400);
  }
  if(a==='login'){
    const [u]=await sql`select * from al_users where email=${email}`;
    if(u?.locked_until&&new Date(u.locked_until)>new Date())return J({err:'Too many attempts. Try again in 15 minutes.'},429);
    const pwOk=checkPw(pwIn,u?.pw||DUMMY);
    const fail=async(need)=>{if(u)await sql`update al_users set failed=failed+1,locked_until=case when failed+1>=5 then now()+interval '15 minutes' else locked_until end where id=${u.id}`;await wait(800);return J({err:'Wrong email, password or code, or email not verified',need},401)};
    if(!u||!u.verified||!pwOk)return fail(false);
    if(u.totp){
      const c=String(b.code||'').trim().toLowerCase();
      if(!c)return J({need:true},401);
      if(/^\d{6}$/.test(c)){if(!verify(dec(u.totp,u.id),c))return fail(true)}
      else{const rec=u.recovery||[],h=sha(c);if(!rec.includes(h))return fail(true);
        await sql`update al_users set recovery=${JSON.stringify(rec.filter(x=>x!==h))}::jsonb where id=${u.id}`}
    }
    await sql`update al_users set failed=0,locked_until=null where id=${u.id}`;
    jar.set('a',session(u.id,!!u.totp),COOKIE);return J({});
  }
  if(a==='logout'){jar.delete('a');return J({})}

  // ---------- signed in ----------
  const sess=readSession(jar.get('a')?.value);
  const [U]=sess?await sql`select id,email,(totp is not null) has2fa from al_users where id=${sess.uid} and verified`:[];
  if(!U)return J({err:'auth'},401);
  if(a==='me')return J({email:U.email,has2fa:U.has2fa,mfa:sess.mfa});
  if(a==='totp_start'){
    if(U.has2fa)return J({err:'2FA is already on'},400);
    const s=newSecret();await sql`update al_users set totp_pending=${enc(s,U.id)} where id=${U.id}`;
    return J({secret:s,uri:`otpauth://totp/Airlock:${encodeURIComponent(U.email)}?secret=${s}&issuer=Airlock`});
  }
  if(a==='totp_confirm'){
    const [p]=await sql`select totp_pending from al_users where id=${U.id}`;
    if(U.has2fa||!p?.totp_pending||!verify(dec(p.totp_pending,U.id),b.code||''))return J({err:'Wrong code'},400);
    const codes=Array.from({length:8},()=>randomBytes(4).toString('hex').replace(/^(.{4})/,'$1-'));
    await sql`update al_users set totp=totp_pending,totp_pending=null,recovery=${JSON.stringify(codes.map(sha))}::jsonb where id=${U.id}`;
    jar.set('a',session(U.id,true),COOKIE);return J({codes});
  }
  if(!sess.mfa||!U.has2fa)return J({err:'auth'},401);

  if(a==='chpw'){
    const [u]=await sql`select pw from al_users where id=${U.id}`;
    const nw=String(b.nw||'');
    if(!checkPw(String(b.old||''),u.pw))return J({err:'Current password is wrong'},400);
    if(nw.length<10||nw.length>200)return J({err:'New password must be at least 10 characters'},400);
    await sql`update al_users set pw=${hashPw(nw)} where id=${U.id}`;return J({});
  }
  if(a==='list'){
    for(const x of await sql`select id,pend_preset from al_items where owner_id=${U.id} and pend_at<=now()`)await setRules(x.id,x.pend_preset);
    await sql`update al_requests set status='done' where status='active' and reveal_until<now()`;
    await sql`update al_requests r set checkins_done=0,last_checkin_at=now() from al_items i where r.item_id=i.id and r.status='active' and i.checkins>0 and r.checkins_done<i.checkins and now()>r.last_checkin_at+(i.gap_min+i.window_min)*interval '1 minute'`;
    const items=await sql`select i.id,i.title,i.kind,i.mode,i.unlock_at,i.preset,i.cooldown_min,i.checkins,i.gap_min,i.window_min,i.reflect,i.extras,i.rotate_due,i.delete_after,i.pend_preset,i.pend_at,k.email ke from al_items i left join al_users k on k.id=i.keyholder_id where i.owner_id=${U.id} order by i.id`;
    const reqs=await sql`select r.item_id,r.extras,r.started_at,r.phrase_at,r.reveal_until,r.checkins_done,r.last_checkin_at,(r.reflection is not null) has_refl,(r.approved_at is not null and r.approved_at>now()-interval '30 minutes') approved from al_requests r join al_items i on i.id=r.item_id where i.owner_id=${U.id} and r.status='active'`;
    const rq=reqs.map(({extras,...q})=>({...q,ex:(extras||[]).map(x=>({t:x.t,done:x.done,quiz:!!x.quiz_ok}))}));
    const [c]=await sql`select count(*)::int n from al_requests r join al_items i on i.id=r.item_id where i.owner_id=${U.id} and r.status='cancelled'`;
    const [t]=await sql`select now() now`;
    const [s]=await sql`select floor(extract(epoch from (now()-coalesce((select max(r.reveal_until) from al_requests r join al_items i on i.id=r.item_id where i.owner_id=${U.id} and r.reveal_until is not null),(select min(created_at) from al_items where owner_id=${U.id}),now())))/86400)::int days`;
    return J({now:t.now,cancelled:c.n,days:s.days,phrase:PHRASE,items:items.map(({ke,...i})=>({...i,kh:mask(ke),req:rq.find(r=>r.item_id===i.id)||null}))});
  }
  if(a==='add'){
    const cap=b.mode==='capsule',photo=b.kind==='photo',sec=String(b.secret||''),title=String(b.title||'').trim().slice(0,80);
    if(!title||!sec)return J({err:'Name and secret are required'},400);
    if(photo&&(!sec.startsWith('data:image/jpeg')||sec.length>3e6))return J({err:'Photo must be a JPEG under about 2 MB'},400);
    if(!photo&&sec.length>5000)return J({err:'Secret is too long'},400);
    if(cap&&!(new Date(b.unlock)>new Date(Date.now()+6e4)))return J({err:'Unlock time must be in the future'},400);
    const [n]=await sql`select count(*)::int n from al_items where owner_id=${U.id}`;
    if(n.n>=20)return J({err:'You can store at most 20 items'},400);
    let kid=null;
    if(!cap){
      const ke=String(b.keyholder||'').trim().toLowerCase();
      if(!EMAIL.test(ke))return J({err:'A keyholder is required. Enter their Airlock email.'},400);
      const [k]=await sql`select id from al_users where email=${ke} and verified`;
      if(!k)return J({err:'No Airlock account with that email. Ask them to sign up first.'},400);
      if(k.id===U.id)return J({err:'You cannot be your own keyholder'},400);
      kid=k.id;
    }
    const key=P[b.preset]?b.preset:'standard',p=P[key],ex=Math.min(2,Math.max(0,Math.floor(+b.extras||0)));
    await sql`insert into al_items(owner_id,keyholder_id,title,enc,kind,mode,unlock_at,preset,cooldown_min,checkins,gap_min,window_min,reflect,extras) values(${U.id},${kid},${title},${enc(sec,U.id)},${photo?'photo':'text'},${cap?'capsule':'vault'},${cap?new Date(b.unlock).toISOString():null},${key},${p.c},${p.n},${p.g},${p.w},${p.r},${cap?0:ex})`;
    return J({});
  }
  // keyholder duties
  if(a==='kh_list'){
    const rows=await sql`select r.id,i.title,o.email oe,r.extras,r.phrase_at,r.started_at,i.checkins,r.checkins_done,(now()>=r.started_at+i.cooldown_min*interval '1 minute') cooled,(r.approved_at is not null and r.approved_at>now()-interval '30 minutes') approved from al_requests r join al_items i on i.id=r.item_id join al_users o on o.id=i.owner_id where i.keyholder_id=${U.id} and r.status='active' order by r.id`;
    return J({rows:rows.map(r=>{const ex=r.extras||[],rd=ex.find(x=>x.t==='read'&&x.quiz_ok&&!x.done);
      return{id:r.id,title:r.title,owner:r.oe,started:r.started_at,approved:r.approved,confirm:rd?rd.ref:null,stage:r.phrase_at?'approve':rd?'read':'working',
        progress:`${r.cooled?'cooldown done':'cooldown running'}, check-ins ${r.checkins_done}/${r.checkins}, tasks ${ex.filter(x=>x.done).length}/${ex.length}`}})});
  }
  if(a.startsWith('kh_')){
    const rid=Number(b.rid);if(!Number.isInteger(rid))return J({err:'bad request'},400);
    const [r]=await sql`select r.id,r.extras,r.phrase_at from al_requests r join al_items i on i.id=r.item_id where r.id=${rid} and i.keyholder_id=${U.id} and r.status='active'`;
    if(!r)return J({err:'Request not found'},404);
    if(a==='kh_confirm'){const ex=r.extras||[],x=ex.find(x=>x.t==='read'&&x.quiz_ok&&!x.done);if(!x)return J({err:'Nothing to confirm'},400);
      x.done=true;await sql`update al_requests set extras=${JSON.stringify(ex)}::jsonb where id=${r.id}`;return J({})}
    if(a==='kh_approve'){if(!r.phrase_at)return J({err:'They have not finished all steps yet'},400);await sql`update al_requests set approved_at=now() where id=${r.id}`;return J({})}
    if(a==='kh_deny'){await sql`update al_requests set status='denied' where id=${r.id}`;return J({})}
    return J({err:'bad action'},400);
  }

  // ---------- per-item actions (owner only) ----------
  const id=Number(b.id);if(!Number.isInteger(id))return J({err:'bad request'},400);
  if(a==='open'){const [i]=await sql`select enc,kind,(now()>=unlock_at) ok from al_items where id=${id} and owner_id=${U.id} and mode='capsule'`;
    if(!i?.ok)return J({err:'Still locked'},403);return J({secret:dec(i.enc,U.id),kind:i.kind})}
  if(a==='rules'){
    const [c]=await sql`select cooldown_min,checkins,reflect from al_items where id=${id} and owner_id=${U.id} and mode='vault'`,p=P[b.preset];
    if(!c||!p)return J({err:'bad request'},400);
    if(p.c>=c.cooldown_min&&p.n>=c.checkins&&p.r>=c.reflect)await setRules(id,b.preset);
    else await sql`update al_items set pend_preset=${b.preset},pend_at=now()+interval '7 days' where id=${id}`;
    return J({});
  }
  if(a==='del_request'){await sql`update al_items set delete_after=now()+interval '7 days' where id=${id} and owner_id=${U.id} and delete_after is null and (mode='vault' or now()>=unlock_at)`;return J({})}
  if(a==='del_cancel'){await sql`update al_items set delete_after=null where id=${id} and owner_id=${U.id}`;return J({})}
  if(a==='del_confirm'){await sql`delete from al_items where id=${id} and owner_id=${U.id} and delete_after<=now()`;return J({})}
  if(a==='request'){
    const n=await sql`insert into al_requests(item_id) select i.id from al_items i where i.id=${id} and i.owner_id=${U.id} and i.mode='vault' on conflict (item_id) where status='active' do nothing returning id`;
    if(n.length){
      const [i]=await sql`select i.title,i.extras,k.email ke from al_items i left join al_users k on k.id=i.keyholder_id where i.id=${id}`;
      if(i.extras>0)await sql`update al_requests set extras=${JSON.stringify(await assign(i.extras))}::jsonb where id=${n[0].id}`;
      if(i.ke)await mail(i.ke,'Airlock: access requested',`${U.email} started a request to open "${i.title}". Nothing is needed from you yet. When they finish the steps you will be asked to approve in the Keyholder tab. Verify it is really them first (call or video).`);
    }
    return J({});
  }
  if(a==='cancel'){await sql`update al_requests set status='cancelled' where item_id=${id} and status='active' and reveal_until is null and item_id in (select id from al_items where owner_id=${U.id})`;return J({})}
  if(a==='rotate'){
    const sec=String(b.secret||'');if(!sec||sec.length>5000)return J({err:'Enter the new secret'},400);
    await sql`update al_items set enc=${enc(sec,U.id)},rotate_due=false where id=${id} and owner_id=${U.id} and kind='text' and not exists(select 1 from al_requests where item_id=${id} and status='active')`;return J({});
  }
  const [r]=await sql`select i.title,i.keyholder_id k,ku.email ke,i.reflect,r.extras,r.id,r.phrase_at,r.reveal_until,r.reflection,i.enc,i.kind,(r.reveal_until is null or r.reveal_until>now()) live,(r.approved_at is not null and r.approved_at>now()-interval '30 minutes') approved,(now()>=r.started_at+i.cooldown_min*interval '1 minute') cooled,(i.checkins=0 or r.checkins_done>=i.checkins) ck from al_requests r join al_items i on i.id=r.item_id left join al_users ku on ku.id=i.keyholder_id where r.item_id=${id} and i.owner_id=${U.id} and r.status='active'`;
  if(a==='checkin'){
    const [c]=await sql`select r.id,(now()>=r.last_checkin_at+i.gap_min*interval '1 minute') due from al_requests r join al_items i on i.id=r.item_id where r.item_id=${id} and i.owner_id=${U.id} and r.status='active' and r.checkins_done<i.checkins`;
    if(!c||!c.due)return J({err:'Too early for the next check-in'},403);
    await sql`update al_requests set checkins_done=checkins_done+1,last_checkin_at=now() where id=${c.id}`;return J({});
  }
  if(a==='reflect'){
    const w=String(b.text||'').trim().split(/\s+/).filter(Boolean).length;
    if(!r||!r.cooled||!r.ck||!r.reflect||w<100)return J({err:'Write at least 100 words once the earlier steps are done'},403);
    await sql`update al_requests set reflection=${String(b.text).slice(0,5000)} where id=${r.id}`;return J({});
  }
  const pre=r&&r.cooled&&r.ck&&(!r.reflect||r.reflection);
  if(a.startsWith('x_')){
    const ex=r?.extras||[],cur=ex.find(x=>!x.done);
    if(!pre||!cur)return J({err:'No task is active yet'},403);
    const save=()=>sql`update al_requests set extras=${JSON.stringify(ex)}::jsonb where id=${r.id}`,min=cur.t==='read'?minRead(cur):0;
    if(a==='x_get'){
      if(cur.t==='puzzle')return J({t:'puzzle',qs:puzzle(cur.seed).map(x=>x.q)});
      if(cur.t==='copy')return J({t:'copy',ref:cur.ref,text:copyText(cur)});
      if(cur.quiz_ok)return J({t:'read',waiting:true,ref:cur.ref});
      if((cur.active||0)<min)return J({t:'read',ref:cur.ref,verses:cur.verses,min,active:Math.floor(cur.active||0)});
      return J({t:'read',ref:cur.ref,qs:quiz(cur).map(x=>x.q)});
    }
    if(a==='x_beat'){
      if(cur.t!=='read'||(cur.active||0)>=min)return J({err:'n/a'},400);
      const t=Date.now(),g=t-(cur.last||0);
      if(g>=4000&&g<=12000)cur.active=(cur.active||0)+g/1000;
      if(g>=4000){cur.last=t;await save()}
      return J({active:Math.floor(cur.active||0)});
    }
    if(a==='x_answer'){
      const A=(Array.isArray(b.answers)?b.answers:[]).map(v=>String(v).trim().toLowerCase().replace(/[^a-z0-9]/g,''));let ok=false;
      if(cur.t==='puzzle'){ok=puzzle(cur.seed).every((x,i)=>A[i]===x.a);if(!ok)cur.seed=randomInt(1e9)}
      else if(cur.t==='copy')ok=letters(String(b.answers?.[0]||''))===letters(copyText(cur));
      else if((cur.active||0)>=min){ok=quiz(cur).every((x,i)=>A[i]===x.a);if(!ok){cur.active=0;cur.seed=randomInt(1e9)}}
      if(ok){if(cur.t==='read'&&r.k)cur.quiz_ok=true;else cur.done=true}
      await save();return ok?J({}):J({err:'Not right. Try again.'},400);
    }
  }
  const ready=pre&&(r.extras||[]).every(x=>x.done);
  if(a==='phrase'){
    if(!ready||b.text!==PHRASE)return J({err:'Earlier steps not finished or phrase not exact'},403);
    await sql`update al_requests set phrase_at=now() where id=${r.id}`;
    if(r.ke)await mail(r.ke,`Airlock: approval needed for "${r.title}"`,`${U.email} finished every step. Open Airlock > Keyholder tab, verify it is really them (call or video, not text), then approve or deny.\n${process.env.APP_URL}`);
    return J({});
  }
  if(a==='reveal'){
    if(!ready||!r.phrase_at||!r.live||(r.k&&!r.approved&&!r.reveal_until))return J({err:'Not allowed yet'},403);
    if(!r.reveal_until){await sql`update al_requests set reveal_until=now()+interval '5 minutes' where id=${r.id}`;await sql`update al_items set rotate_due=true where id=${id}`}
    const [u]=await sql`select reveal_until from al_requests where id=${r.id}`;
    return J({secret:dec(r.enc,U.id),kind:r.kind,until:u.reveal_until});
  }
  return J({err:'bad action'},400);
}
