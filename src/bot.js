import fs from 'fs';
import makeWASocket,{useMultiFileAuthState,DisconnectReason,downloadMediaMessage,jidNormalizedUser,BufferJSON,initAuthCreds,proto,makeCacheableSignalKeyStore} from '@whiskeysockets/baileys';
import pino from 'pino';import sharp from 'sharp';
import {pool,usePostgresAuthState} from './storage.js';
import {CARD_DEFINITIONS,CARD_BY_ID,grantCard,upgradeCard} from './cards.js';
import * as G from './game.js';
import * as P from './pathways.js';
import {ALIAS} from './extra3.js';
import {aiReply} from './ai.js';
import {extra,checkAfk,chips} from './extra.js';
import {more} from './more.js';
import {extra4} from './extra4.js';
import * as PVP from './pvp.js';
import {menuMessages,header} from './menu.js';
import * as PC from './powercmds.js';
import * as A from './authority.js';
import * as S from './style.js';
import * as UI from './play.js';
import {skillOf} from './moves.js';
import {gameReply} from './extra.js';
import {waVersion,wipeSession} from './wa.js';
import {pairingNumber,resetUnlinked,pairingHandler} from './pairing.js';
export const state={qr:null,code:null,sock:null,status:'starting',error:null,stage:'boot',lastEventAt:null};
const fights={},invites={},chats={};
const metaCache=new Map();
const withTimeout=(promise,ms,fallback=null)=>Promise.race([promise,new Promise(r=>setTimeout(()=>r(fallback),ms))]);
// Group members can appear as <digits>@lid or <digits>@s.whatsapp.net; match on every identity a participant carries.
const memberIds=x=>[x.id,x.jid,x.phoneNumber,x.lid].filter(Boolean).map(j=>G.canon(jidNormalizedUser(j)));
const isGroupAdmin=(meta,id)=>!!meta.participants.find(x=>x.admin&&memberIds(x).includes(id));
const cards=JSON.parse(fs.readFileSync('public/cards/CARD_ART_MANIFEST.json'));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const mons='Bulbasaur,Charmander,Squirtle,Pikachu,Gengar,Snorlax,Dragonite,Mewtwo,Eevee,Lucario,Gyarados,Greninja'.split(',');

const sticker=buf=>sharp(buf).resize(512,512,{fit:'contain',background:'#0000'}).webp().toBuffer();

let timer=null,generation=0;
const retry=ms=>{clearTimeout(timer);timer=setTimeout(()=>start().catch(e=>{
  state.status='startup_error';state.error=e?.message||String(e);console.error('[whatsapp] Restart failed:',state.error);retry(15000);}),ms);};
