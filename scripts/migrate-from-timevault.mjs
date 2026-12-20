#!/usr/bin/env node
// Moves secrets from the OLD single-user "Time Vault" database into ONE account of the new Airlock database.
//
//   OLD_DATABASE_URL=...  (old Time Vault Postgres; omit if it is the same database as Airlock)
//   DATABASE_URL=...      (Airlock Neon database)
//   MASTER_KEY=...        (Airlock's MASTER_KEY)
//   OLD_MASTER_KEY=...    (old app's MASTER_KEY; omit if it is the same value)
//   node scripts/migrate-from-timevault.mjs --user yourusername [--dry-run]
//
// Safe to re-run: items already copied (same owner, title and creation time) are skipped.
// Old tables are only read, never changed.
import {neon} from '@neondatabase/serverless';
import {createDecipheriv,createCipheriv,createHash,createHmac,randomBytes} from 'crypto';

const args=process.argv.slice(2),arg=n=>{const i=args.indexOf(n);return i>=0?args[i+1]:null};
const user=String(arg('--user')||'').trim().toLowerCase(),dry=args.includes('--dry-run');
const newUrl=process.env.DATABASE_URL,oldUrl=process.env.OLD_DATABASE_URL||newUrl;
const newKey=process.env.MASTER_KEY,oldKeySrc=process.env.OLD_MASTER_KEY||newKey;
if(!user||!newUrl||!newKey){console.error('Usage: DATABASE_URL=... MASTER_KEY=... [OLD_DATABASE_URL=... OLD_MASTER_KEY=...] node scripts/migrate-from-timevault.mjs --user <airlock username> [--dry-run]');process.exit(1)}

const oldKey=createHash('sha256').update(oldKeySrc).digest();
const decOld=s=>{const [iv,tag,ct]=s.split('.').map(x=>Buffer.from(x,'base64'));const d=createDecipheriv('aes-256-gcm',oldKey,iv);d.setAuthTag(tag);return Buffer.concat([d.update(ct),d.final()]).toString('utf8')};
const encNew=(t,uid)=>{const k=createHmac('sha256',newKey).update('airlock-user-'+uid).digest(),iv=randomBytes(12),c=createCipheriv('aes-256-gcm',k,iv);
  const ct=Buffer.concat([c.update(t,'utf8'),c.final()]);return [iv,c.getAuthTag(),ct].map(x=>x.toString('base64')).join('.')};
const iso=x=>x?new Date(x).toISOString():null;
const PRESETS={impulse:1,standard:1,strict:1};

const oldDb=neon(oldUrl),newDb=neon(newUrl);
const [u]=await newDb`select id from air_users where username=${user}`;
if(!u){console.error(`No Airlock account named "${user}". Sign up in Airlock first (and finish 2FA), then run this again.`);process.exit(1)}
const [has]=await oldDb`select exists(select 1 from information_schema.tables where table_schema='public' and table_name='items') as ok`;
if(!has.ok){console.error('No old Time Vault table named "items" found in OLD_DATABASE_URL.');process.exit(1)}
const rows=await oldDb`select * from items order by id`;
console.log(`${dry?'[dry run] ':''}Found ${rows.length} old item(s). Target account: ${user}\n`);

let moved=0,dup=0,failed=0;const needKh=[];
for(const r of rows){
  const title=String(r.title||'').slice(0,80);
  if(!title){console.log('  skip (no title) id',r.id);failed++;continue}
  let plain;try{plain=decOld(r.enc)}catch{console.log(`  FAILED  "${title}": cannot decrypt. Is OLD_MASTER_KEY the old app's key?`);failed++;continue}
  const [d]=await newDb`select 1 as x from air_items where owner_id=${u.id} and title=${title} and created_at=${iso(r.created_at)}`;
  if(d){console.log(`  skipped "${title}" (already migrated)`);dup++;continue}
  const photo=r.kind==='photo',cap=r.mode==='capsule',preset=PRESETS[r.preset]?r.preset:'standard';
  if(r.keyholder_email)needKh.push(title);
  console.log(`  ${dry?'would move':'moving'} "${title}" (${photo?'photo':'text'}, ${cap?'capsule':preset})`);
  if(!dry){
    await newDb`insert into air_items(owner_id,title,enc,kind,mode,unlock_at,preset,cooldown_min,checkins,gap_min,window_min,reflect,extras,rotate,rotate_due,delete_after,pend_preset,pend_at,notified,created_at)
      values(${u.id},${title},${encNew(plain,u.id)},${photo?'photo':'text'},${cap?'capsule':'vault'},${iso(r.unlock_at)},${preset},${r.cooldown_min??1440},${r.checkins??0},${r.gap_min??120},${r.window_min??240},${!!r.reflect},${r.extras??0},${!cap&&!photo},${!!r.rotate_due&&!photo},${iso(r.delete_after)},${PRESETS[r.pend_preset]?r.pend_preset:null},${iso(r.pend_at)},${!!r.notified},${iso(r.created_at)})`;
  }
  moved++;
}
console.log(`\n${dry?'Would migrate':'Migrated'} ${moved}, already there ${dup}, failed ${failed}.`);
if(needKh.length)console.log(`\nThese had an emailed keyholder in the old app. Airlock keyholders are accounts, so none were carried over. Add one on each card (Add a keyholder):\n  - ${needKh.join('\n  - ')}`);
console.log('\nNot migrated: old access requests (they restart fresh), old login and 2FA (set up in Airlock).');
process.exit(failed?2:0);
