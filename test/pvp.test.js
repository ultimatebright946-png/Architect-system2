import assert from 'node:assert/strict';
process.env.OWNERS='1';process.env.UI_ART='false';
const G=await import('../src/game.js');
const PVP=await import('../src/pvp.js');
const mk=(n,lvl=5)=>{const p=G.player(n+'@s.whatsapp.net','P'+n);p.level=lvl;p.mana=p.maxMana=300;return p;};
const chat='g@g.us';
const clear=()=>{for(const k of PVP._state.lobbies.keys())PVP.cancel({id:'x'},k,true);for(const g of PVP._state.games.values())clearTimeout(g.timer);PVP._state.games.clear();PVP._state.byUser.clear();};

// 1. Anyone can open; others join; 4 players start automatically.
const [a,b,c,d]=[mk(101),mk(102),mk(103),mk(104)];
let r=PVP.open(a,chat);assert.ok(r.ok);assert.match(r.text,/PVP LOBBY/);
assert.ok(!PVP.open(a,chat).ok,'cannot join twice');
assert.ok(PVP.open(b,chat).ok);assert.ok(PVP.open(c,chat).ok);
assert.ok(!PVP.start(b,chat).ok,'only host starts');
r=PVP.open(d,chat);assert.ok(r.ok);assert.match(r.text,/round 1/);assert.ok(PVP.inGame(chat,a.id));

// 2. A full free-for-all runs to a single winner and pays out.
const before=Object.fromEntries([a,b,c,d].map(p=>[p.id,{btg:p.btg||0,wins:p.wins||0}]));
let guard=0,last;
while(PVP.turnOf(chat)&&guard++<400){
  const id=PVP.turnOf(chat),p=G.db.players[id],g=PVP._state.games.get(chat);
  const foes=g.p.filter(f=>f.hp>0&&f.p.id!==id);
  last=PVP.act(p,chat,guard%7===0?'block':'slash',[String(foes[0].slot)]);
  if(!last.ok&&/mana|cooling/i.test(last.text))last=PVP.act(p,chat,'punch',[String(foes[0].slot)]);
  assert.ok(last.ok,last.text);
}
assert.ok(!PVP.turnOf(chat),'game finished');assert.match(last.text,/last one standing/);
const winners=[a,b,c,d].filter(p=>(p.wins||0)>before[p.id].wins);
assert.equal(winners.length,1);assert.ok(winners[0].btg>before[winners[0].id].btg,'winner got BTG');
assert.equal(PVP._state.byUser.size,0);assert.ok(!PVP.busyChat(chat));

// 3. Out-of-turn, bad action and bad target are rejected without side effects.
clear();const [e,f]=[mk(201),mk(202)];
PVP.open(e,chat,{targets:[f]});
assert.match(PVP.open(mk(203),chat).text,/private duel/);
r=PVP.accept(f,chat);assert.ok(r.ok);assert.match(r.text,/your move/);
const first=PVP.turnOf(chat),second=first===e.id?f:e;
assert.ok(!PVP.act(second,chat,'punch',[]).ok);
assert.ok(!PVP.act(G.db.players[first],chat,'dance',[]).ok);
assert.ok(PVP.act(G.db.players[first],chat,'punch',[]).ok,'1v1 needs no target');

// 4. Numeric quick-reply (move menu) and block work in a duel.
const t=PVP.turnOf(chat);assert.ok(PVP.quick(G.db.players[t],chat,'0').ok);
const t2=PVP.turnOf(chat);assert.ok(PVP.quick(G.db.players[t2],chat,'1').ok);

// 5. Forfeit ends a duel and frees both players.
const t3=PVP.turnOf(chat);r=PVP.forfeit(G.db.players[t3],chat);assert.ok(r.ok);assert.match(r.text,/last one standing/);
assert.ok(!PVP.busyChat(chat)&&PVP._state.byUser.size===0);

// 6. Decline, leave, cancel and status.
clear();const [h,i]=[mk(301),mk(302)];
PVP.open(h,chat,{targets:[i]});assert.ok(PVP.decline(i,chat).ok);assert.ok(!PVP.status(chat).ok);
PVP.open(h,chat);PVP.open(i,chat);assert.ok(PVP.status(chat).ok);assert.ok(PVP.leave(i,chat).ok);
assert.ok(!PVP.cancel(i,chat).ok);assert.ok(PVP.cancel(h,chat).ok);assert.ok(!PVP.status(chat).ok);

// 7. Fainted/banned players cannot join; one active lobby per player.
clear();const j=mk(401);j.status='dead';assert.ok(!PVP.open(j,chat).ok);j.status=undefined;
PVP.open(h,'a@g.us');assert.match(PVP.open(h,'b@g.us').text,/another chat/);
clear();
console.log('PvP lobby, free-for-all, duel, quick reply and forfeit tests passed');
process.exit(0);
