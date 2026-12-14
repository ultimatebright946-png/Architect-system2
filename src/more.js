import {MOVES,skillOf} from './moves.js';
import * as G from './game.js';
import * as A from './authority.js';
import {LAST_CATS} from './extra3.js';
import {even,MORE_CATS} from './extra2.js';
export const HEADER_UNUSED=null;
const pick=a=>a[Math.floor(Math.random()*a.length)],rnd=n=>Math.floor(Math.random()*n),w=s=>s.split(' ');
const DEFEND=['parry','dodge','block'];
const ACT={slap:'slapped',pat:'patted',poke:'poked',bonk:'bonked',yeet:'yeeted',highfive:'high-fived',wave:'waved at',bite:'playfully bit',feed:'fed',hug:'hugged',tickle:'tickled'};
const METERS=w('sigma alpha beta npc baddie cute smart dumb lucky unlucky aura rizz simp delulu downbad');
const APPOINT={setmonarch:'monarch',grantmonarch:'monarch',setruler:'ruler',setmarshal:'marshal',setqueen:'queen',setelite:'elite',sethonored:'honored one',setgrandmarshal:'grandmarshal',setmessenger:'messenger'};
const DUN={dungeon:2,enter:2,gates:0,raid:8,survival:4,tower:0,explore:-2};
export const CATS={
'ʜᴜɴᴛᴇʀ':w('hunter profile stats exp rank skillcheck skills achievements daily claim lb hunterboard'),
'ᴘᴀᴛʜᴡᴀʏs':w('pathways pathway choosepath pathstatus pathskills pathlevel pathleaderboard'),
'ʙᴀᴛᴛʟᴇ':[...w('fight pvp pvp4 p4 duel accept decline forfeit retreat fightstatus'),...Object.keys(MOVES),...DEFEND],
'ɢᴀᴛᴇs':w('dungeons dungeon enter raid survival tower explore'),
'ᴀʀᴍʏ':w('xm army armywar armyboard'),
'ᴇᴄᴏɴᴏᴍʏ':w('referral refer balance bank deposit withdraw give pay work mine fish hunt farm loan repay debt daily weekly buy adoptpet pet feedpet card viewonce pokemon'),
'ɢᴜɪʟᴅ':w('createguild guilds joinguild leaveguild guild guildinfo glb guildtop guilddonate'),
'ɢᴀᴍᴇs':w('quiz memory gate boss guess a answer'),
'ᴄʜɪᴘ ɢᴀᴍᴇs':w('chips coinflip dice slots gdice roulette wheel crash highlow scratch lottery horserace chiplb'),
'ʀᴀɴᴋs':[...w('hierarchy monarchs marshals seats removemonarch removequeen dismissmarshal exile pardon ban unban revive fallen addxp addmoney setlevel'),...Object.keys(APPOINT)],
'ᴀᴅᴍɪɴ':w('tagall everyone hidetag mute unmute kick add promote gdemote open close glink infogc warn warnings antilink out'),
'ғᴜɴ':[...w('ai chat ask sticker dice roll flip 8ball pick joke fact quote lore lgbtqinfo ship calc'),...Object.keys(ACT),...METERS],
'sʏsᴛᴇᴍ':w('menu help ping alive uptime version owner website support link myid gcid afk')};
Object.assign(CATS,MORE_CATS,{'ᴍɪɴɪ-ɢᴀᴍᴇs':'minigames shadowreflex tap runememory dungeonquiz gateescape manasequence bossquiz dailychallenge minigamelb code'.split(' ')});
Object.assign(CATS,LAST_CATS);
export async function more(c){
  const {cmd,args,arg,p,say,sock,chat,target,admin,owner,move,fight,fighting}=c;
  const q=()=>{if(!target)throw Error('Mention or reply to someone');return G.player(target);};
  const boss=()=>{if(!owner)throw Error('Creator only');};
  const amount=(s,max=Number.MAX_SAFE_INTEGER)=>{const n=Number(s);if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Enter a valid amount');return n;};
  const at=i=>'@'+i.split('@')[0],all=()=>Object.values(G.db.players);
  const list=(title,f)=>say(title+'\n'+(all().filter(f).map(x=>`• ${x.name}: ${G.rank(x)}`).join('\n')||'Nobody yet'));
  if(DEFEND.includes(cmd))return move(0);
  if(Object.hasOwn(MOVES,cmd))return move(skillOf(cmd));
  if(cmd in DUN)return fight(DUN[cmd]);
  if(cmd in ACT){const t=q();return say(`${at(p.id)} ${ACT[cmd]} ${at(t.id)} 😂`,[p.id,t.id]);}
  if(METERS.includes(cmd)){const t=target?q():p;return say(`📊 ${t.name} is ${rnd(101)}% ${cmd} (just for fun)`);}
  if(cmd in APPOINT){boss();A.logChange({actor:c.id,action:'legacy-appoint',target:c.target,system:null,note:cmd});const t=q();G.appoint(t,APPOINT[cmd]);return say(`👑 ${t.name}: ${G.rank(t)}`);}
  switch(cmd){
    case 'xm':{const n=amount(args[0]||1);p.army=Math.min((p.army||0)+n,Number.MAX_SAFE_INTEGER);return say(`⚔️ +${n.toLocaleString()} soldiers. Army: ${p.army.toLocaleString()}`);}
    case 'army':return say(`🛡️ Your army: ${(p.army||0).toLocaleString()}`);
    case 'armywar':{const t=q();if(t.id===p.id)throw Error('Pick someone else');G.cooldown(p,cmd,60);const a=(p.army||0)*(.8+Math.random()*.4),b=(t.army||0)*(.8+Math.random()*.4);return say(`⚔️ ${a>=b?p.name:t.name} wins the army war!`);}
    case 'armyboard':return say('🛡️ Top armies\n'+all().sort((a,b)=>(b.army||0)-(a.army||0)).slice(0,10).map((x,i)=>`${i+1}. ${x.name}: ${(x.army||0).toLocaleString()}`).join('\n'));
    case 'dungeons':return say('🌀 .explore (easy) .tower .gates .dungeon .survival .raid (hardest)');
    case 'fightstatus':return say(fighting?'⚔️ A battle is running here':'No battle here');
    case 'balance':return say(`🪙 ${p.btg.toLocaleString()} BTG`);
    case 'exp':return say(`✨ ${p.xp}/${G.need(p.level)} ${G.bar(p)}`);
    case 'achievements':return say('🏅 '+(G.achievements(p).join(', ')||'None yet'));
    case 'farm':G.cooldown(p,cmd,120);G.creditBTG(p,120,'farm reward');G.addXp(p,25);return say('🌾 +120 BTG, +25 XP');
    case 'loan':{if(p.debt)throw Error('Repay your loan first');const n=amount(args[0],5000);p.debt=n;G.creditBTG(p,n,'loan proceeds');return say(`🏦 Borrowed ${n}`);}
    case 'repay':{if(!p.debt)throw Error('No debt');const n=Math.min(p.debt,p.btg);if(n)G.debitBTG(p,n,'loan repayment');p.debt-=n;return say(`Paid ${n}. Debt: ${p.debt}`);}
    case 'debt':return say(`Debt: ${p.debt||0} BTG`);
    case 'adoptpet':if(p.pet)throw Error('You already have a pet');p.pet={name:pick(['Shadow Wolf','Mana Fox','Gate Drake']),food:0};return say('🐾 You adopted a '+p.pet.name);
    case 'pet':return say(p.pet?`🐾 ${p.pet.name}, fed ${p.pet.food} times`:'No pet. Try .adoptpet');
    case 'feedpet':if(!p.pet)throw Error('No pet');G.cooldown(p,cmd,3600);p.pet.food++;return say('🍖 Fed');
    case 'guilds':return say(Object.values(G.db.guilds).map(g=>'🏰 '+g.name).join('\n')||'No guilds yet');
    case 'guilddonate':{const g=G.db.guilds[p.guild];if(!g)throw Error('Join a guild first');const n=amount(args[0],p.btg);G.debitBTG(p,n,'guild donation');g.bank=(g.bank||0)+n;return say(`Guild bank: ${g.bank}`);}
    case 'gdice':case 'roulette':case 'wheel':case 'crash':case 'highlow':case 'scratch':case 'lottery':case 'horserace':{
      const n=amount(args[0],500);if(n>c.chips(p))throw Error('Not enough chips');
      const odds={gdice:[.45,2],roulette:[.47,2],wheel:[.3,3],crash:[.45,2],highlow:[.48,2],scratch:[.2,4],lottery:[.05,15],horserace:[.23,4]}[cmd];
      const win=Math.random()<odds[0];p.chips+=win?n*(odds[1]-1):-n;return say(`🎰 ${cmd}: ${win?'WIN':'lost'}. Chips: ${p.chips}`);}
    case 'hierarchy':return say('👑 Creator\nGrandmarshal\nMessenger\nMonarch, Ruler, Harbinger\nMarshal\nQueen\nHonored One\nElite\nZ, SS, S, A, B, C, D, E\nExiled, Banned, Dead');
    case 'messengerannounce':{if(!owner&&!G.PW.holds(p,'messenger'))throw Error('Messenger title required');if(!arg.trim())throw Error('Use .messengerannounce your message');return say(`📨 *MESSENGER TRANSMISSION*\n\n${arg}\n\n— THE ARCHITECT SYSTEM`);}
    case 'marshals':return list('🎖️ Marshals',x=>x.role==='marshal'||x.title==='grandmarshal');
    case 'seats':return list('💺 Seats',x=>x.role||x.title);
    case 'fallen':return list('🕯️ Fallen',x=>x.status==='dead');
    case 'removequeen':case 'dismissmarshal':{boss();const t=q();t.role=null;return say('Removed');}
    case 'exile':case 'ban':{boss();const t=q();t.status=cmd==='ban'?'banned':'exiled';return say(`${t.name}: ${t.status}`);}
    case 'pardon':case 'unban':case 'revive':{boss();q().status=null;return say('✅ Restored');}
    case 'addxp':{boss();const t=q();G.addXp(t,amount(args.at(-1),1e7));return say(`Level ${t.level}`);}
    case 'addmoney':{boss();q().btg+=amount(args.at(-1),1e9);return say('✅ Added');}
    case 'setlevel':{boss();const t=q();t.level=amount(args.at(-1),G.MAX_LEVEL);t.xp=0;return say(`Level ${t.level}`);}
    case 'warn':{await admin();const t=q(),k=chat+t.id;G.db.warns||={};G.db.warns[k]=(G.db.warns[k]||0)+1;return say(`⚠️ ${t.name}: ${G.db.warns[k]} warning(s)`);}
    case 'warnings':{const t=target?q():p;return say(`⚠️ ${G.db.warns?.[chat+t.id]||0}`);}
    case 'antilink':{await admin();G.db.antilink||={};G.db.antilink[chat]=arg==='on';return say('Antilink '+(arg==='on'?'on':'off'));}
    case 'hidetag':case 'everyone':{await admin();const ids=(await sock.groupMetadata(chat)).participants.map(x=>x.id);return say(arg||'📣 Everyone!',ids);}
    case 'infogc':{const g=await sock.groupMetadata(chat);return say(`${g.subject}\nMembers: ${g.participants.length}`);}
    case 'add':await admin();await sock.groupParticipantsUpdate(chat,[amount(arg)+'@s.whatsapp.net'],'add');return say('✅ Add requested');
    case 'out':boss();await sock.groupLeave(chat);return;
    case 'lore':{const t=target?q():p;return say(`📜 *Totally made-up lore*\n${t.name} was once a ${pick(['gate janitor','noodle seller','goat keeper'])}. One night ${pick(['a dungeon opened inside their fridge','the System texted them by mistake','they sneezed and defeated a boss'])}. Now the hunters fear them. 😂`);}
    case 'lgbtqinfo':return say('🏳️‍🌈 LGBTQ means lesbian, gay, bisexual, transgender and queer or questioning. Nobody can tell from outside, and each person decides if and when to share. Be kind.');
    case 'ship':return say(`🤝 Teamwork score: ${rnd(101)}%`);
    case 'flip':return say(pick(['Heads','Tails']));
    case 'fact':return say('💡 '+pick(['Octopuses have three hearts.','Honey can stay edible for years.','A day on Venus is longer than its year.']));
    case 'quote':return say('✨ '+pick(['Small wins still level you up.','Show up, then improve.','Rest is part of training.']));
    case 'calc':{if(!/^[\d\s.+\-/()%]{1,40}$|^\d{1,9}(\s?\*\s?\d{1,9})+$/.test(arg))throw Error('.calc 12+30');return say('🧮 '+Function('return '+arg)());}
    case 'alive':return say('🟢 Online');
    case 'version':return say('v29');
    case 'owner':return say('👑 Benjamin');
    case 'website':return say(process.env.PUBLIC_URL||'Website link not set yet');
    case 'support':return say('Message the creator for help.');
  }
  return even(c);
}
