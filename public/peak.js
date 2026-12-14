// Practice duel on the landing page. Runs only in the browser and awards nothing.
(()=>{
  const $=id=>document.getElementById(id);if(!$('duelLog'))return;
  let you,foe,mp,over;
  const buttons=[...document.querySelectorAll('.moves button')];
  const roll=(a,b)=>a+Math.floor(Math.random()*(b-a));
  const draw=text=>{$('youHp').style.width=you+'%';$('foeHp').style.width=foe+'%';$('youMp').textContent=mp+' mana';$('duelLog').textContent=text;
    buttons.forEach(b=>b.disabled=!over&&b.dataset.m==='7'&&mp<35);};
  const reset=()=>{you=foe=100;mp=100;over=false;};
  function play(m){
    if(over){reset();return draw('New gate. Your turn.');}
    if(m==='7'&&mp<35)return draw('Not enough mana. Block to recover.');
    let hit=0;if(m==='1')hit=roll(12,20);if(m==='7'){hit=roll(28,40);mp-=35;}if(m==='0')mp=Math.min(100,mp+20);
    foe=Math.max(0,foe-hit);
    if(!foe){over=true;return draw(`You hit for ${hit} and cleared the gate. Press any move to play again.`);}
    const back=Math.round(roll(10,24)/(m==='0'?2:1));you=Math.max(0,you-back);over=!you;
    draw((hit?`You hit for ${hit}. `:'You blocked and recovered mana. ')+`The beast hits for ${back}.`+(over?' You fell. Press any move to retry.':''));
  }
  buttons.forEach(b=>b.onclick=()=>play(b.dataset.m));
  addEventListener('keydown',e=>{if(!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&$('duelLog').offsetParent&&'170'.includes(e.key)&&e.key.length===1&&!e.ctrlKey&&!e.metaKey)play(e.key);});
  reset();draw($('duelLog').textContent);
})();
