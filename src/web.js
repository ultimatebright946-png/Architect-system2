import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import QR from 'qrcode';
import * as G from './game.js';
import * as P from './pathways.js';
import {pool,persistDatabase} from './storage.js';
import {CARD_DEFINITIONS} from './cards.js';
import {publicCatalog} from './powers.js';
import {state,relink} from './bot.js';

const app=express();G.db.rateLimits ||= {};G.db.otpCooldowns ||= {};
app.set('trust proxy',1);
app.use(express.json({limit:'5kb'}),express.static('public'));
G.db.sessions ||= {};
G.db.otps ||= {};
G.db.payments ||= {};
G.db.paymentAudit ||= [];
const hash=(value,salt)=>crypto.scryptSync(value,salt,32).toString('hex');
const safeEqual=(a,b)=>{
  if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;
  return crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
};
const cookie=req=>/sid=([a-f0-9]{48})/.exec(req.headers.cookie||'')?.[1];
const validName=n=>/^[a-z0-9_]{3,20}$/.test(n);
const validPhone=n=>/^\d{10,15}$/.test(n);
const makeOtpHash=code=>{const salt=crypto.randomBytes(16).toString('hex');return {salt,hash:hash(code,salt)};};
const verifyOtp=(record,code)=>!!record&&safeEqual(hash(code,record.salt),record.hash);
const sendOtp=async(phone,code,mode)=>{
  if(!state.sock)throw Error('WhatsApp bot is offline. Try again later.');
  await state.sock.sendMessage(phone+'@s.whatsapp.net',{text:`🔐 Architect System ${mode} OTP: *${code}*\nExpires in 5 minutes. Do not share this code with anyone.`});
};
const rateLimit=(key,max,windowMs)=>{
  const now=Date.now(),entry=G.db.rateLimits[key];
  if(Object.keys(G.db.rateLimits).length>1500)for(const [k,v] of Object.entries(G.db.rateLimits))if(v.until<=now)delete G.db.rateLimits[k];
  if(!entry||entry.until<=now){G.db.rateLimits[key]={count:1,until:now+windowMs};return true;}
  if(entry.count>=max)return false;
  entry.count++;return true;
};
const readSession=req=>{
  const sid=cookie(req),record=sid&&G.db.sessions[sid];
  if(!record)return null;
  if(record.expires<=Date.now()){delete G.db.sessions[sid];return null;}
  return record.name;
};
app.post('/api/request-otp',async(req,res)=>{
  try{
    const mode=String(req.body?.mode||''),name=String(req.body?.username||'').toLowerCase(),phone=String(req.body?.phone||'').replace(/\D/g,'');
    if(!['register','forgot'].includes(mode)||!validName(name)||!validPhone(phone))return res.status(400).json({error:'Enter a valid username and WhatsApp number with country code.'});
    if(!rateLimit('otp-ip:'+req.ip,5,60000)||!rateLimit('otp-phone:'+phone,3,3600000))return res.status(429).json({error:'Too many OTP requests. Wait before trying again.'});
    const key=mode+':'+name,now=Date.now(),cooldown=G.db.otpCooldowns[key]||0;
    if(cooldown>now)return res.status(429).json({error:`Please wait ${Math.ceil((cooldown-now)/1000)} seconds before requesting another OTP.`});
    const user=G.db.users[name];
    if(mode==='register'&&user)return res.status(409).json({error:'Username taken'});
    if(mode==='register'&&Object.entries(G.db.users).some(([otherName,account])=>otherName!==name&&account.phone===phone))return res.status(409).json({error:'This WhatsApp number is already linked to an account.'});
    // Forgot-password responses are deliberately identical whether the account exists or not.
    if(mode==='forgot'&&(!user||user.phone!==phone)){G.db.otpCooldowns[key]=now+60000;await persistDatabase(G.db);return res.json({message:'If the account details match, a verification code will be sent to the registered WhatsApp number.'});}
    const code=String(crypto.randomInt(100000,1000000));
    const record={...makeOtpHash(code),phone,expires:now+300000,attempts:0};
    G.db.otps[key]=record;
    try{await sendOtp(phone,code,mode==='register'?'sign-up':'password reset');}
    catch(e){delete G.db.otps[key];if(mode==='forgot'){G.db.otpCooldowns[key]=now+60000;await persistDatabase(G.db);console.error('Password-reset delivery unavailable.');return res.json({message:'If the account details match, a verification code will be sent to the registered WhatsApp number.'});}throw e;}
    G.db.otpCooldowns[key]=now+60000;await persistDatabase(G.db);
    return res.json({message:mode==='forgot'?'If the account details match, a verification code will be sent to the registered WhatsApp number.':'OTP sent to your WhatsApp.'});
  }catch(e){return res.status(503).json({error:e.message});}
});
const consumeOtp=(key,phone,code)=>{
  const record=G.db.otps[key];
  if(!record||record.expires<=Date.now()||record.attempts>=5||record.phone!==phone){if(record&&record.attempts<5)record.attempts++;return false;}
  if(!/^\d{6}$/.test(code)||!verifyOtp(record,code)){record.attempts++;return false;}
  delete G.db.otps[key];return true;
};
app.post('/api/forgot',async (req,res)=>{
  const name=String(req.body?.username||'').toLowerCase(),phone=String(req.body?.phone||'').replace(/\D/g,''),otp=String(req.body?.otp||''),pw=String(req.body?.password||''),u=G.db.users[name];
  if(!validName(name)||!validPhone(phone)||!u||u.phone!==phone||!consumeOtp('forgot:'+name,phone,otp))return res.status(401).json({error:'Invalid or expired OTP.'});
  if(pw.length<8||pw.length>100)return res.status(400).json({error:'Password must be at least 8 characters.'});
  const salt=crypto.randomBytes(16).toString('hex');u.salt=salt;u.hash=hash(pw,salt);
  // Revoke all existing sessions for this account after a password reset.
  for(const [sid,session] of Object.entries(G.db.sessions))if(session.name===name)delete G.db.sessions[sid];
  await persistDatabase(G.db);return res.json({message:'Password reset. You can now log in.'});
});
app.post('/api/:mode',async (req,res)=>{
  const {mode}=req.params;
  if(mode==='logout'){
    const sid=cookie(req);if(sid)delete G.db.sessions[sid];await persistDatabase(G.db);
    res.setHeader('Set-Cookie','sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
    return res.json({});
  }
  if(!rateLimit('auth-ip:'+req.ip,10,60000))return res.status(429).json({error:'Too many tries. Wait a minute.'});
  const name=String(req.body?.username||'').toLowerCase(),pw=String(req.body?.password||'');
  if(!validName(name)||pw.length<8||pw.length>100)return res.status(400).json({error:'Username: 3-20 letters/numbers. Password: 8+ characters.'});
  if(mode==='register'){
    const phone=String(req.body?.phone||'').replace(/\D/g,''),otp=String(req.body?.otp||'');
    if(!validPhone(phone)||!consumeOtp('register:'+name,phone,otp))return res.status(401).json({error:'Invalid or expired OTP. Request a new one.'});
    if(G.db.users[name])return res.status(409).json({error:'Username taken'});
    if(Object.entries(G.db.users).some(([otherName,account])=>otherName!==name&&account.phone===phone))return res.status(409).json({error:'This WhatsApp number is already linked to an account.'});
    const salt=crypto.randomBytes(16).toString('hex');
    G.db.users[name]={salt,hash:hash(pw,salt),code:crypto.randomBytes(4).toString('hex'),phone};
  }else if(mode==='forgot')return res.status(400).json({error:'Use the password reset form.'});
  else if(mode!=='login')return res.sendStatus(404);
  else {
    const user=G.db.users[name],candidate=user?hash(pw,user.salt):hash(pw,'invalid-user-salt');
    if(!user||!safeEqual(candidate,user.hash))return res.status(401).json({error:'Wrong username or password'});
  }
  const sid=crypto.randomBytes(24).toString('hex');
  G.db.sessions[sid]={name,expires:Date.now()+86400000};
  res.setHeader('Set-Cookie',`sid=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400${req.secure?'; Secure':''}`);
  await persistDatabase(G.db);return res.json({});
});
app.get('/health',(req,res)=>res.json({ok:true}));
app.get('/api/public/pathways',(req,res)=>res.json(Object.values(P.PATHWAYS)));
app.get('/api/public/powers',(req,res)=>res.json({systems:publicCatalog(),honouredMode:G.db.config?.honouredMode||null}));
app.get('/api/public/cards',(req,res)=>{const limit=Math.max(1,Math.min(115,Number(req.query.limit)||115));return res.json(CARD_DEFINITIONS.slice(0,limit));});
app.get('/api/public/overview',(req,res)=>{
  const cards=JSON.parse(requireCardManifest());
  return res.json({races:G.RACES.length,pathways:Object.keys(P.PATHWAYS).length,cards:cards.length,hunters:Object.keys(G.db.players).length,top:Object.values(G.db.players).sort((a,b)=>b.level-a.level).slice(0,5).map(x=>({name:x.name,level:x.level,rank:G.rank(x)}))});
});
app.get('/api/me',(req,res)=>{
  const name=readSession(req),u=name&&G.db.users[name];if(!u)return res.status(401).json({});
  const p=u.jid&&G.db.players[u.jid];
  return res.json({username:name,code:u.code,isOwner:!!(u.phone&&G.isOwner(u.phone+'@s.whatsapp.net')),hunter:p&&{name:p.name,Rank:G.rank(p),Race:p.race,Level:p.level,XP:`${p.xp} / ${G.need(p.level)}`,BTG:p.btg.toLocaleString(),Power:G.power(p),Guild:G.db.guilds[p.guild]?.name||'Not joined',Achievements:G.achievements(p).join(', ')||'None yet',Authority:G.PW.titleLabels(p).join(' + ')||'None',Pathway:p.pathway||'Unchosen',PathwayLevel:p.pathwayLevel||1,ReferralCode:p.refCode||'Not generated'},
    top:Object.values(G.db.players).sort((a,b)=>b.level-a.level).slice(0,10).map(x=>`${x.name}, level ${x.level}`),
    guilds:Object.values(G.db.guilds).sort((a,b)=>b.xp-a.xp).slice(0,10).map(g=>`${g.name}, ${g.xp} XP`)});
});

const requireCardManifest=()=>fs.readFileSync('public/cards/CARD_ART_MANIFEST.json','utf8');
const sessionUser=req=>{const name=readSession(req);return name&&G.db.users[name]?{name,user:G.db.users[name]}:null;};
const isOwnerSession=req=>{const s=sessionUser(req);return !!(s?.user?.phone&&G.isOwner(s.user.phone+'@s.whatsapp.net'));};
const cleanAmount=n=>Number.isSafeInteger(n)&&n>=100&&n<=100000000;
app.post('/api/payments', async (req,res)=>{
  const s=sessionUser(req);if(!s)return res.sendStatus(401);if(!s.user.jid||!G.db.players[s.user.jid])return res.status(409).json({error:'Link your WhatsApp hunter profile first with .link YOURCODE.'});
  const amount=Number(req.body?.amount),reference=String(req.body?.reference||'').trim().slice(0,80),pack=String(req.body?.package||'custom').slice(0,40);
  if(!cleanAmount(amount)||!reference||!/^[A-Za-z0-9._/-]{4,80}$/.test(reference))return res.status(400).json({error:'Enter a valid amount and payment reference.'});
  if(Object.values(G.db.payments).some(x=>x.reference.toLowerCase()===reference.toLowerCase()))return res.status(409).json({error:'That payment reference has already been submitted.'});
  const id=crypto.randomUUID(),createdAt=Date.now(),record={id,username:s.name,phone:s.user.phone,amount,reference,package:pack,status:'pending',createdAt,verifiedAt:null,verifiedBy:null};
  try{if(pool)await pool.query('INSERT INTO architect_payments(id,username,phone,amount,reference,package,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,to_timestamp($8/1000.0))',[id,s.name,s.user.phone,amount,reference,pack,'pending',createdAt]);}catch(e){if(e.code==='23505')return res.status(409).json({error:'That payment reference has already been submitted.'});return res.status(503).json({error:'Payment storage unavailable.'});}
  G.db.payments[id]=record;await persistDatabase(G.db);return res.status(201).json({id,status:'pending',message:'Payment submitted for owner verification. BTG is not credited until approval.'});
});
app.get('/api/payments/mine',(req,res)=>{const s=sessionUser(req);if(!s)return res.sendStatus(401);return res.json(Object.values(G.db.payments).filter(x=>x.username===s.name).sort((a,b)=>b.createdAt-a.createdAt));});
app.get('/api/owner/payments',(req,res)=>{if(!isOwnerSession(req))return res.sendStatus(403);return res.json({pending:Object.values(G.db.payments).filter(x=>x.status==='pending').sort((a,b)=>a.createdAt-b.createdAt),history:G.db.paymentAudit.slice(-100).reverse()});});
app.post('/api/owner/payments/:id/verify',async (req,res)=>{
  if(!isOwnerSession(req))return res.sendStatus(403);
  const payment=G.db.payments[req.params.id];if(!payment)return res.sendStatus(404);if(payment.status!=='pending')return res.status(409).json({error:'This payment has already been processed.'});
  const session=sessionUser(req);const owner=session?.user;
  const hunter=Object.values(G.db.players).find(p=>p.id&&p.id.split('@')[0]===payment.phone);
  // Verification is recorded even if the customer has not linked a hunter profile; no balance is invented.
  if(!hunter)return res.status(409).json({error:'Linked hunter profile is unavailable; payment remains pending.'});
  const verifiedAt=Date.now(),actor=owner?.phone||'authorised-owner',rate=Math.max(1,Number(process.env.BTG_NGN_RATE)||18),credit=Math.floor(payment.amount/rate);
  if(credit<1)return res.status(400).json({error:'Payment amount is below the minimum BTG conversion.'});
  if(pool){const client=await pool.connect();try{await client.query('BEGIN');const locked=await client.query('SELECT status FROM architect_payments WHERE id=$1 FOR UPDATE',[payment.id]);if(!locked.rows[0]||locked.rows[0].status!=='pending'){await client.query('ROLLBACK');return res.status(409).json({error:'This payment has already been processed.'});}await client.query("UPDATE architect_payments SET status='verified',verified_at=to_timestamp($2/1000.0),verified_by=$3,credited_btg=$4 WHERE id=$1",[payment.id,verifiedAt,actor,credit]);await client.query("INSERT INTO architect_payment_audit(payment_id,reference,action,actor,amount,credited_btg) VALUES($1,$2,'verified',$3,$4,$5)",[payment.id,payment.reference,actor,payment.amount,credit]);await client.query('COMMIT');}catch(e){await client.query('ROLLBACK');return res.status(503).json({error:'Could not commit payment verification.'});}finally{client.release();}}
  payment.status='verified';payment.verifiedAt=verifiedAt;payment.verifiedBy=actor;payment.creditedBTG=credit;hunter.paymentCredits ||= {};if(!hunter.paymentCredits[payment.id]){hunter.btg=(hunter.btg||0)+credit;hunter.paymentCredits[payment.id]=true;hunter.tx=[...(hunter.tx||[]),`+${credit} BTG payment ${payment.reference}`].slice(-50);}
  G.db.paymentAudit.push({paymentId:payment.id,reference:payment.reference,amount:payment.amount,owner:actor,action:'verified',at:verifiedAt,creditedBTG:credit});await persistDatabase(G.db);
  return res.json({status:'verified',creditedBTG:credit,message:`Payment verified and ${credit.toLocaleString()} BTG credited.`});
});
app.post('/api/owner/payments/:id/reject',async (req,res)=>{
  if(!isOwnerSession(req))return res.sendStatus(403);const payment=G.db.payments[req.params.id];if(!payment)return res.sendStatus(404);if(payment.status!=='pending')return res.status(409).json({error:'This payment has already been processed.'});
  const actor=sessionUser(req)?.user?.phone||'authorised-owner',at=Date.now();if(pool){const client=await pool.connect();try{await client.query('BEGIN');const r=await client.query("UPDATE architect_payments SET status='rejected',verified_at=to_timestamp($2/1000.0),verified_by=$3 WHERE id=$1 AND status='pending' RETURNING id",[payment.id,at,actor]);if(!r.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'This payment has already been processed.'});}await client.query("INSERT INTO architect_payment_audit(payment_id,reference,action,actor,amount) VALUES($1,$2,'rejected',$3,$4)",[payment.id,payment.reference,actor,payment.amount]);await client.query('COMMIT');}catch(e){await client.query('ROLLBACK');return res.status(503).json({error:'Could not commit payment rejection.'});}finally{client.release();}}payment.status='rejected';payment.verifiedAt=at;payment.verifiedBy=actor;G.db.paymentAudit.push({paymentId:payment.id,reference:payment.reference,amount:payment.amount,owner:actor,action:'rejected',at});await persistDatabase(G.db);return res.json({status:'rejected'});
});

