// v29-style presentation and "reply with a number" menus.
import fs from 'node:fs';
import {MOVES,skillOf} from './moves.js';
export const FOOTER='> ᴘᴏᴡᴇʀᴇᴅ ʙʏ a.o.s | Byroxia-ᴀᴍ\n▰▰▰▰▰▰\nᴏɴʟɪɴᴇ ✠ ⚙️';
export const box=(title,lines)=>`╭━━〔 ${title} 〕━━┈⊷\n${lines.map(l=>'┃ '+l).join('\n')}\n╰━━━━━━━━━━━━┈⊷`;
export const meter=(v,max)=>{const n=Math.max(0,Math.min(10,Math.ceil(v/Math.max(1,max)*10)));return '▰'.repeat(n)+'▱'.repeat(10-n);};

const ART={menu:1,help:1,fight:12,pvp:12,pvp4:12,accept:12,daily:2,weekly:2,buy:2,work:6,mine:6,fish:6,hunt:6,stats:8,quiz:3,boss:7,gate:7,guess:3,dailychallenge:9,lb:11,glb:11,guild:11,skills:4,blackjack:10,monarchs:9,balance:5};
const cache={};
export function art(cmd){
  if(process.env.UI_ART==='false'||!ART[cmd])return null;
  const file=`public/anime/${ART[cmd]}.jpg`;
  return cache[file]||=fs.existsSync(file)?fs.readFileSync(file):null;
}

const prompts=new Map(),key=(chat,id)=>chat+'|'+id;
// options: [label, command, mentions?]
export function offer(chat,id,options){
  prompts.set(key(chat,id),{options,at:Date.now()});
  if(prompts.size>2000)prompts.delete(prompts.keys().next().value);
  return '\n\n'+box('ʀᴇᴘʟʏ ᴡɪᴛʜ ᴀ ɴᴜᴍʙᴇʀ',options.map((o,i)=>`*${i+1}* ${o[0]}`));
}
export const forget=(chat,id)=>prompts.delete(key(chat,id));
export function choose(chat,id,text){
  const p=prompts.get(key(chat,id));
  if(!p||!/^\d{1,2}$/.test(text)||Date.now()-p.at>300000)return null;
  const o=p.options[Number(text)-1];if(!o)return null;
  forget(chat,id);return {text:o[1],mentions:o[2]};
}

const NEXT={
  stats:['daily','work','fight','skills'],profile:['stats','inventory','fight'],balance:['daily','work','buy'],
  daily:['work','stats','fight'],work:['work','stats','fight'],weekly:['daily','work','stats'],
  card:['collection','stats'],inventory:['collection','equipment','stats'],skills:['fight','stats'],
  mine:['fish','hunt','balance'],fish:['mine','hunt','balance'],hunt:['mine','fish','balance'],
  a:['quiz','boss','gate','guess'],lb:['stats','fight'],
};
const LABEL={daily:'🎁 Daily reward',work:'⚒️ Work',fight:'⚔️ Fight the Gate Beast',skills:'🧬 Skills',stats:'📊 Stats',inventory:'🎒 Inventory',buy:'💎 Shop',collection:'🃏 Collection',equipment:'🗡️ Equipment',balance:'💰 Balance',mine:'⛏️ Mine',fish:'🎣 Fish',hunt:'🏹 Hunt',quiz:'🧠 Quiz',boss:'👹 Boss',gate:'🚪 Gate',guess:'🔢 Guess'};
export const next=(chat,id,cmd)=>NEXT[cmd]?offer(chat,id,NEXT[cmd].map(c=>[LABEL[c],'.'+c])):'';

// Battle screen. Skills keep their .skill numbers; typed moves are numbered after them.
export function moves(fighter,skills){
  const p=fighter.p;
  const own=skills.map((s,i)=>({s,n:i+1,use:i+1})).filter(({s})=>p.allSkills||(s[4]==='pathway'?(p.pathwayLevel||1):(p.level||1))>=s[1]);
  // punch is the same as Strike, so it is not listed twice.
  const typed=Object.keys(MOVES).filter(k=>k!=='punch').map((k,i)=>({s:skillOf(k),n:skills.length+i+1,use:skillOf(k)}));
  return [...own,...typed];
}
function line(me,{s,n}){
  const turns=me.cool?.[s[0]]||0,secs=Math.ceil(((me.p.skillCooldowns?.[`skill:${s[0]}`]||0)-Date.now())/1000);
  const cost=Math.max(0,Math.ceil(s[3]*(1-(me.p.pathwayManaEfficiencyPct||0)/100)));
  const info=[cost?`${cost} ᴍᴘ`:'',s.turns?`ᴄᴅ ${s.turns}`:''].filter(Boolean).join(' · ');
  const wait=turns>0?` ⏳ ${turns} turn${turns>1?'s':''}`:secs>0?` ⏳ ${secs}s`:me.mana<cost?' 🔒 low ᴍᴘ':'';
  return `*${n}* ${s[0]}${info?` (${info})`:''}${wait}`;
}
export function battle(b,current,skills,at){
  const me=current,list=moves(me,skills);
  const side=x=>box(`${x===me?'▶️ ':''}${x.p.name}`,[`❤️ ${meter(x.hp,x.max)} ${x.hp}/${x.max}`,`💠 ᴍᴘ ${x.mana}`]);
  return `${b.list.map(side).join('\n')}\n\n👉 ${me.p.id.startsWith('npc')?me.p.name:at(me.p.id)}, your move:\n`+
    list.map(o=>line(me,o)).join('\n')+'\n*0* 🛡️ Block (+20 ᴍᴘ)\n\n_Reply with the number · .forfeit to quit_';
}
