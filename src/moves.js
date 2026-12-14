// Typed battle moves. cd = how many of your own turns the move stays locked after use.
export const MOVES={
  punch:{x:1,mp:0,cd:0},kick:{x:1.1,mp:5,cd:1},slash:{x:1.3,mp:12,cd:2},counter:{x:1.4,mp:15,cd:2},
  charge:{x:1.5,mp:20,cd:3},finish:{x:2,mp:35,cd:4},ultimate:{x:2.8,mp:50,cd:5},
};
// Engine skill array: [name, level, multiplier, mana], plus the turn cooldown.
export const skillOf=name=>Object.assign([name,1,MOVES[name].x,MOVES[name].mp],{turns:MOVES[name].cd});
