import * as UI from './play.js';
import * as G from './game.js';
import {last} from './extra3.js';
const pick=a=>a[Math.floor(Math.random()*a.length)],rnd=n=>Math.floor(Math.random()*n),w=s=>s.split(' ');
export const METER=w('gay les trans straight');
const WEAPONS={dagger:[1000,100],sword:[5000,400],spear:[20000,1200],scythe:[100000,4000]};
const ITEMS={potion:300,elixir:1500};
const RIDDLES=[['What has keys but opens no locks?','piano'],['What gets wetter the more it dries?','towel'],['What has hands but cannot clap?','clock']];
const games={},riddles={};
export const MORE_CATS={
'ᴍᴇᴛᴇʀs':METER,
'ᴄᴀʀᴅ ᴛᴀʙʟᴇ':w('blackjack hit stand double higher lower poker'),
'ᴡᴇᴀᴘᴏɴs & sʜᴏᴘ':w('weapons buyweapon equipweapon sellweapon shop buyitem inventory use minerals dig sell forge'),
'ʜᴜɴᴛᴇʀ ᴇxᴛʀᴀs':w('mana rest power title settitle setcountry country nationalboard dailyquest quests'),
'ᴇᴠᴇɴ ᴍᴏʀᴇ':w('truth dare riddle riddleanswer wouldyourather compliment motivate choose reverse mock countdown time weather welcome setwelcome')};
const card=()=>rnd(13)+1,face=c=>({1:'A',11:'J',12:'Q',13:'K'}[c]||c);
const total=h=>{let t=h.reduce((s,c)=>s+Math.min(c,10),0);return h.includes(1)&&t<=11?t+10:t;};
export async function even(c){
  const {cmd,args,arg,p,say,chat,target,admin,chips}=c;
  const bet=()=>{const n=Number(args[0]);if(!Number.isSafeInteger(n)||n<1||n>500||n>chips(p))throw Error('Bet 1-500 chips you have');return n;};
  const show=g=>`🃏 You: ${g.me.map(face).join(' ')} (${total(g.me)})\nDealer: ${face(g.dealer[0])} ?`;
  const settle=g=>{delete games[p.id];while(total(g.dealer)<17)g.dealer.push(card());const a=total(g.me),b=total(g.dealer);
    const x=a>21?0:b>21||a>b?2:a===b?1:0;p.chips+=g.bet*x;return say(`You ${a}, dealer ${b}. ${['You lost','Draw','You win'][x]}! Chips: ${p.chips}`);};
  if(METER.includes(cmd)){const t=target?G.player(target):p;
    if(t.id!==p.id&&!t.meters)throw Error(`${t.name} has not joined the meters. This user has not enabled meters`);
    const n=rnd(101);return say(`${cmd==='straight'?'📏':'🏳️‍🌈'} ${t.name}'s ${cmd} meter: ${n}%\n${'▰'.repeat(n/10|0)}${'▱'.repeat(10-(n/10|0))}\n${pick(['The meter is shaking 😂','Science cannot explain this reading','Recalibrating... nope, that is the number','Random number, all love ❤️'])}`);}
  switch(cmd){
    case 'blackjack':{if(games[p.id])throw Error('Finish your hand: .hit or .stand');const n=bet();p.chips-=n;const g=games[p.id]={bet:n,me:[card(),card()],dealer:[card(),card()]};return say(show(g)+UI.offer(chat,p.id,[['Hit','.hit'],['Stand','.stand'],['Double','.double']]));}
    case 'hit':case 'double':case 'stand':{const g=games[p.id];if(!g)throw Error('Start with .blackjack 50');
      if(cmd==='stand')return settle(g);
      if(cmd==='double'){if(g.me.length>2||p.chips<g.bet)throw Error('Cannot double now');p.chips-=g.bet;g.bet*=2;}
      g.me.push(card());return cmd==='double'||total(g.me)>21?settle(g):say(show(g));}
    case 'higher':case 'lower':{const n=bet(),a=card(),b=card();const x=a===b?0:(b>a)===(cmd==='higher')?1:-1;p.chips+=n*x;return say(`🎴 ${face(a)} then ${face(b)}. Chips: ${p.chips}`);}
    case 'poker':{const n=bet();const hand=()=>Array.from({length:5},card);const score=h=>{const k=Object.values(h.reduce((o,v)=>(o[v]=(o[v]||0)+1,o),{})).sort((a,b)=>b-a);return k[0]*100+(k[1]||0)*10+Math.max(...h.map(v=>v===1?14:v))/100;};
      const a=hand(),b=hand(),x=Math.sign(score(a)-score(b));p.chips+=n*x;return say(`You: ${a.map(face).join(' ')}\nHouse: ${b.map(face).join(' ')}\nChips: ${p.chips}`);}
    case 'weapons':return say(Object.entries(WEAPONS).map(([k,v])=>`🗡️ ${k}: ${v[0]} BTG, +${v[1]} power`).join('\n'));
    case 'buyweapon':{const v=WEAPONS[arg];if(!v)throw Error('See .weapons');if(p.btg<v[0])throw Error('Not enough BTG');G.debitBTG(p,v[0],`weapon purchase (${arg})`);(p.arms||=[]).push(arg);return say('Bought '+arg);}
    case 'equipweapon':if(!p.arms?.includes(arg))throw Error('You do not own that');p.weapon=arg;p.atk=WEAPONS[arg][1];return say('⚔️ Equipped '+arg);
    case 'sellweapon':{const i=p.arms?.indexOf(arg)??-1;if(i<0)throw Error('You do not own that');p.arms.splice(i,1);if(p.weapon===arg&&!p.arms.includes(arg)){p.weapon=null;p.atk=0;}G.creditBTG(p,Math.floor(WEAPONS[arg][0]/2),`weapon sale (${arg})`);return say('Sold '+arg);}
    case 'shop':return say(Object.entries(ITEMS).map(([k,v])=>`🧪 ${k}: ${v} BTG`).join('\n')+'\n.buyitem name');
    case 'buyitem':{const v=ITEMS[arg];if(!v)throw Error('See .shop');if(p.btg<v)throw Error('Not enough BTG');G.debitBTG(p,v,`item purchase (${arg})`);(p.items||=[]).push(arg);return say('Bought '+arg);}
    case 'inventory':return say(`🎒 Items: ${(p.items||[]).join(', ')||'none'}\nWeapons: ${(p.arms||[]).join(', ')||'none'}\nMinerals: ${p.ore||0}`);
    case 'use':{const i=p.items?.indexOf(arg)??-1;if(i<0)throw Error('You do not have that');p.items.splice(i,1);p.mana=arg==='elixir'?p.maxMana:Math.min(p.maxMana,p.mana+50);return say('🔷 Mana: '+p.mana);}
    case 'dig':{G.cooldown(p,cmd,90);const n=1+rnd(5);p.ore=(p.ore||0)+n;return say(`⛏️ +${n} minerals`);}
    case 'minerals':return say(`💎 ${p.ore||0}`);
    case 'sell':{if(!p.ore)throw Error('Nothing to sell. .dig first');const v=p.ore*40;G.creditBTG(p,v,'mineral sale');p.ore=0;return say(`Sold for ${v} BTG`);}
    case 'forge':if((p.ore||0)<50)throw Error('Forging needs 50 minerals');p.ore-=50;(p.arms||=[]).push('sword');return say('🔨 You forged a sword');
    case 'mana':return say(`🔷 ${p.mana}/${p.maxMana}`);
    case 'rest':G.cooldown(p,cmd,600);p.mana=p.maxMana;return say('😴 Mana restored');
    case 'power':return say(`💪 ${G.power(p)}`);
    case 'title':return say(p.nick||'No title. .settitle name');
    case 'settitle':p.nick=arg.slice(0,30);return say('🏷️ Title set');
    case 'setcountry':p.country=arg.slice(0,30);return say('🌍 Country set');
    case 'country':return say(p.country||'Not set');
    case 'nationalboard':{const o={};for(const x of Object.values(G.db.players))if(x.country)o[x.country]=(o[x.country]||0)+x.level;return say('🌍 '+(Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>`${k}: ${v}`).join('\n')||'No countries yet'));}
    case 'quests':case 'dailyquest':{const day=new Date().toDateString();if(p.qday!==day){p.qday=day;p.qstart=p.works;p.qdone=false;}
      const n=p.works-p.qstart;if(n>=5&&!p.qdone){p.qdone=true;G.creditBTG(p,1500,'daily quest reward');G.addXp(p,200);return say('✅ Quest done! +1,500 BTG, +200 XP');}return say(p.qdone?'Done for today':`📜 Work 5 times: ${n}/5, then type .quests`);}
    case 'truth':return say('🤔 '+pick(['What is your most embarrassing autocorrect?','Which app eats most of your time?','What food do you pretend to like?']));
    case 'dare':return say('🔥 '+pick(['Send your last used emoji 5 times','Type with your eyes closed','Say something nice about the last person who texted']));
    case 'riddle':{const [q,a]=pick(RIDDLES);riddles[chat]=a;return say('🧩 '+q+'\n.riddleanswer word');}
    case 'riddleanswer':if(!riddles[chat]||arg.toLowerCase()!==riddles[chat])return say('❌ Not it');delete riddles[chat];return say('✅ Correct!');
    case 'wouldyourather':return say('🤷 Would you rather '+pick(['fly or be invisible?','have endless data or endless food?','fight one Monarch or 100 goblins?']));
    case 'compliment':return say('🌟 '+pick(['Your energy is S rank','You make this chat better','You are levelling up fine']));
    case 'motivate':return say('💪 '+pick(['One more quest.','Slow XP is still XP.','Get up, hunter.']));
    case 'choose':return say('👉 '+pick(arg.split(/ or |,/)));
    case 'reverse':return say([...arg].reverse().join('')||'.reverse text');
    case 'mock':return say([...arg].map((x,i)=>i%2?x.toUpperCase():x.toLowerCase()).join('')||'.mock text');
    case 'countdown':return say('3... 2... 1... GO! 🚀');
    case 'time':return say('🕒 '+new Date().toLocaleString('en-NG',{timeZone:'Africa/Lagos'}));
    case 'weather':{if(!arg)throw Error('.weather Lagos');const g=await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name='+encodeURIComponent(arg))).json(),l=g.results?.[0];if(!l)throw Error('City not found');
      const d=await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${l.latitude}&longitude=${l.longitude}&current=temperature_2m,wind_speed_10m`)).json();return say(`🌤️ ${l.name}: ${d.current.temperature_2m}°C, wind ${d.current.wind_speed_10m} km/h`);}
    case 'setwelcome':case 'welcome':{await admin();G.db.welcome||={};G.db.welcome[chat]=arg==='off'?null:cmd==='setwelcome'&&arg?arg:'Welcome, hunter!';return say(arg==='off'?'Welcome off':'👋 Welcome on');}
  }
  return last(c);
}
