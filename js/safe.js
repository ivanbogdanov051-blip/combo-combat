// Words other players can see. In the IU Arena build nobody types free text: names are made from two lists
// and chat is a set of ready phrases, and anything else that arrives over the network is replaced.
import { pick } from './core.js';

export const NAME_A = ['Swift', 'Brave', 'Iron', 'Silent', 'Lucky', 'Mighty', 'Clever', 'Golden', 'Wild', 'Storm', 'Frost', 'Shadow', 'Blazing', 'Thunder', 'Steel', 'Crimson', 'Silver', 'Bold', 'Rapid', 'Noble', 'Mystic', 'Cosmic', 'Jade', 'Amber'];
export const NAME_B = ['Fox', 'Wolf', 'Hawk', 'Tiger', 'Bear', 'Falcon', 'Panda', 'Otter', 'Lynx', 'Dragon', 'Comet', 'Knight', 'Ninja', 'Ranger', 'Golem', 'Phoenix', 'Raven', 'Shark', 'Badger', 'Owl', 'Rhino', 'Yeti', 'Samurai', 'Wizard'];
export const makeName = () => pick(NAME_A) + ' ' + pick(NAME_B);
export const validName = n => { if (typeof n !== 'string') return false; const [a, b, c] = n.split(' '); return c === undefined && NAME_A.includes(a) && NAME_B.includes(b); };

// computer fighters
export const BOT_NAMES = ['Brakk', 'Vexa', 'Ironjaw', 'Nyx', 'Kessel', 'Mako', 'Rook', 'Sable', 'Grit', 'Ozzo', 'Talon', 'Hexa', 'Dune', 'Crag', 'Pyra', 'Zuko', 'Bolt', 'Wren', 'Goro', 'Lynx'];
export const BOT_LINES = {
  win: ['gg', 'Too slow', 'Next one', 'That was fun', 'Back to the wall with you', 'Nice try'],
  lose: ['Ouch', 'Good one', 'Rematch', 'How did you do that?', 'I was not ready', 'Well played'],
  hi: ['Hi', 'Hello', 'Hey there', 'Hi. Now fight'], gg: ['gg', 'gg wp'], ask: ['No idea', 'Maybe', 'Win, then I will tell you'],
};

// what a player can say in the Arena build. Keys 1 to 0 pick the first ten while the list is open
export const PHRASES = ['Hi', 'gg', 'Good one', 'Well played', 'Nice try', 'Rematch?', 'That was fun', 'Thanks', 'Sorry', 'Wow', 'Watch this', 'Follow me', 'Help', 'One more?', 'Bye'];
const SAFE = new Set([...PHRASES, ...Object.values(BOT_LINES).flat()]);
export const safeLine = t => typeof t === 'string' && SAFE.has(t);
// a name that arrived from another player: only names this build could have made
export const safeName = (n, bot) => validName(n) || bot && BOT_NAMES.includes(n) ? n : bot ? 'Bot' : 'Fighter';