// Website "new QR" button and .relink: forget the session and start clean.
export async function relink(){
  generation++;clearTimeout(timer);
  try{state.sock?.ev.removeAllListeners('creds.update');state.sock?.end(undefined);}catch{}
  await wipeSession();retry(1500);
}
export async function start(){
  const mine=++generation;
  try{state.sock?.ev.removeAllListeners('connection.update');state.sock?.end(undefined);}catch{}
  state.qr=null;state.code=null;state.status='starting';state.stage='loading_auth';state.error=null;
  console.log('[whatsapp] Loading authentication state via',pool?'PostgreSQL':'local files');
  const {state:auth,saveCreds}=pool?await usePostgresAuthState({BufferJSON,initAuthCreds,proto}):await useMultiFileAuthState('auth');
  console.log('[whatsapp] Authentication state loaded; creating Baileys socket.');
  const logger=pino({level:'silent'});
  const socketAuth=pool?{creds:auth.creds,keys:makeCacheableSignalKeyStore(auth.keys,logger)}:auth;
  resetUnlinked(auth.creds);
  state.stage='creating_socket';
  const version=await waVersion();
  console.log('[whatsapp] Web version:',version?.join('.')||'bundled');
  const sock=makeWASocket({auth:socketAuth,logger,...(version?{version}:{}),...(pairingNumber()?{browser:['Ubuntu','Chrome','22.04.4']}:{})});
  state.sock=sock;
  state.stage='waiting_connection';
  console.log('[whatsapp] Socket created. Pairing mode:',pairingNumber()?'phone-number':'QR');
  sock.ev.on('connection.update',pairingHandler(sock,auth.creds,state));
  sock.ev.on('creds.update',()=>saveCreds().catch(e=>{
    state.error='Could not save WhatsApp credentials: '+e.message;
    console.error('[whatsapp] Credential save failed:',e.message);
  }));
  sock.ev.on('connection.update',({connection,qr,lastDisconnect})=>{
    if(mine!==generation)return;
    state.lastEventAt=Date.now();
    if(connection)console.log('[whatsapp] Connection update:',connection);
    if(qr){state.qr=qr;state.status='qr_ready';state.error=null;console.log('[whatsapp] QR code received.');}
    if(connection==='connecting'&&!qr){state.status='connecting';state.stage='handshake';}
    if(connection==='open'){state.qr=null;state.code=null;state.status='connected';state.stage='connected';state.error=null;console.log('[whatsapp] Bot online.');}
    if(connection==='close'){
      state.qr=null;state.code=null;state.status='disconnected';state.stage='reconnecting';
      const statusCode=lastDisconnect?.error?.output?.statusCode;
      const disconnectMessage=lastDisconnect?.error?.message||lastDisconnect?.error?.output?.payload?.message||'No disconnect message supplied';
      console.error('[whatsapp] Connection closed. Status code:',statusCode||'unknown','Details:',disconnectMessage);
      if(statusCode===DisconnectReason.loggedOut&&!(pairingNumber()&&!auth.creds.account)){
        console.warn('[whatsapp] Session logged out. Clearing it so a new QR can appear.');
        relink().catch(e=>{state.error=e.message;console.error('[whatsapp] Could not clear session:',e.message);});
        return;
      }
      // 515 = restart after a successful scan; 440 = another copy of the bot is using this session.
      const delay=statusCode===515?1000:statusCode===440?60000:statusCode===405?20000:5000;
      if(statusCode===440)state.error='Another copy of the bot is using this WhatsApp session. Stop the other one.';
      console.warn(`[whatsapp] Reconnecting in ${delay/1000} seconds.`);
      retry(delay);
    }
  });
  sock.ev.on('group-participants.update',async({id,participants,action})=>{
    if(action!=='add')return;
    const hello=G.db.welcome?.[id];if(hello)await sock.sendMessage(id,{text:hello});
  });
  sock.ev.on('messages.upsert',async({messages,type})=>{
    if(type!=='notify')return;
    for(const m of messages)await handle(sock,m).catch(async e=>{console.error(e.message);await sock.sendMessage(m.key.remoteJid,{text:'⚠️ '+e.message},{quoted:m}).catch(()=>{});});
  });
}
export async function handle(sock,m){
  if(!m.message||m.key.fromMe)return;
  const chat=m.key.remoteJid,group=chat.endsWith('@g.us'),rawId=jidNormalizedUser(m.key.participant||chat);
  PVP.hooks.notify=(c,t,mentions)=>sock.sendMessage(c,{text:t,mentions}).catch(()=>{});
  // Newer WhatsApp sends many senders as @lid. Map them back to the phone number so accounts and the creator check work.
  const alt=m.key.participantAlt||m.key.remoteJidAlt;
  if(rawId.endsWith('@lid')&&alt)G.rememberLid(rawId,jidNormalizedUser(alt));
  const resolveJid=async j=>{const x=G.canon(jidNormalizedUser(j));if(!x.endsWith('@lid'))return x;
    const pn=await withTimeout(Promise.resolve(sock.signalRepository?.lidMapping?.getPNForLID?.(x)).catch(()=>null),800);
    if(pn){G.rememberLid(x,jidNormalizedUser(pn));return G.canon(x);}return x;};
  const id=await resolveJid(rawId);
  if(chat==='status@broadcast')return;
  if(G.db.muted[chat]?.includes(id))return sock.sendMessage(chat,{delete:m.key});
  const msg=m.message.ephemeralMessage?.message||m.message,ctx=msg.extendedTextMessage?.contextInfo;
  if(G.isOwner(id)&&S.learnChannel(msg,G.db.config))await sock.sendMessage(chat,{text:'✅ Channel linked. .menu now shows View channel.'},{quoted:m});
  let text=(msg.conversation||msg.extendedTextMessage?.text||msg.imageMessage?.caption||'').trim();if(!text)return;
  let cmd='',arg='',drawn=false,picked=null;
  const plain=(t,mentions=[])=>sock.sendMessage(chat,{text:t,mentions},{quoted:m});
  const say=(t,mentions=[])=>{
    if(!cmd)return plain(t,mentions);
    const body=t+UI.next(chat,id,cmd)+'\n\n'+UI.FOOTER,image=!drawn&&body.length<=1024&&UI.art(cmd);
    drawn=true;
    return image?sock.sendMessage(chat,{image,caption:body,mentions},{quoted:m}):plain(body,mentions);
  };
  const groupMeta=async c=>{const hit=metaCache.get(c);if(hit&&Date.now()-hit.at<60000)return hit.meta;
    const meta=await sock.groupMetadata(c);metaCache.set(c,{meta,at:Date.now()});if(metaCache.size>200)metaCache.delete(metaCache.keys().next().value);return meta;};
  const pfp=jid=>withTimeout(sock.profilePictureUrl(jid,'image').catch(()=>null),2500);
  const at=i=>'@'+i.split('@')[0];
  const b=fights[chat];
  if(b&&Date.now()-b.at>180000)delete fights[chat];
  const turnMsg=b=>{const c=G.current(b);return UI.battle(b,c,G.SKILLS(c.p),at);};
  const move=async n=>{const f=fights[chat];if(!f||G.current(f).p.id!==id)throw Error('Not your turn');
    let r=G.act(f,n);const log=[r.text];
    while(r.winner===undefined&&G.current(f).p.id.startsWith('npc')){r=G.act(f,1);log.push(r.text);}
    if(r.winner!==undefined){delete fights[chat];const win=f.list.filter(x=>x.t===r.winner&&!x.p.id.startsWith('npc'));
      const losers=f.list.filter(x=>x.t!==r.winner),foeLevel=Math.max(1,...losers.map(x=>x.p.level||1)),pvp=losers.some(x=>!x.p.id.startsWith('npc'));
      for(const x of win){x.p.wins=(Number(x.p.wins)||0)+1;G.creditBTG(x.p,200,'battle victory');G.addXp(x.p,60+x.p.level*5);if(x.p.pathway)P.addPathXP(x.p,50);G.PW.onVictory(x.p,{foeLevel,pvp});}
      for(const x of losers){if(!x.p.id.startsWith('npc'))x.p.losses=(Number(x.p.losses)||0)+1;}
      cmd='fight';drawn=false;
      const me=f.list.find(x=>x.p.id===id),rival=f.list.find(x=>x.t!==me?.t);
      const again=rival&&!rival.p.id.startsWith('npc')?['🔁 Rematch','.pvp',[rival.p.id]]:['🔁 Fight again','.fight'];
      return say(log.join('\n')+'\n\n'+UI.box('ʙᴀᴛᴛʟᴇ ᴏᴠᴇʀ',[`🏆 ${win.length?win.map(x=>x.p.name).join(' & ')+' won! +200 BTG':'The monster won 💀'}`])+UI.offer(chat,id,[again,['📊 My stats','.stats']]));}
    return say(log.join('\n')+'\n\n'+turnMsg(f),f.list.map(x=>x.p.id));};
  checkAfk(id,ctx?.mentionedJid,plain);
  if(group&&/^\d{1,2}$/.test(text)&&PVP.inGame(chat,id)){const r=PVP.quick(G.player(id,m.pushName),chat,text);if(r)return plain(r.text,r.mentions);}
  if(b&&fights[chat]&&G.current(b).p.id===id&&/^\d{1,2}$/.test(text)){const c=G.current(b),o=text==='0'?{use:0}:UI.moves(c,G.SKILLS(c.p)).find(x=>x.n===+text);
    if(o){cmd='skill';return move(o.use);}}
  if(!text.startsWith('.')){picked=UI.choose(chat,id,text);const answer=picked?.text||gameReply(id,chat,text);if(answer)text=answer;}
  if(group&&G.db.antilink?.[chat]&&/https?:\/\/|chat\.whatsapp\.com/i.test(text)){const meta=await groupMeta(chat);
    if(!G.isOwner(id)&&!isGroupAdmin(meta,id))return sock.sendMessage(chat,{delete:m.key});}
  if(!text.startsWith('.')){
    if(process.env.AI_AUTO_REPLY==='false')return;
    const me=jidNormalizedUser(sock.user.id),lid=sock.user.lid&&jidNormalizedUser(sock.user.lid);
    if(group&&(process.env.AI_GROUP_MENTIONS==='false'||![me,lid].some(x=>x&&(ctx?.participant===x||ctx?.mentionedJid?.includes(x)))))return;
    sock.sendPresenceUpdate('composing',chat).catch(()=>{});
    await plain(await aiReply(chat,m.pushName||'Hunter',text,{owner:G.isOwner(id)}));
    if(Math.random()<.1)sticker(fs.readFileSync('public/cards/'+pick(cards).file)).then(s=>sock.sendMessage(chat,{sticker:s})).catch(()=>{});return;
  }
  const [raw,...args]=text.slice(1).split(/\s+/),typed=raw.toLowerCase();cmd=({...ALIAS,hunter:'stats',profile:'profile',level:'stats',rank:'stats',pay:'give',claim:'daily',joinguild:'join',leaveguild:'leave',guildinfo:'guild',guildtop:'glb',hunterboard:'lb',answer:'a',ask:'ai',chat:'ai',duel:'pvp',runememory:'memory',dungeonquiz:'quiz',gateescape:'gate',bossquiz:'boss',code:'link',trivia:'quiz',ffa:'pvp',retreat:'forfeit',bal:'balance',bank:'balance',sethonored:'sethonoured',sethonoredone:'sethonoured',sethonouredone:'sethonoured',removehonored:'removehonoured',removehonoredone:'removehonoured',removehonouredone:'removehonoured'})[typed]||(typed==='kick'&&fights[chat]?'punt':typed);arg=args.join(' ');
  const p=G.player(id,m.pushName),owner=G.isOwner(id);P.ensurePath(p);
  if(!group&&!p.dmWelcome){
    p.dmWelcome=true;G.creditBTG(p,500,'first-DM welcome reward');
    await sock.sendMessage(chat,{text:`🌟 You just joined the Architect System — welcome, ${p.name}!\n🎁 Your first-DM reward: +500 BTG.\nUse .menu to explore commands.\nYour referral code: ${p.refCode||(p.refCode= Math.random().toString(36).slice(2,10).toUpperCase())}`});
  }
  if(p.status&&!owner&&!['menu','help'].includes(cmd))return say(`You are ${p.status.toUpperCase()}.`);
  const mentioned=await Promise.all((picked?.mentions||(ctx?.mentionedJid?.length?ctx.mentionedJid:ctx?.participant?[ctx.participant]:[])).map(resolveJid));
  const target=mentioned[0];
  const other=()=>{if(!target)throw Error('Mention or reply to someone');return G.player(G.canon(jidNormalizedUser(target)));};
  const boss=()=>{if(!owner)throw Error('Creator only');};
  const admin=async()=>{if(!group)throw Error('Groups only');const meta=await groupMeta(chat);
    if(!owner&&!G.db.players[id]?.mod&&!isGroupAdmin(meta,id))throw Error('Admins only');};
  const ctxFor=()=>({id,ctx,dl:x=>downloadMediaMessage(x,'buffer',{}),cmd,args,arg,p,chat,say,sock,m,target:target&&G.canon(jidNormalizedUser(target)),admin,owner,move,fight:npcFight,fighting:!!fights[chat],chips});
  const npcFight=lvl=>{if(fights[chat]||invites[chat])throw Error('A battle is already pending here');
    fights[chat]=G.newBattle([p],[{id:'npc',name:'Gate Beast',level:Math.max(1,p.level+lvl),mana:100,fam:'Demon'}]);return say(turnMsg(fights[chat]),[id]);};
  if(group&&PVP.inGame(chat,id)&&(cmd==='p'||cmd==='p4'||(['punch','slash','counter','charge','finish','ultimate','block','guard','dodge','parry','jump','skill'].includes(cmd))||(cmd==='kick'&&(!args[0]||/^\d$/.test(args[0]))))){
    const r=cmd==='p'||cmd==='p4'?(args[0]?PVP.act(p,chat,args[0],args.slice(1)):{ok:false,text:'Use: .p <action> <target#>\nActions: '+PVP.ACTIONS.join(', ')+'\nExample: .p slash 3 · .p skill 2 1 · .p block'}):PVP.act(p,chat,cmd,args);
    return plain(r.text,r.mentions);}
  if(cmd==='messengerduel'){const t=target?other():null;PC.duelCheck(p,t);cmd='pvp';}
  if(PC.OWNS.has(cmd)){const done=await PC.power(ctxFor());if(done!==PC.power.pass)return done;}
  if(['sm','gay','les','trans'].includes(cmd)){
    const q=target?other():p;
    const labels={
      sm:['💞 SOULMATE SYNC','Two souls, one anime storyline.'],
      gay:['🏳️‍🌈 PRIDE VIBES','Celebrate being yourself — no labels needed to belong.'],
      les:['🏳️‍🌈 LESBIAN PRIDE','Love is love. Keep shining as yourself.'],
      trans:['🏳️‍⚧️ TRANS PRIDE','Respect, joy, and room to be yourself.']
    };
    const [title,tagline]=labels[cmd];
    const animeFiles=fs.readdirSync('public/anime').filter(x=>/\\.(jpg|jpeg|png|webp)$/i.test(x));
    const anime=animeFiles.length?fs.readFileSync('public/anime/'+pick(animeFiles)):null;
    const pfpUrl=await pfp(q.id);
    const caption=`${title}\\n\\n${q.name} — ${tagline}\\n${cmd==='sm'?'💗 Your anime soulmate moment is loading...':'✨ Anime-style pride moment!'}\\n\\nPowered by Architect System`;
    if(pfpUrl){
      const response=await fetch(pfpUrl).catch(()=>null);
      const pfp=response?.ok?Buffer.from(await response.arrayBuffer()):null;
      if(pfp)await sock.sendMessage(chat,{image:pfp,caption,mentions:[q.id]},{quoted:m});
      else await say(caption,[q.id]);
    }else await say(caption,[q.id]);
    if(anime)await sock.sendMessage(chat,{image:anime,caption:`🎴 ${q.name}'s anime moment`},{quoted:m});
    return;
  }
  switch(cmd){
    case 'menu':case 'help':{const isAdm=await admin().then(()=>true,()=>false),msgs=menuMessages(p,{arg,owner,admin:isAdm});
      const channel=await S.channelContext(sock,G.db.config),extraInfo=channel?{contextInfo:channel}:{};
      const quick=arg?'':UI.offer(chat,id,[['👤 Profile','.menu profile'],['⚔️ Battle','.menu combat'],['🎮 Games','.menu games'],['💰 Economy','.menu economy'],['🏰 Guild','.menu guild'],['🎉 Fun','.menu fun']]);
      const full=[...(arg?[]:[header(p,process.uptime())]),...msgs].join('\n\n')+quick;
      if(!arg&&fs.existsSync('public/menu.jpg')){
        try{await sock.sendMessage(chat,{image:fs.readFileSync('public/menu.jpg'),caption:full,...extraInfo},{quoted:m});return;}
        catch(e){console.error('[menu] image failed:',e.message);}}
      await sock.sendMessage(chat,{text:full,...extraInfo},{quoted:m});return;}
    case 'balance':return S.sendBalance(sock,m,p);
    case 'profile':{const q=target?other():p;
      const registered=q.createdAt||q.registeredAt||q.registered;
      const registeredText=registered?(Number.isFinite(Number(registered))?new Date(Number(registered)).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}):String(registered)):'Unknown';
      const role=q.role||q.title||'User';
      const titles=[q.title,q.role].filter(Boolean).join(', ')||'None';
      const guild=q.guild?(G.db.guilds[q.guild]?.name||q.guild):'N/A';
      const badges=q.gymBadges||q.gym_badges||q.badges||[];
      const badgeText=Array.isArray(badges)?(badges.join(', ')||'None'):String(badges||'None');
      const banned=Boolean(q.status==='banned'||q.banned);
      const caption=`╭━━━★彡 ℙℝ𝕆𝔽𝕀𝕃𝔼 彡★━━━╮\nꕥ 𝗡𝗮𝗺𝗲: ${q.name||'Unknown'}\nꕥ 𝗔𝗴𝗲: ${q.age??'N/A'}\nꕥ 𝗕𝗶𝗼: ${q.bio||'No bio set'}\nꕥ 𝗥𝗲𝗴𝗶𝘀𝘁𝗲𝗿𝗲𝗱: ${registeredText}\nꕥ 𝗥𝗼𝗹𝗲: ${role}\nꕥ 𝗧𝗶𝘁𝗹𝗲𝘀: ${titles}\nꕥ 𝗚𝘂𝗶𝗹𝗱: ${guild}\nꕥ 𝗚𝘆𝗺 𝗕𝗮𝗱𝗴𝗲𝘀: ${badgeText}\nꕥ 𝗕𝗮𝗻𝗻𝗲𝗱: ${banned?'Yes':'No'}`;
      const url=await pfp(q.id);
      return url?sock.sendMessage(chat,{image:{url},caption,mentions:[q.id]},{quoted:m}):sock.sendMessage(chat,{text:caption,mentions:[q.id]},{quoted:m});}
    case 'stats':{const q=target?other():p;
      const num=v=>Number.isFinite(Number(v))?Number(v):0,cards=Array.isArray(q.cards)?q.cards:[],items=Array.isArray(q.items)?q.items:[],arms=Array.isArray(q.arms)?q.arms:[];
      const guild=q.guild?G.db.guilds?.[q.guild]:null,achievements=(()=>{try{return G.achievements(q)||[];}catch{return [];}})();
      const xp=num(q.xp),level=Math.max(1,num(q.level)||1),mana=num(q.mana),maxMana=num(q.maxMana)||mana,wins=num(q.wins),losses=num(q.losses);
      const safe=(fn,d)=>{try{return fn();}catch{return d;}};
      const rate=wins+losses>0?(wins/(wins+losses)*100).toFixed(1)+'%':'0.0%',pvpPlayed=num(q.pvpPlayed);
      const t=`╭━━━★彡 📊 PLAYER STATS 彡★━━━╮\n👤 *${q.name||'Unknown Hunter'}*${G.isOwner(q.id)?' 👑':''}\n🏅 Rank: ${safe(()=>G.rank(q),'E rank')}\n🧬 Race: ${q.race||'Unassigned'} | Class: ${q.class||'Unassigned'}\n✨ Level: ${level}\n${safe(()=>G.bar({...q,level,xp}),'')} ${xp.toLocaleString()} / ${safe(()=>G.need(level),0).toLocaleString()} XP\n⚡ Power: ${safe(()=>G.power(q),0).toLocaleString()}\n🔷 Mana: ${mana.toLocaleString()} / ${maxMana.toLocaleString()}\n💰 BTG: ${num(q.btg).toLocaleString()}\n\n⚔️ *BATTLE & PROGRESSION*\n🏆 Wins: ${wins}\n📉 Losses: ${losses}\n🎯 Win rate: ${rate}\n🥊 PvP fights: ${pvpPlayed} (${num(q.pvpWins)} won)\n⚒️ Work completed: ${num(q.works)}\n🃏 Cards collected: ${cards.length}\n🪖 Army: ${num(q.army).toLocaleString()}\n🧠 Special skill: ${safe(()=>G.personalSkill(q),'None')}\n🧭 Pathway: ${q.pathway||'None'}${q.pathway?` (Lv ${num(q.pathwayLevel)||1}, ${num(q.pathwayXP)} XP)`:''}\n🏰 Guild: ${guild?.name||'Not in a guild'}\n\n🎒 *COLLECTION*\nItems: ${items.length} | Weapons: ${arms.length}\n🏅 Achievements (${achievements.length}): ${achievements.join(', ')||'None yet'}\n╰━━━━━━━━━━━━━━━━━━━━╯`;
      const url=await pfp(q.id);
      if(url){const sent=await sock.sendMessage(chat,{image:{url},caption:t,mentions:[q.id]},{quoted:m}).catch(()=>null);if(sent)return sent;}
      return sock.sendMessage(chat,{text:t,mentions:[q.id]},{quoted:m});}
    case 'skillcheck':{const tree=G.generateSkillTree(p);return say(`🧬 *${p.name}'s individual skill profile*\nRace: ${p.race||'Unassigned'}\nClass: ${p.class||'Unassigned'}\nAffinity: ${p.affinity||'Unassigned'}\nPathway: ${p.pathway||'Unassigned'}\nTitle: ${p.role||'None'}\n\n${tree.map((s,i)=>`${i+1}. ${s.name} [${s.source}] — Lv ${s.unlock}, ${s.mana} mana, ${s.cooldown}s cooldown, x${s.multiplier}`).join('\n')}`);}
    case 'transactions':return say('🧾 *RECENT TRANSACTIONS*\n'+(p.tx||[]).slice(-20).reverse().map((x,i)=>`${i+1}. ${x}`).join('\n')||'No transactions yet.');
    case 'inventory':return say(`🎒 *INVENTORY*\nCards: ${(p.cards||[]).length}\nItems: ${(p.items||[]).join(', ')||'None'}\nWeapons: ${(p.arms||[]).join(', ')||'None'}\nMinerals: ${p.ore||0}\nPathway items: ${(p.pathwayItems||[]).join(', ')||'None'}`);
    case 'collection':return say(`🃏 *CARD COLLECTION*\nOwned: ${(p.cards||[]).length}/115\nDuplicate shards: ${p.cardShards||0}\n\n${(p.cards||[]).map(id=>{const c=CARD_BY_ID[id];return c?`${c.name} [${c.rarity}] Lv ${p.cardLevels?.[id]||1} — ${id}`:id;}).join('\n')||'No cards collected yet. Use .card.'}`);
    case 'cardinfo':{const key=args.join(' ').toLowerCase(),c=CARD_BY_ID[key]||CARD_DEFINITIONS.find(x=>x.name.toLowerCase()===key);if(!c)throw Error('Use .cardinfo CARD_ID or exact card name.');return say(`🃏 *${c.name}* (${c.card_id})\nRarity: ${c.rarity}\n${c.description}\nAbility: ${c.ability.name}\n${c.ability.description}\nAcquisition: ${c.acquisition}\nUpgrade: ${c.upgrade}\nCollection: ${(p.cards||[]).includes(c.card_id)?`Owned · Level ${p.cardLevels?.[c.card_id]||1}`:'Not owned'}`);}
    case 'upgradecard':{const level=upgradeCard(p,args[0]);G.recordTransaction(p,`Upgraded card ${args[0]} to level ${level}`);return say(`⬆️ ${args[0]} upgraded to level ${level}.`);}
    case 'equipment':return say(`⚔️ *EQUIPMENT*\nWeapon: ${p.weapon||'None'}\nAttack bonus: ${p.atk||0}\nArmour/other: ${JSON.stringify(p.equipment||{})}`);
    case 'titles':return say(`🏅 Active title: ${p.title||p.role||'None'}\nAvailable titles are granted by the Creator.`);
    case 'rank':return say(`${p.name}: ${G.rank(p)} — Level ${p.level}`);
    case 'pathways':return say('🧭 *THE 70 PATHWAYS*\n'+Object.values(P.PATHWAYS).map(x=>`• ${x.name} — ${x.description}`).join('\n')+'\n\nUse .pathway NAME to inspect requirements and .choosepath NAME to select one.');
    case 'pathway':{const key=args.join(' ').toLowerCase(),d=P.PATHWAYS[key];if(!d)throw Error('Use .pathway NAME. See .pathways');const checks=P.checkRequirements(p,key);return say(`🧭 *${d.sigil} · ${d.name} PATHWAY*\n${d.description}\n\n*Requirements*\n${checks.map(x=>`${x.met?'✅':'🔒'} ${JSON.stringify(x.requirements)}`).join('\n')}\n\n*Skills*\n${d.skills.map(x=>`Lv ${x.unlock}: ${x.name} — ${x.description}`).join('\n')}\n\nPassive: ${d.passive}\nReward: ${d.reward}`);}
    case 'choosepath':{const d=P.choosePath(p,args.join(' '));return say(`🧭 *Pathway chosen: ${d.name}*\nPathway level: ${p.pathwayLevel}\n${d.description}\nUse .pathskills to view your abilities.`);}
    case 'pathstatus':{const d=P.PATHWAYS[p.pathway];return say(d?`🧭 ${d.name}\nPathway level: ${p.pathwayLevel}/500 (${P.pathwayRank(p.pathwayLevel)})\nPathway XP: ${p.pathwayXP}/${P.pathLevelNeed(p.pathwayLevel)}\n${d.passive}`:'You have not chosen a pathway. Use .pathways.');}
    case 'pathskills':{const skills=P.pathwaySkills(p);const offset=7+(G.titleSkill(p)?1:0);return say(skills.length?skills.map((s,i)=>`${s.unlocked||p.allSkills?'✅':'🔒'} .skill ${offset+i+1} — Lv ${s.unlock}: ${s.name} (${s.mana} mana, ${s.cooldown}s cooldown)\n${s.description}`).join('\n\n'):'Choose a pathway first with .choosepath NAME.');}
    case 'pathlevel':return say(p.pathway?`🧭 ${P.PATHWAYS[p.pathway].name}: Lv ${p.pathwayLevel}, ${p.pathwayXP}/${P.pathLevelNeed(p.pathwayLevel)} pathway XP`:'Choose a pathway first.');
    case 'pathleaderboard':return say('🏆 *PATHWAY LEADERBOARD*\n'+(P.pathwayLeaderboard(Object.values(G.db.players)).map((x,i)=>`${i+1}. ${x.name} — ${P.PATHWAYS[x.pathway].name} Lv ${x.pathwayLevel}`).join('\n')||'No pathway hunters yet.'));
    case 'pathreset':{boss();const t=other();P.resetPath(t);return say(`Owner reset ${t.name}'s pathway.`);}
    case 'skills':return say(G.SKILLS(p).map((s,i)=>`${p.allSkills||(s[4]==='pathway'?(p.pathwayLevel||1)>=s[1]:p.level>=s[1])?'✅':'🔒 Lv'+s[1]} ${i+1}. ${s[0]} (${s[3]} mana)${s[4]==='pathway'?' [PATHWAY]':''}`).join('\n'));
    case 'skill':return move(arg.toLowerCase()==='kamehameha'&&(p.fam==='Saiyan'||owner)?7:+arg);
    case 'referrals':{const ids=Object.entries(G.db.referrals||{}).filter(([,refId])=>refId===id).map(([hunterId])=>hunterId);return say(`🤝 Successful referrals: ${ids.length}\n${ids.map(x=>'• '+(G.db.players[x]?.name||x)).join('\n')||'No referrals yet.'}`);}
    case 'referralleaderboard':{const counts={};for(const refId of Object.values(G.db.referrals||{}))counts[refId]=(counts[refId]||0)+1;return say('🏆 *REFERRAL LEADERBOARD*\n'+Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([refId,n],i)=>`${i+1}. ${G.db.players[refId]?.name||refId}: ${n}`).join('\n')||'No referrals yet.');}
    case 'referral':case 'refer':{
      const code=(args[0]||'').trim().toUpperCase();
      if(!code)return say(`🎟️ Your referral code: ${p.refCode||(p.refCode= Math.random().toString(36).slice(2,10).toUpperCase())}\nShare it with a new hunter. They can use .refer YOURCODE`);
      if(code===p.refCode)throw Error('You cannot refer yourself');
      if(p.referredBy)throw Error('You have already used a referral code');
      const ref=Object.values(G.db.players).find(x=>x.refCode===code),refId=ref?.id;
      if(!ref||!ref.dmWelcome||!refId)throw Error('That referral code is not active yet');
      if(G.db.referrals?.[id])throw Error('Referral already claimed');
      G.db.referrals||={};G.db.referrals[id]=refId;p.referredBy=refId;G.creditBTG(p,500,'referral reward');G.creditBTG(ref,500,'successful referral reward');
      return say(`🤝 Referral successful! You and @${code} each received 500 BTG.`,[refId]);
    }
    case 'work':{const result=G.work(p);if(p.pathway){const up=P.addPathXP(p,25);return say(result+`\n🧭 +25 Pathway XP${up?`\n✨ Pathway level ${p.pathwayLevel}!`:''}`);}return say(result);}
    case 'daily':G.cooldown(p,'daily',86400);G.creditBTG(p,1000,'daily reward');p.mana=p.maxMana;return say('🎁 +1,000 BTG, mana refilled');
    case 'weekly':G.cooldown(p,'weekly',604800);G.creditBTG(p,5000,'weekly reward');p.mana=p.maxMana;return say('🎁 +5,000 BTG weekly reward, mana refilled');
    case 'fight':{
      if(PVP.busyChat(chat)||fights[chat]||invites[chat])throw Error('A battle is already pending here');
      const npc={id:'npc',name:'Gate Beast',level:p.level,mana:100,fam:'Demon'};fights[chat]=G.newBattle([p],[npc]);
      return say(turnMsg(fights[chat]),[id]);}
    case 'pvp':case 'pvp4':{
      if(!group)throw Error('PvP is played in a group. Add me to a group and type .pvp — anyone there can join.');
      const sub=(args[0]||'').toLowerCase(),out=r=>say(r.text,r.mentions);
      if(sub==='help')return out(PVP.help());
      if(sub==='start')return out(PVP.start(p,chat));
      if(sub==='leave')return out(PVP.leave(p,chat));
      if(sub==='status')return out(PVP.status(chat));
      if(sub==='forfeit'||sub==='quit')return out(PVP.forfeit(p,chat));
      if(sub==='cancel'){const isAdmin=await admin().then(()=>true,()=>false);return out(PVP.cancel(p,chat,isAdmin));}
      if(fights[chat])throw Error('A Gate Beast battle is running here. Finish it first (.forfeit).');
      const targets=[...new Set(mentioned)].filter(x=>x&&x!==id).slice(0,1).map(x=>G.player(x));
      return out(PVP.open(p,chat,{targets}));}
    case 'p':case 'p4':throw Error('You are not in a PvP fight here. Open one with .pvp');
    case 'accept':{const r=PVP.accept(p,chat);return say(r.text,r.mentions);}
    case 'decline':{const r=PVP.decline(p,chat);return say(r.text,r.mentions);}
    case 'forfeit':{
      if(PVP.inGame(chat,id)||PVP.lobbyOf(chat)?.players.some(u=>u.id===id)){const r=PVP.forfeit(p,chat);return say(r.text,r.mentions);}
      if(!fights[chat]?.list.some(x=>x.p.id===id))throw Error('You are not fighting');delete fights[chat];return say('🏳️ Battle ended');}
    case 'give':{const q=other(),n=Number(args.at(-1)?.replace(/,/g,''));G.give(p,q,n);return say(`✅ Sent ${n.toLocaleString()} BTG`);}
    case 'buy':return say(Object.entries(G.PACKS).map(([k,v])=>`*${k}* ₦${v[0]}: ${v[1].toLocaleString()} BTG + ${v[2]} mana boost`).join('\n')+`\n\nPay to: ${process.env.PAYMENT_DETAILS||'ask the creator'}\nThen send the creator your proof. BTG is added after the creator confirms the money arrived.`);
    case 'approve':{boss();const q=other(),k=args.at(-1),v=G.PACKS[k],ref=m.key.id;if(!v)throw Error('.approve @user starter|standard|saint');
      q.btg+=v[1];q.maxMana+=v[2];q.mana=q.maxMana;G.db.orders[ref]={user:q.id,pack:k,by:id,at:new Date()};return say(`✅ ${k} package added to ${q.name}`);}
    case 'setrace':{boss();const q=other(),name=args.filter(x=>!x.startsWith('@')).join(' '),r=G.RACES.find(x=>x.name.toLowerCase()===name.toLowerCase());if(!r)throw Error('Race not found. Check the race catalogue.');q.race=r.name;q.fam=r.fam;return say(`${q.name}'s race set to ${r.name}.`);}
    case 'giveall':{boss();const t=other(),off=args.at(-1)?.toLowerCase()==='off';t.allSkills=!off;A.logChange({actor:id,action:'legacy-grant',target:t.id,system:null,note:off?'giveall off':'giveall'});
      return say(off?`${t.name}'s skills follow their level again.`:`🧬 All of ${t.name}'s skills are unlocked.`);}
    case 'setall':{boss();const t=other();P.ensurePath(t);t.maxMana+=10*(G.MAX_LEVEL-t.level);t.mana=t.maxMana;t.level=G.MAX_LEVEL;t.xp=0;if(t.pathway){t.pathwayLevel=500;t.pathwayXP=0;}
      A.logChange({actor:id,action:'legacy-grant',target:t.id,system:null,note:'setall'});return say(`👑 ${t.name} is now level ${G.MAX_LEVEL}${t.pathway?', pathway level 500':''}.`);}
    case 'setclass':{boss();const q=other(),v=args.filter(x=>!x.startsWith('@')).join(' ');if(!v||v.length>40)throw Error('Use .setclass @hunter ClassName');q.class=v;return say(`${q.name}'s class set to ${v}.`);}
    case 'setaffinity':{boss();const q=other(),v=args.filter(x=>!x.startsWith('@')).join(' ');if(!v||v.length>40)throw Error('Use .setaffinity @hunter Affinity');q.affinity=v;return say(`${q.name}'s affinity set to ${v}.`);}
    case 'setpathway':{boss();const q=other(),d=P.assignPath(q,args.filter(x=>!x.startsWith('@')).join(' '));return say(`${q.name} now follows ${d.name}.`);}
    case 'addskill':case 'grantskill':{boss();const q=other(),v=args.filter(x=>!x.startsWith('@')).join(' ');if(!v)throw Error('Use .grantskill @hunter Skill Name');q.grantedSkills||=[];if(!q.grantedSkills.includes(v))q.grantedSkills.push(v);return say(`Granted ${v} to ${q.name}.`);}
    case 'revokeskill':{boss();const q=other(),v=args.filter(x=>!x.startsWith('@')).join(' ');q.grantedSkills=(q.grantedSkills||[]).filter(x=>x.toLowerCase()!==v.toLowerCase());return say(`Revoked ${v} from ${q.name}.`);}
    case 'givebtg':{boss();const q=other(),n=Number(args.at(-1));if(!Number.isSafeInteger(n)||n<1||n>1e9)throw Error('Amount must be 1–1,000,000,000 BTG.');G.creditBTG(q,n,'owner grant');return say(`Granted ${n.toLocaleString()} BTG to ${q.name}.`);}
    case 'setmonarch':case 'setruler':{boss();const q=other();G.appoint(q,cmd==='setmonarch'?'monarch':'ruler');return say(`${q.name} appointed as ${cmd==='setmonarch'?'Monarch':'Ruler'}.`);}
    case 'grant':{boss();const q=other(),v=args.filter(x=>!x.startsWith('@')).join(' ').toLowerCase();if(!v)throw Error('Use .grant @hunter title-or-skill');if([...G.ROLES,...G.TITLES].includes(v)){G.appoint(q,v);A.logChange({actor:id,action:'legacy-grant',target:q.id,system:null,note:v});return say(`Granted ${v} to ${q.name}.`);}q.grantedSkills||=[];if(!q.grantedSkills.includes(v))q.grantedSkills.push(v);return say(`Granted skill ${v} to ${q.name}.`);}
    case 'revoke':{boss();const q=other(),v=args.filter(x=>!x.startsWith('@')).join(' ').toLowerCase();if(!v)throw Error('Use .revoke @hunter title-or-skill');if(q.role===v)q.role=null;if(q.title===v)q.title=null;A.logChange({actor:id,action:'legacy-revoke',target:q.id,system:null,note:v});q.grantedSkills=(q.grantedSkills||[]).filter(x=>x.toLowerCase()!==v);return say(`Revoked ${v} from ${q.name}.`);}
    case 'appoint':{boss();const q=other();G.appoint(q,args.filter(a=>!a.startsWith('@')).join(' ').toLowerCase());A.logChange({actor:id,action:'legacy-appoint',target:q.id,system:null,note:arg});return say(`👑 ${q.name} is now ${G.rank(q)}`);}
    case 'demote':{boss();const q=other();q.role=q.title=null;q.authority={};A.logChange({actor:id,action:'demote',target:q.id,system:null,note:'all titles removed'});return say('Ranks removed');}
    case 'status':{boss();const q=other(),s=args.at(-1);if(![...G.STATUS,'alive'].includes(s))throw Error('exiled, banned, dead or alive');q.status=s==='alive'?null:s;return say(`${q.name}: ${s}`);}
    case 'createguild':G.createGuild(p,arg);return say('🏰 Guild created');
    case 'join':{const g=G.db.guilds[arg.toLowerCase()];if(p.guild||!g)throw Error(p.guild?'Leave your guild first':'No such guild');p.guild=arg.toLowerCase();return say('Joined '+g.name);}
    case 'leave':if(G.db.guilds[p.guild]?.owner===id)throw Error('Owners cannot leave their guild');p.guild=null;return say('You left');
    case 'guild':{const g=G.db.guilds[p.guild];if(!g)return say('No guild. .join name or .createguild name');return say(`🏰 ${g.name}\nXP: ${g.xp}\nMembers: ${Object.values(G.db.players).filter(x=>x.guild===p.guild).map(x=>x.name).join(', ')}`);}
    case 'glb':return say('🏰 *Top guilds*\n'+(Object.values(G.db.guilds).sort((a,b)=>b.xp-a.xp).slice(0,10).map((g,i)=>`${i+1}. ${g.name}: ${g.xp} XP`).join('\n')||'None yet'));
    case 'lb':return say('🏆 *Top hunters*\n'+Object.values(G.db.players).sort((a,b)=>b.level-a.level||b.xp-a.xp).slice(0,10).map((x,i)=>`${i+1}. ${x.name}: Lv${x.level} ${G.rank(x)}`).join('\n'));
    case 'card':case 'viewonce':{G.cooldown(p,'carddraw',3600);const raw=pick(cards),c=CARD_BY_ID[raw.card_id],result=grantCard(p,c);if(result.duplicate)G.recordTransaction(p,'+1 card shard (duplicate '+c.card_id+')');else G.recordTransaction(p,'Collected '+c.name+' ['+c.rarity+']');
      return sock.sendMessage(chat,{image:fs.readFileSync('public/cards/'+c.file),caption:`🃏 *${c.name}*\nRarity: ${c.rarity}\n${c.description}\nAbility: ${c.ability.name}\n${result.duplicate?'Duplicate converted to +1 card shard.':'Added to your collection.'}`,viewOnce:cmd==='viewonce'});}
    case 'pokemon':{G.cooldown(p,'poke',3600);const n=pick(mons);p.pokemon.push(n);return say(`✨ A wild *${n}* joined you! Yours: ${p.pokemon.join(', ')}`);}
    case 'sticker':{const q=msg.imageMessage?m:ctx?.quotedMessage?.imageMessage&&{key:m.key,message:ctx.quotedMessage};if(!q)throw Error('Reply to an image');
      return sock.sendMessage(chat,{sticker:await sticker(await downloadMediaMessage(q,'buffer',{}))});}
    case 'ai':return say(await aiReply(chat,p.name,arg||'hi',{owner}));
    case 'mute':case 'unmute':{await admin();const q=other();if(G.isOwner(q.id))throw Error('Cannot mute the creator');
      const l=new Set(G.db.muted[chat]);cmd==='mute'?l.add(q.id):l.delete(q.id);G.db.muted[chat]=[...l];return say(`${cmd}d ${q.name}. (I must be admin to delete messages)`);}
    case 'relink':boss();await say('🔌 Unlinking. Open the /qr page for the new code.');return relink();
    case 'link':{const u=Object.values(G.db.users).find(u=>u.code===arg&&!u.jid);if(group||!u||u.phone!==id.split('@')[0])throw Error('DM me the code from the WhatsApp number used to create your website account');u.jid=id;delete u.code;return say('🔗 Website linked');}
    case 'myid':return say(id.split('@')[0]);
    case 'gcid':boss();return say(chat);
    case 'punt':return move(skillOf('kick'));
    default:{const c=ctxFor();let done=await extra(c);if(done!==extra.pass)return done;done=await extra4(c);if(done!==extra4.pass)return done;return more(c);}
  }
}
