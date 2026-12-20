import {neon} from '@neondatabase/serverless';
import {DDL,MIGRATE} from './schema.js';
export const sql=neon(process.env.DATABASE_URL||'postgres://x:x@localhost/x');
const NOURL=!process.env.DATABASE_URL;
let ready=false;
export async function init(){
  if(ready)return;
  if(NOURL)throw new Error('DATABASE_URL is not set');
  for(const q of DDL){try{await sql.query(q)}catch(e){if(!/already exists|duplicate/i.test(String(e.message)))throw e}}
  for(const q of MIGRATE)await sql.query(q);
  ready=true;
}
