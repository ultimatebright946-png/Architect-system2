// End-to-end checks through the real message router with a fake WhatsApp socket.
import assert from 'node:assert/strict';
process.env.OWNER_NUMBER='2348055851373';process.env.OWNERS='2348055851373,2349025648773';process.env.UI_ART='false';
process.env.AI_ENABLED='true';process.env.AI_AUTO_REPLY='true';process.env.AI_HEDGE_MS='100';process.env.AI_TOTAL_MS='1500';
process.env.OPENROUTER_API_KEY='router-test';process.env.OPENAI_API_KEY='';
const {makeSock,G}=await import('./harness.js');
const {handle}=await import('../src/bot.js');
const {resetAI}=await import('../src/ai.js');
const OWNER_PN='2348055851373@s.whatsapp.net',LID='55512345678901@lid';
let n=0;
async function send(sock,{from,text,group=false,alt,mention}){
  const chat=group?'g1@g.us':from,start=sock.out.length;
  const m={key:{remoteJid:chat,id:'x'+ ++n,fromMe:false,participant:group?from:undefined,...(alt?(group?{participantAlt:alt}:{remoteJidAlt:alt}):{})},pushName:'U'+n,
    message:mention?{extendedTextMessage:{text,contextInfo:{mentionedJid:[].concat(mention)}}}:{conversation:text}};
  try{await handle(sock,m);}catch(e){sock.out.push({jid:chat,text:'⚠️ '+e.message});}   // same as the real messages.upsert listener
  return sock.out.slice(start).map(x=>x.text||x.caption||'').filter(Boolean);
}
const sock=makeSock();sock.user={id:'bot@s.whatsapp.net',lid:'999@lid'};
sock.groupMetadata=async()=>({subject:'T',participants:[{id:OWNER_PN,admin:'admin'}]});

// 1. The creator is recognised by phone number...
let out=await send(sock,{from:OWNER_PN,text:'.whoami'});
assert.match(out.join('\n'),/Verified Creator/);
out=await send(sock,{from:OWNER_PN,text:'.owner'});assert.match(out.join('\n'),/Benjamin/);assert.match(out.join('\n'),/That is you/);
// ...and when WhatsApp delivers him as a LID (alt carries the number), then even from the bare LID afterwards.
out=await send(sock,{from:LID,alt:OWNER_PN,text:'.whoami'});assert.match(out.join('\n'),/Verified Creator/);
out=await send(sock,{from:LID,text:'.whoami'});assert.match(out.join('\n'),/Verified Creator/,'learned LID is remembered');
assert.ok(G.isOwner(LID));
// A stranger with a similar-looking id is not the creator.
out=await send(sock,{from:'2348055851374@s.whatsapp.net',text:'.whoami'});assert.doesNotMatch(out.join('\n'),/Verified Creator/);
out=await send(sock,{from:'77700000000001@lid',text:'.whoami'});assert.doesNotMatch(out.join('\n'),/Verified Creator/);
out=await send(sock,{from:'2348055851374@s.whatsapp.net',text:'.givebtg 5'});assert.match(out.join('\n'),/Creator only|Mention/);

// 2. .stats always answers, for yourself and for a tagged player, even with a broken profile photo lookup.
sock.profilePictureUrl=async()=>{throw new Error('not-authorized');};
out=await send(sock,{from:'2348000000001@s.whatsapp.net',text:'.stats'});assert.match(out.join('\n'),/PLAYER STATS/);
sock.profilePictureUrl=()=>new Promise(()=>{});   // hangs forever
const t0=Date.now();out=await send(sock,{from:'2348000000001@s.whatsapp.net',text:'.stats'});
assert.match(out.join('\n'),/PLAYER STATS/);assert.ok(Date.now()-t0<4000,'stats must not hang on the photo lookup');
sock.profilePictureUrl=async()=>null;
const weird=G.player('2348000000002@s.whatsapp.net','Weird');weird.cards=null;weird.items='x';weird.level='abc';weird.btg=undefined;
out=await send(sock,{from:'2348000000001@s.whatsapp.net',text:'.stats @2348000000002',group:true,mention:'2348000000002@s.whatsapp.net'});
assert.match(out.join('\n'),/PLAYER STATS/);

