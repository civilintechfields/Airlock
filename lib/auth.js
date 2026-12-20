import {createHmac,timingSafeEqual,scryptSync,randomBytes,createHash} from 'crypto';
const sig=v=>createHmac('sha256',process.env.SESSION_SECRET).update(v).digest('hex');
export function same(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y)}
export const session=(uid,mfa)=>{const p=`${uid}.${Date.now()+7*864e5}.${mfa?1:0}`;return p+'.'+sig(p)};
export function readSession(c){if(!c)return null;const a=c.split('.');if(a.length!==4)return null;
  const p=a.slice(0,3).join('.');if(!same(a[3],sig(p))||Number(a[1])<Date.now())return null;return{uid:Number(a[0]),mfa:a[2]==='1'}}
export const hashPw=(p,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(p,salt,32).toString('hex');
export const checkPw=(p,h)=>same(hashPw(p,String(h).split(':')[0]),h);
export const sha=t=>createHash('sha256').update(String(t)).digest('hex');
