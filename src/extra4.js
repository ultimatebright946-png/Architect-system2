// Extra commands: creator recognition, PvP records, quick guide and small games.
import * as G from './game.js';
import {box} from './play.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const ownerNumber = () => (G.owners()[0] || '').replace(/\D/g, '');

export async function extra4({cmd, args, arg, p, say, id, owner, target}) {
  switch (cmd) {
    case 'owner': case 'creator': case 'dev': {
      const n = ownerNumber();
      return say(box('👑 ᴄʀᴇᴀᴛᴏʀ', ['Name: Benjamin', 'Role: Creator & Owner of the Architect System', n ? `Contact: wa.me/${n}` : 'Contact: ask in the support group']) + (owner ? '\n\n✅ That is you, Boss. Full creator powers are active.' : ''));
    }
    case 'whoami': case 'me': {
      return say(box('ʏᴏᴜ', [`Name: ${p.name}`, `Rank: ${G.rank(p)}`, `ID: ${id.split('@')[0]}`, owner ? '👑 Verified Creator & Owner' : 'Role: Hunter']));
    }
    case 'pvpstats': case 'pvprecord': {
      const q = target ? G.player(target) : p, w = Number(q.pvpWins) || 0, played = Number(q.pvpPlayed) || 0;
      return say(box('⚔️ ᴘᴠᴘ ʀᴇᴄᴏʀᴅ', [`Hunter: ${q.name}`, `Fights: ${played}`, `Wins: ${w}`, `Losses: ${Math.max(0, played - w)}`, `Win rate: ${played ? ((w / played) * 100).toFixed(1) + '%' : '0.0%'}`]));
    }
    case 'pvplb': case 'pvptop': {
      const top = Object.values(G.db.players).filter(x => (x.pvpWins || 0) > 0).sort((a, b) => (b.pvpWins || 0) - (a.pvpWins || 0)).slice(0, 10);
      return say('🏆 *PVP LEADERBOARD*\n' + (top.map((x, i) => `${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${x.name} — ${x.pvpWins} wins / ${x.pvpPlayed || x.pvpWins} fights`).join('\n') || 'No PvP winners yet. Be the first: .pvp'));
    }
    case 'guide': case 'howto': case 'tutorial': {
      return say(box('📖 ǫᴜɪᴄᴋ ɢᴜɪᴅᴇ', ['1. .daily and .work to earn BTG', '2. .stats to see your hunter card', '3. .fight to battle a Gate Beast', '4. .pvp in a group — anyone can join', '5. .skills to see your abilities', '6. .menu for every command']));
    }
    case 'rps': {
      const mine = ({r: 'rock', rock: 'rock', p: 'paper', paper: 'paper', s: 'scissors', scissors: 'scissors'})[(args[0] || '').toLowerCase()];
      if (!mine) throw Error('Use .rps rock | paper | scissors');
      const bot = pick(['rock', 'paper', 'scissors']), beats = {rock: 'scissors', paper: 'rock', scissors: 'paper'};
      const icon = {rock: '🪨', paper: '📄', scissors: '✂️'};
      return say(`${icon[mine]} vs ${icon[bot]}\n` + (mine === bot ? "It's a draw." : beats[mine] === bot ? 'You win! 🎉' : 'I win! 😎'));
    }
    case 'rate': {
      const who = target ? G.player(target).name : arg || p.name;
      return say(`⭐ ${who} is a *${Math.floor(Math.random() * 101)}/100*`);
    }
    default: return extra4.pass;
  }
}
extra4.pass = Symbol();