const qrAuthorised = req => !!process.env.QR_KEY && req.query.key === process.env.QR_KEY;
app.get('/qr/status',(req,res)=>{
  if(!qrAuthorised(req)) return res.sendStatus(403);
  res.set('Cache-Control','no-store').json({
    status:state.status|| (state.sock?'connecting':'starting'),
    stage:state.stage||'unknown',
    socketCreated:!!state.sock,
    pairingNumberConfigured:!!(process.env.PAIRING_NUMBER||'').replace(/\\D/g,''),
    lastEventAt:state.lastEventAt||null,
    code:state.code||null,
    qrId:state.qr?crypto.createHash('sha1').update(state.qr).digest('hex').slice(0,12):null,
    qrReady:!!state.qr,
    error:state.error||null
  });
});
app.post('/qr/relink',async(req,res)=>{
  if(!qrAuthorised(req))return res.sendStatus(403);
  try{await relink();res.json({});}catch(e){res.status(500).json({error:e.message});}
});
app.get('/qr/image',async(req,res)=>{
  if(!qrAuthorised(req))return res.sendStatus(403);
  if(!state.qr)return res.sendStatus(404);
  res.set('Cache-Control','no-store').type('png').send(await QR.toBuffer(state.qr,{width:640,margin:2}));
});
app.get('/qr',(req,res)=>{
  if(!qrAuthorised(req))return res.status(403).send('Add ?key=YOUR_QR_KEY to the address.');
  res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'});
  res.sendFile('qr.html',{root:'public'});
});
export const serve=()=>app.listen(process.env.PORT||3000,()=>console.log('Website ready'));
