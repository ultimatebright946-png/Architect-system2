import * as G from './game.js';
import {bankCap} from './style.js';
import * as UI from './play.js';
const pick=a=>a[Math.floor(Math.random()*a.length)],rnd=n=>Math.floor(Math.random()*n);
const reflex={},pending={},afk={},booted=Date.now();
const QUIZ=[['Which rank comes right after A in this system?','s'],['How much BTG does a guild card cost?','200000'],['Which skill number is your race skill?','7'],['What is 17 x 6?','102'],['Which planet is known as the red planet?','mars'],['How many BTG does a new hunter get?','500']];
const CHOICES={s:['s','z','b'],200000:['20000','200000','2000000'],7:['1','7','6'],102:['96','102','112'],mars:['venus','mars','jupiter'],500:['100','500','1000']};
// Lets players answer memory games and reflex rounds without typing a command.
export function gameReply(id,chat,text){
  const t=text.toLowerCase(),g=pending[id];
  if(t==='tap'&&reflex[chat])return '.tap';
  if(g?.free&&g.chat===chat&&Date.now()-g.at<60000&&[...t.replace(/[\s,]/g,'')].length===[...g.answer].length)return '.a '+text;
  return null;
}
export const chips=p=>{const day=new Date().toDateString();if(p.chipDay!==day){p.chipDay=day;p.chips=Math.max(p.chips||0,1000);}return p.chips;};
const num=(s,max)=>{const n=Number(s);if(!Number.isSafeInteger(n)||n<1||n>max)throw Error(`Use a number from 1 to ${max}`);return n;};
// returns [multiplier, description]
export function spin(game,side){
  if(game==='coinflip'){if(!['heads','tails'].includes(side))throw Error('.coinflip 50 heads');const r=pick(['heads','tails']);return [r===side?2:0,'🪙 '+r];}
  if(game==='dice'){const a=rnd(6)+1,b=rnd(6)+1;return [a>b?2:a===b?1:0,`🎲 You ${a}, house ${b}`];}
  const s=[0,0,0].map(()=>pick(['🔥','💎','👑','⚔️']));const u=new Set(s).size;return [u===1?8:u===2?1:0,'🎰 '+s.join('')];
}
export async function extra({cmd,args,arg,p,chat,say,sock,m,target,admin}){
  const ask=(answer,q,prize=150,choices)=>{G.cooldown(p,cmd,30);pending[p.id]={answer,prize,chat,at:Date.now(),free:!choices};
    return say(q+(choices?UI.offer(chat,p.id,choices.map(c=>[c,'.a '+c])):'\nType your answer (60s)'));};
  switch(cmd){
    case 'quiz':{const [q,a]=pick(QUIZ);return ask(a,'🧠 '+q,150,CHOICES[a]);}
    case 'memory':{const code=Array.from({length:5},()=>pick(['a','b','c','d','e','f'])).join('');await ask(code,'🔮 Memorise the runes. They vanish in 5 seconds.',200);
      const s=await sock.sendMessage(chat,{text:code.toUpperCase().split('').join(' ')});setTimeout(()=>sock.sendMessage(chat,{delete:s.key}).catch(()=>{}),5000);return;}
    case 'gate':return ask(pick(['left','middle','right']),'🚪 Three paths. Which one escapes the gate?',250,['left','middle','right']);
    case 'boss':{const [move,safe]=pick([['raises its hammer','dodge'],['charges a beam','block'],['lowers its guard','strike']]);return ask(safe,`👹 The boss ${move}! dodge, block or strike?`,100,['dodge','block','strike']);}
    case 'minigames':return say('🎮 .shadowreflex .runememory .dungeonquiz .gateescape .manasequence .bossquiz .guess .dailychallenge .minigamelb');
    case 'manasequence':{const code=Array.from({length:4},()=>pick(['🔥','💧','🌪','🌱'])).join('');await ask(code,'💠 Copy this mana sequence. It vanishes in 5 seconds.',200);
      const s=await sock.sendMessage(chat,{text:code});setTimeout(()=>sock.sendMessage(chat,{delete:s.key}).catch(()=>{}),5000);return;}
    case 'dailychallenge':{const day=new Date().toDateString();if(p.daychal===day)throw Error('Come back tomorrow');const [q,a]=QUIZ[new Date().getDate()%QUIZ.length];
      p.daychal=day;pending[p.id]={answer:a,prize:500,chat,at:Date.now()};return say('🌟 Daily challenge: '+q+'\nReply *.a answer* (60s, one try)');}
    case 'shadowreflex':{if(reflex[chat])throw Error('A round is already running');G.cooldown(p,cmd,30);const r=reflex[chat]={};
      await say('👁️ Wait for the signal, then type *.tap*');
      setTimeout(()=>{r.at=Date.now();sock.sendMessage(chat,{text:'⚡ NOW! .tap'}).catch(()=>{});r.end=setTimeout(()=>delete reflex[chat],15000);},2000+rnd(5000));return;}
    case 'tap':{const r=reflex[chat];if(!r)throw Error('Start with .shadowreflex');if(!r.at)return say('Too early 😂');
      const ms=Date.now()-r.at;clearTimeout(r.end);delete reflex[chat];p.mg=(p.mg||0)+1;p.btg+=100;p.best=Math.min(p.best||ms,ms);return say(`⚡ ${p.name}: ${ms} ms (best ${p.best}). +100 BTG`);}
    case 'minigamelb':return say('🎮 *Mini-game wins*\n'+(Object.values(G.db.players).filter(x=>x.mg).sort((a,b)=>b.mg-a.mg).slice(0,10).map((x,i)=>`${i+1}. ${x.name}: ${x.mg}`).join('\n')||'No wins yet'));
    case 'guess':return ask(String(rnd(5)+1),'🔢 I picked a number from 1 to 5.',150,['1','2','3','4','5']);
    case 'a':{const g=pending[p.id];if(!g||g.chat!==chat||Date.now()-g.at>60000)throw Error('No game waiting');delete pending[p.id];
      if(arg.toLowerCase().replace(/[\s,]/g,'')!==g.answer)return say('❌ Wrong. It was '+g.answer);p.btg+=g.prize;p.mg=(p.mg||0)+1;G.addXp(p,30);return say(`✅ +${g.prize} BTG, +30 XP`);}
    case 'chips':return say(`🎰 ${chips(p)} chips (topped up to 1,000 daily, no cash value)`);
    case 'coinflip':case 'dice':case 'slots':{const n=num(args[0],Math.min(chips(p),500)||1);if(n>p.chips)throw Error('Out of chips. Come back tomorrow');
      const [x,t]=spin(cmd,args[1]?.toLowerCase());p.chips+=n*x-n;return say(`${t}\n${x>1?'You won':x===1?'Draw':'You lost'}. Chips: ${p.chips}`);}
    case 'chiplb':return say('🎰 '+Object.values(G.db.players).sort((a,b)=>(b.chips||0)-(a.chips||0)).slice(0,10).map((x,i)=>`${i+1}. ${x.name}: ${x.chips||0}`).join('\n'));
    case 'bank':return say(`👛 ${p.btg.toLocaleString()} BTG\n🏦 ${(p.bank||0).toLocaleString()} BTG`);
    case 'deposit':{const n=num(args[0],p.btg);const room=bankCap(p)-(p.bank||0);if(n>room)throw Error(room>0?`Your bank only has room for ${room.toLocaleString()} BTG`:'Your bank is full');p.btg-=n;p.bank=(p.bank||0)+n;return say('🏦 Deposited');}
    case 'withdraw':{const n=num(args[0],p.bank||0);p.bank-=n;p.btg+=n;return say('👛 Withdrawn');}
    case 'mine':case 'fish':case 'hunt':{G.cooldown(p,cmd,120);const n=50+rnd(150);p.btg+=n;G.addXp(p,25);return say(`${{mine:'⛏️',fish:'🎣',hunt:'🏹'}[cmd]} +${n} BTG, +25 XP`);}
    case 'roll':return say('🎲 '+(rnd(100)+1));
    case '8ball':return say('🎱 '+pick(['Yes','No','Maybe','Ask again later','Definitely']));
    case 'pick':return say('👉 '+pick(arg.split(',')));
    case 'joke':return say(pick(['Why did the hunter bring a ladder? To rank up 😭','The dungeon boss quit. Too many raids at work 💀','My mana is like my data: finished by noon 😂']));
    case 'ping':return say('🏓 Pong');
    case 'uptime':return say(`⏱️ ${Math.floor((Date.now()-booted)/60000)} min`);
    case 'rank':return say(G.rank(p));
    case 'afk':afk[p.id]=arg||'away';return say('💤 AFK set');
    case 'tagall':{await admin();const ids=(await sock.groupMetadata(chat)).participants.map(x=>x.id);return say('📣 '+arg+'\n'+ids.map(i=>'@'+i.split('@')[0]).join(' '),ids);}
    case 'kick':case 'promote':case 'gdemote':{await admin();if(!target||G.isOwner(target))throw Error('Mention a valid member');
      await sock.groupParticipantsUpdate(chat,[target],{kick:'remove',promote:'promote',gdemote:'demote'}[cmd]);return say('✅ Done');}
    case 'open':case 'close':await admin();await sock.groupSettingUpdate(chat,cmd==='open'?'not_announcement':'announcement');return say('✅ Group '+(cmd==='open'?'opened':'closed'));
    case 'glink':await admin();return say('https://chat.whatsapp.com/'+await sock.groupInviteCode(chat));
    default:return extra.pass;
  }
}
export function checkAfk(id,ids,say){
  if(afk[id]){delete afk[id];say('👋 Welcome back');}
  for(const t of ids||[])if(afk[t])say('💤 They are AFK: '+afk[t]);
}
extra.pass=Symbol();
