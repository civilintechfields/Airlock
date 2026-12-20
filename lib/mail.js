export async function mail(to,subject,text){
  if(!process.env.RESEND_API_KEY||!process.env.MAIL_FROM)return false;
  try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.MAIL_FROM,to,subject,text})});return r.ok}catch{return false}
}
