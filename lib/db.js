import {neon} from '@neondatabase/serverless';
import {DDL} from './schema.js';
export const sql=neon(process.env.DATABASE_URL||'postgres://x:x@localhost/x');
let ready=false;
export async function init(){
  if(ready)return;
  for(const q of DDL){try{await sql.query(q)}catch(e){if(!/already exists|duplicate/i.test(String(e.message)))throw e}}
  ready=true;
}
