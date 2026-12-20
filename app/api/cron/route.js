import {sql,init} from '@/lib/db';
import {mail} from '@/lib/mail';
export async function GET(req){
  const u=new URL(req.url);
  if(!process.env.CRON_SECRET||(req.headers.get('authorization')!=='Bearer '+process.env.CRON_SECRET&&u.searchParams.get('key')!==process.env.CRON_SECRET))return new Response('no',{status:401});
  try{await init();let sent=0;
    for(const r of await sql`select r.id,i.title,o.email from al_requests r join al_items i on i.id=r.item_id join al_users o on o.id=i.owner_id where r.status='active' and i.checkins>0 and r.checkins_done<i.checkins and now()>=r.last_checkin_at+i.gap_min*interval '1 minute' and (r.reminded_at is null or r.reminded_at<r.last_checkin_at)`){
      if(await mail(r.email,'Check-in due',`Your check-in for "${r.title}" is open now. Open Airlock and confirm before the window closes, or progress resets.\n${process.env.APP_URL}`)){await sql`update al_requests set reminded_at=now() where id=${r.id}`;sent++}}
    for(const i of await sql`select i.id,i.title,o.email from al_items i join al_users o on o.id=i.owner_id where i.mode='capsule' and not i.notified and now()>=i.unlock_at`){
      if(await mail(i.email,'Time capsule unlocked',`"${i.title}" is now unlocked.\n${process.env.APP_URL}`)){await sql`update al_items set notified=true where id=${i.id}`;sent++}}
    return Response.json({sent});
  }catch(e){console.error(e);return Response.json({err:'error'},{status:500})}
}