// 3. PvP through real commands: anyone opens, anyone joins, host starts, moves via .p and bare actions.
const A='2348000000011@s.whatsapp.net',B='2348000000012@s.whatsapp.net',Cc='2348000000013@s.whatsapp.net';
out=await send(sock,{from:A,text:'.pvp',group:true});assert.match(out.join('\n'),/PVP LOBBY/);
out=await send(sock,{from:B,text:'.pvp',group:true});assert.match(out.join('\n'),/Players: 2\/4/);
out=await send(sock,{from:Cc,text:'.pvp',group:true});assert.match(out.join('\n'),/Players: 3\/4/);
out=await send(sock,{from:B,text:'.pvp start',group:true});assert.match(out.join('\n'),/Only the host/);
out=await send(sock,{from:A,text:'.pvp start',group:true});assert.match(out.join('\n'),/round 1/);
let guard=0,last='';
while(guard++<300){
  const st=await send(sock,{from:A,text:'.pvp status',group:true});const text=st.join('\n');
  const who=text.match(/(?:Turn: |▶️ )@(\d+)/)?.[1];if(!who)break;
  const cmds=guard%5===0?['.p block']:['.p slash 1','.punch 2','.p punch 3','.p kick 1'];
  let moved=false;
  for(const c of cmds){const r=(await send(sock,{from:who+'@s.whatsapp.net',text:c,group:true})).join('\n');last=r;if(!/❌|not your turn|cannot target/.test(r)){moved=true;break;}}
  if(!moved){last=(await send(sock,{from:who+'@s.whatsapp.net',text:'.p punch '+[1,2,3].find(x=>text.includes('['+x+']')&&!new RegExp('💀 \\['+x+'\\]').test(text)&&('@'+who)!==('@'+(who)))+'',group:true})).join('\n');}
  if(/last one standing|Nobody survived/.test(last))break;
}
assert.match(last,/last one standing/);
out=await send(sock,{from:A,text:'.pvpstats'});assert.match(out.join('\n'),/Fights: 1/);
// numbers in a normal chat are ignored once nobody is fighting
out=await send(sock,{from:A,text:'.p punch',group:true});assert.match(out.join('\n'),/not in a PvP fight/);
// private duel via tag + accept
out=await send(sock,{from:A,text:'.pvp @'+B.split('@')[0],group:true,mention:B});assert.match(out.join('\n'),/DUEL CHALLENGE/);
out=await send(sock,{from:B,text:'.accept',group:true});assert.match(out.join('\n'),/your move/);
out=await send(sock,{from:B,text:'.forfeit',group:true});

// 4. AI: fast answer when a provider works; local answer (never an error) when everything is down.
resetAI();
globalThis.fetch=async()=>new Response(JSON.stringify({choices:[{message:{content:'Sure thing, Boss.'}}]}),{status:200});
out=await send(sock,{from:OWNER_PN,text:'hello bot'});assert.deepEqual(out,['Sure thing, Boss.']);
resetAI();
globalThis.fetch=async()=>new Response('{}',{status:500});
const t1=Date.now();out=await send(sock,{from:'2348000000021@s.whatsapp.net',text:'hello there'});
assert.ok(out.length===1&&out[0].length>5&&!/unavailable/i.test(out[0]),'local fallback reply');assert.ok(Date.now()-t1<3000);
out=await send(sock,{from:'2348000000021@s.whatsapp.net',text:'who made you?'});assert.match(out[0],/Benjamin/);
console.log('bot end-to-end tests passed');
process.exit(0);
