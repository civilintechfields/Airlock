import {createHmac,randomBytes} from 'crypto';
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const newSecret=()=>[...randomBytes(32)].map(b=>A[b%32]).join('');
const d32=s=>Buffer.from(s.split('').map(c=>A.indexOf(c).toString(2).padStart(5,'0')).join('').match(/.{8}/g).map(b=>parseInt(b,2)));
export function code(s,t=Date.now()){const c=Buffer.alloc(8);c.writeBigUInt64BE(BigInt(Math.floor(t/30000)));
  const h=createHmac('sha1',d32(s)).update(c).digest(),o=h[19]&15;return String((h.readUInt32BE(o)&0x7fffffff)%1e6).padStart(6,'0')}
export const verify=(s,x)=>[-1,0,1].some(d=>code(s,Date.now()+d*30000)===String(x).trim());
