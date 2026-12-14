import * as G from './game.js';
const pick=a=>a[Math.floor(Math.random()*a.length)],rnd=n=>Math.floor(Math.random()*n),w=s=>s.split(' ');
export const ALIAS={};
for(const [to,from] of Object.entries({collection:'cards',quests:'quest abandonquest',xm:'recruit summonarmy recruitarmy enlist extract',armywar:'war',shadowreflex:'reflex',memory:'rune',a:'repeat move guessanswer',buy:'premium',card:'claimcard carddaily cardpack spawncard',sell:'sellitem',equipweapon:'equip',menu:'guide commands',stats:'statuswindow window mystats statuscard hunterprofile',daily:'dailyreward',shop:'shoplist',pet:'mypet petinfo',fight:'battle arena spawn spawnboss spawndungeon opengate worldboss worldevent',close:'groupmute',open:'groupunmute',glink:'invite',guild:'guildmembers',monarchs:'rulerboard monarchboard mrlb',glb:'guildboard guildrank',seats:'seat throne',ping:'system systemstatus',support:'community',lb:'leaderboard greatest association',minigames:'minigame',ai:'talk',chips:'gamblegc',forfeit:'abandon',addmoney:'addgold addgeo addcurrency addyul grantmoney',addxp:'grantxp',appoint:'setrank grantauthority',setmonarch:'grantmonarch',warn:'warnplayer',forge:'craft',guilddonate:'guilddeposit',character:'char waifu neko'}))for(const f of w(from))ALIAS[f]=to;
export const LAST_CATS={'ᴄᴏʟʟᴇᴄᴛɪᴏɴ':w('cards collection cardinfo upgradecard givecard cardtop sellcard character pfp toimage'),
'ᴘʀᴏɢʀᴇss':w('affinity affinities setaffinity awaken class classes race upgradeskill allocate gender lore news orders transactions grantmana possesslog version domain'),
'ᴡᴏʀʟᴅ':w('map travel gear artifacts unequip buydungeon refuseweapon miners collect rob register wat architect trivia wordle gates'),
'ɢᴜɪʟᴅ ᴡᴀʀ':w('guildbank guildwithdraw guildkick guildwar'),
'ᴄʀᴇᴀᴛᴏʀ':w('appoint demote status creator control monitor setrace setclass grantpower heal godmode removexp removeyul mod unmod modlist announce broadcast regannounce stopannounce saveall dbstatus backup resetworld shutdown'),
'ᴀʟɪᴀsᴇs':Object.keys(ALIAS)};
const AFF=w('fire water wind earth lightning ice shadow light dark poison metal nature gravity time space blood soul void');
const CLASSES=w('Fighter Tank Mage Assassin Ranger Healer Necromancer');
const ZONES=['Hunter Association Hall','Red Gate','Frost Valley','Demon Castle','Shadow Keep'];
const words={};
export async function last(c){
  const {cmd,args,arg,p,say,sock,chat,target,admin,owner,m,ctx,dl,id}=c;
  const boss=()=>{if(!owner)throw Error('Creator only');},q=()=>{if(!target)throw Error('Mention or reply to someone');return G.player(target);};
  const all=()=>Object.values(G.db.players),n=()=>{const v=Number(args.at(-1));if(!Number.isSafeInteger(v)||v<1||v>1e9)throw Error('Enter a valid amount');return v;};
  const g=G.db.guilds[p.guild],leader=()=>{if(g?.owner!==id)throw Error('Guild owner only');};
  switch(cmd){
    case 'collection':case 'cardinfo':return say('🃏 '+(p.cards.join(', ')||'No cards yet. Try .card'));
    case 'givecard':{const t=q(),k=args.at(-1),i=p.cards.indexOf(k);if(i<0||t===p)throw Error('.givecard @user card_001');p.cards.splice(i,1);if(!t.cards.includes(k))t.cards.push(k);return say('🎁 Card sent');}
    case 'sellcard':{const i=p.cards.indexOf(arg);if(i<0)throw Error('.sellcard card_001');p.cards.splice(i,1);p.btg+=300;return say('Sold for 300 BTG');}
    case 'cardtop':return say(all().sort((a,b)=>b.cards.length-a.cards.length).slice(0,10).map((x,i)=>`${i+1}. ${x.name}: ${x.cards.length}`).join('\n'));
    case 'character':return say('🧝 '+pick(['Kira the Gate Ranger','Dax the Iron Fist','Mira the Frost Seer']));
    case 'pfp':{const u=await sock.profilePictureUrl(target||id,'image').catch(()=>null);if(!u)return say('No visible photo');return sock.sendMessage(chat,{image:{url:u}});}
    case 'toimage':{if(!ctx?.quotedMessage?.stickerMessage)throw Error('Reply to a sticker');return sock.sendMessage(chat,{image:await dl({key:m.key,message:ctx.quotedMessage})});}
    case 'affinities':return say(AFF.join(', '));
    case 'affinity':return say('✨ '+(p.aff||'None. .setaffinity fire'));
    case 'setaffinity':if(!AFF.includes(arg))throw Error('See .affinities');if(p.aff)throw Error('Affinity is already set');p.aff=arg;return say('✨ Affinity: '+arg);
    case 'awaken':if(p.level<10||p.awake)throw Error(p.awake?'Already awakened':'Reach level 10 first');p.awake=true;p.atk=(p.atk||0)+500;p.awakeAtk=500;return say('🌌 AWAKENED! +500 power');
    case 'classes':return say(CLASSES.join(', '));
    case 'class':{if(!arg)return say('🩸 '+(p.cls||'None. .class Mage'));const k=CLASSES.find(x=>x.toLowerCase()===arg.toLowerCase());if(!k||p.cls)throw Error(p.cls?'Class already chosen':'See .classes');p.cls=k;return say('Class: '+k);}
    case 'race':return say(`🌑 ${p.race}\nSkill 7: ${G.raceSkill(p)}`);
    case 'upgradeskill':case 'allocate':{const cost=1000*((p.up||0)+1);if(p.btg<cost)throw Error(`Costs ${cost} BTG`);p.btg-=cost;p.up=(p.up||0)+1;p.atk=(p.atk||0)+50;return say(`⬆️ +50 power (upgrade ${p.up})`);}
    case 'domain':return c.move(['Domain',20,2.6,60]);
    case 'gender':if(arg)p.gender=arg.slice(0,20);return say('👤 '+(p.gender||'.gender word'));
    case 'news':return say('📰 '+(G.db.news||'No news yet'));
    case 'orders':return say(Object.values(G.db.orders).filter(o=>o.user===id).map(o=>`📦 ${o.pack}`).join('\n')||'No orders');
    case 'transactions':return say((p.tx||[]).join('\n')||'No transfers yet');
    case 'grantmana':{boss();const t=q();t.maxMana+=n();t.mana=t.maxMana;(G.db.manaLog||=[]).push(`${t.name} +${args.at(-1)}`);return say('🔷 Mana granted');}
    case 'possesslog':boss();return say((G.db.manaLog||[]).slice(-10).join('\n')||'Empty');
    case 'version':return say('v29');
    case 'map':return say('🗺️ '+ZONES.join('\n'));
    case 'travel':{const z=ZONES.find(x=>x.toLowerCase()===arg.toLowerCase());if(!z)throw Error('See .map');p.zone=z;return say('🚶 You are at '+z);}
    case 'gear':case 'artifacts':return say(`🗡️ Weapon: ${p.weapon||'none'}\n🏺 Items: ${(p.items||[]).join(', ')||'none'}`);
    case 'unequip':p.weapon=null;p.atk=(p.up||0)*50+(p.awakeAtk||0);return say('Unequipped');
    case 'buydungeon':if(p.btg<2000)throw Error('A key costs 2,000 BTG');p.btg-=2000;p.key=(p.key||0)+1;return say('🗝️ Key bought. Use .wat');
    case 'wat':if(!p.key)throw Error('Buy a key with .buydungeon');p.key--;return c.fight(4);
    case 'refuseweapon':return say('👌 Offer refused');
    case 'miners':if(p.miner)return say('⛏️ Your miner is working. .collect');if(p.btg<5000)throw Error('A miner costs 5,000 BTG');p.btg-=5000;p.miner=Date.now();return say('⛏️ Miner hired');
    case 'collect':{if(!p.miner)throw Error('Hire one with .miners');const v=Math.min(24,Math.floor((Date.now()-p.miner)/36e5))*100;if(!v)throw Error('Nothing yet. Check back in an hour');p.miner=Date.now();p.btg+=v;return say(`+${v} BTG`);}
    case 'rob':{const t=q();if(t===p)throw Error('Pick someone else');G.cooldown(p,cmd,3600);const v=Math.min(500,t.btg);if(Math.random()<.4){t.btg-=v;p.btg+=v;return say(`🦹 Took ${v} BTG`);}p.btg-=Math.min(200,p.btg);return say('🚓 Caught! Fined 200');}
    case 'register':return say('✅ You are registered. Website: '+(process.env.PUBLIC_URL||'not set'));
    case 'architect':return say('🜲 The Architect watches every hunter.');
    case 'wordle':{const k=chat+id;if(!arg){words[k]={w:pick(['mana','gate','rune','king']),left:6};return say('🔤 Guess the 4-letter word: .wordle xxxx');}
      const s=words[k],x=arg.toLowerCase();if(!s||x.length!==4)throw Error('Start with .wordle, then send 4 letters');const r=[...x].map((l,i)=>l===s.w[i]?'🟩':s.w.includes(l)?'🟨':'⬛').join('');s.left--;if(x===s.w||!s.left){delete words[k];return say(r+'\n'+(x===s.w?'✅ Solved!':'Word was '+s.w));}return say(`${r} (${s.left} left)`);}
    case 'guildbank':return say(`🏦 ${g?.bank||0} BTG`);
    case 'guildwithdraw':{leader();const v=n();if(v>(g.bank||0))throw Error('Not enough in the bank');g.bank-=v;p.btg+=v;return say('Withdrawn');}
    case 'guildkick':{leader();const t=q();if(t===p||t.guild!==p.guild)throw Error('Mention a member');t.guild=null;return say('Removed');}
    case 'guildwar':{leader();const o=G.db.guilds[arg.toLowerCase()];if(!o||o===g)throw Error('.guildwar guildname');G.cooldown(p,cmd,3600);const win=g.xp*(.5+Math.random())>=o.xp*(.5+Math.random())?g:o;win.xp+=500;return say(`⚔️ ${win.name} wins! +500 XP`);}
    case 'creator':return say('👑 Benjamin');
    case 'control':case 'monitor':case 'dbstatus':boss();return say(`📡 Players: ${all().length}\nGuilds: ${Object.keys(G.db.guilds).length}\nRAM: ${Math.round(process.memoryUsage().rss/1e6)} MB\nDB: ${process.env.DATABASE_URL?'Postgres':'file'}`);
    case 'setrace':{boss();const t=q(),name=args.filter(a=>!a.startsWith('@')).join(' ').toLowerCase(),r=G.RACES.find(x=>x.name.toLowerCase()===name);if(!r)throw Error('Unknown race');t.race=r.name;t.fam=r.fam;return say('Race set');}
    case 'setclass':{boss();q().cls=args.at(-1);return say('Class set');}
    case 'grantpower':{boss();const t=q();t.atk=(t.atk||0)+n();return say('💪 Power granted');}
    case 'heal':{boss();const t=target?q():p;t.mana=t.maxMana;return say('💚 Restored');}
    case 'godmode':boss();p.atk=(p.atk||0)?0:1e6;return say(p.atk?'⚡ Godmode on':'Godmode off');
    case 'removexp':{boss();const t=q();t.xp=Math.max(0,t.xp-n());return say('XP removed');}
    case 'removeyul':{boss();const t=q();t.btg=Math.max(0,t.btg-n());return say('BTG removed');}
    case 'mod':case 'unmod':{boss();q().mod=cmd==='mod';return say('✅ Updated');}
    case 'modlist':return say(all().filter(x=>x.mod).map(x=>x.name).join('\n')||'No mods');
    case 'announce':case 'broadcast':{boss();if(!arg)throw Error('Write a message');G.db.news=arg;const gs=Object.keys(await sock.groupFetchAllParticipating()).filter(x=>!G.db.quiet?.includes(x));for(const x of gs){await sock.sendMessage(x,{text:'📢 '+arg});await new Promise(r=>setTimeout(r,1500));}return say(`Sent to ${gs.length} groups`);}
    case 'stopannounce':case 'regannounce':{await admin();const s=new Set(G.db.quiet);cmd==='stopannounce'?s.add(chat):s.delete(chat);G.db.quiet=[...s];return say('✅ Updated');}
    case 'saveall':boss();return say('💾 Data saves automatically every 5 seconds');
    case 'backup':boss();return sock.sendMessage(id,{document:Buffer.from(JSON.stringify(G.db)),fileName:'backup.json',mimetype:'application/json'});
    case 'resetworld':boss();if(arg!=='confirm')return say('⚠️ This erases all players and guilds. Type .resetworld confirm');G.db.players={};G.db.guilds={};return say('🌍 World reset');
    case 'shutdown':boss();if(arg!=='confirm')return say('Type .shutdown confirm');await say('🔌 Stopping');process.kill(process.pid,'SIGTERM');return;
  }
  return say('Unknown command. Try .menu');
}
