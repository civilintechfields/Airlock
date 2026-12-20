import {createCipheriv,createDecipheriv,createHmac,randomBytes} from 'crypto';
const key=u=>createHmac('sha256',process.env.MASTER_KEY).update('airlock-user-'+u).digest();
export function enc(t,u){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(u),iv);
  const ct=Buffer.concat([c.update(t,'utf8'),c.final()]);return [iv,c.getAuthTag(),ct].map(x=>x.toString('base64')).join('.');}
export function dec(s,u){const [iv,tag,ct]=s.split('.').map(x=>Buffer.from(x,'base64'));
  const d=createDecipheriv('aes-256-gcm',key(u),iv);d.setAuthTag(tag);return Buffer.concat([d.update(ct),d.final()]).toString('utf8');}
