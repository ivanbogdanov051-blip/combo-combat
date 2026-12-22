# Combo Combat

A free for all arena fighter for the browser, with 29 weapons, parries, ragdolls, long combos, pets, hats, chat and dances. Works with keyboard and mouse and on phones.

## Play

Double click `start.bat` (needs Node.js), or run `npm start` and open http://localhost:8080.
Opening `index.html` directly does not work, because browsers block modules on `file://`.

To play with others, put this folder on any static host such as GitHub Pages. Everybody who opens the page lands in the same public arena (10 players each, then a new one opens). For a private fight, type a room name under Options, or add `?room=name` to the link.

## IU Arena version

`arena/index.html` is the same game built for IU Arena: one page, `style.css` and one `game.js` without imports. The site version above stays as it is.
Build it with `npm run build:arena` and test it with `npm run test:arena` (needs `npm install` and, once, `npx playwright-core install chromium`). The tests: `tests/arena.test.mjs` (files, the IU launch check, the mouse, real rounds, progress, online play against an imitation of IU rooms), `tests/parity.test.mjs` (the original site and the Arena build side by side in every scene, screenshots in `tests/out/parity`) and `tests/demo.test.mjs` (the video demo).

What is different there:
- Online play goes through IU Arena rooms (up to 8 players) instead of PeerJS, and only after you pick Play online. Until somebody comes, you fight the bots.
- Progress is saved in IU Arena under `progress.v1` instead of the browser, and it is checked (version, types, ranges) when it loads.
- Nobody types: names come from two word lists (tap the name for another one), and chat is a set of ready phrases: pick one, then Send. Words that arrive from other players are only accepted if they are on those lists.
- No room names or share links (IU Arena gives the rooms), no favicon, no background worker, no fullscreen request. The mouse is caught on a click as on the site; if a page refuses that, the mouse turns the camera without it, and resting it at a side edge keeps turning.
- A demo for the IU Arena video, only when `globalThis.IUArenaRecording === true` is set before the start: `js/demo.js`, the script in [IU-VIDEO.md](IU-VIDEO.md), recorded with `npm run record:demo`. It is in both versions and in no menu.
- Coins, purchases and records are kept by each player's own game. IU Arena does not check them on its server yet.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Left click / J | Light attack (L) |
| Right click / K | Heavy attack (H), hold to charge |
| E / L | Kick (K), gets through blocks at half strength |
| F | Hold to block. Stops weapons, takes most out of abilities, and wears down your guard bar |
| Q | Parry. Press it right before any hit to take no damage and stun the attacker. Missing it leaves you open for a moment |
| Shift | Dodge. While stunned: break out (needs both dodge charges) |
| Space | Jump |
| 1 to 5 | Abilities. There are 49, and you can equip five |
| R | Overdrive, when the orange bar is full |
| C | Lock on |
| V | Switch between third person (over the shoulder) and first person. The mouse wheel moves the third person camera closer or further away |
| Enter | Chat. What you say also shows up over your head. You can turn the chat off in the options |
| T | Emotes: 14 gestures and 6 dances. Pick one with its key or a click, T again repeats the last one. Moving stops it |
| B, Esc, Tab | Shop, options, full score list |

On a phone the stick appears under your left thumb. A tap just beside a button still counts, and sliding away from a button turns the camera while it stays pressed. The eye button switches the view, and the two buttons on the left open the chat and the emotes.

## Combos

| Combo | Move |
| --- | --- |
| L L L L | Finisher |
| L L L, then mash L | Blade Flurry, ends in a burst |
| L, then hold L | Piercing Rush * |
| L L, then hold L | Cyclone * |
| L L H (keep H down to fly along) | Skybreaker, then L L L and H in the air |
| L L K | Roundhouse |
| L K | Leg Sweep * |
| K K K, or K K and mash K | Head Hunter, Hundred Kicks * |
| K H | Axe Kick * |
| L L L H, L L L K | Whirlwind *, Tornado Kick * |
| Dodge, then L H or K | Dash Stab, Reaper Dash *, Flying Kick |
| Parry, then L | Riposte |
| L L L L H, L L L L K | Executioner *, Comet Kick |
| H H H, H H K, H H L (L H works like H H) | Earth Splitter *, Breach Kick, Cross Slash * |
| K K K H, K K K K, K K K L (H K works like K K K) | Guillotine *, Flash Kick *, Shadow Cut * |
| K H K, K H H | Scoop Kick *, Grave Breaker * |
| L L H L, L L H K (tap H) | Blade Fountain, Sky Splitter. Both carry you up for an air combo |
| L K K | Windmill * |
| L, hold L, then H | Dragon Tail * |
| L L, hold L, then H | Razor Ring * |
| Jump, L L L L | Falling Moon * |
| Jump, K K | Sky Cyclone |
| Dodge, L, H | Iaido * |
| Dodge, K K | Dragon Flight |
| Parry, L, H | Judgement * |
| Hold Block, then L H or K | Guard Bash, Uprising *, Push Kick |
| Parry, then H or K | Thunder Clap *, Counter Throw * |
| L L K K, L L K L, L L K H | Drill Kick, Boomerang Blade *, Thunder Drop * |
| L L L H H, L L L H K | Hurricane *, Crescent Kick |
| L L L K L, L L L K K | Falling Star *, Cannon Kick * |
| Dodge, H H or H L | Fire Trail *, Thousand Cuts * |
| Jump, H H or H K | Aftershock *, Rebound Kick |
| Jump, K L | Swallow Cut |
| Jump, L L L K | Star Crusher * |
| H H H H | World Breaker * |
| H H L L | Phantom Dance * |

\* learned in the shop. The bar at the bottom always shows what you can press next.

## Finishers

Buy one in the shop under Finishers and equip it. Knock somebody out while you are in Overdrive, and the whole scene plays. Everybody in the arena sees it.

- It uses up the Overdrive, and its damage does not fill the bar again.
- Nobody can hurt you while it runs.
- The shock at the end knocks back and damages everybody in range, and it can knock them out. Run, dodge or parry. A block breaks, but takes most of the damage.
- Watch in the shop shows you any of them on a straw man, for free.

| Finisher | Coins | What happens |
| --- | --- | --- |
| One Finger | 2500 | One flick, a short silence, and they are gone |
| Home Run | 3000 | Point at the sky, pull out a bat and send them exactly there |
| Thousand Fists | 3500 | A storm of punches from you and three copies, then an uppercut |
| Pinball | 4000 | Kicked around like a ball, faster and faster, then a bicycle kick |
| One Cut | 4500 | One draw of the katana, too fast to see. The world goes grey until you sheathe it |
| Knockback Punch | 5000 | Dash back, charge while rocks lift off the floor, and a punch that turns the wind into a sound wave |
| Frozen Tomb | 6000 | A block of ice that bursts when you snap your fingers. Freezes |
| Sky Driver | 6500 | Grab them, spin up into the air and drive them head first into the floor |
| Cyclone Throw | 7000 | Swing them round in a whirlwind and let go |
| Meteor Kick | 8000 | Kick them up, follow, and come down burning |
| Earthbreaker | 9000 | Rock spikes run through the floor |
| Shadow Army | 9500 | Five shadow copies step out and all six of you strike at once |
| Sword Storm | 10500 | Two dozen swords fall in around them, then one giant blade |
| Thunder God | 11000 | Six cuts in a blink, then lightning |
| Star Cannon | 12000 | A ball of light between your hands, fired as a beam across the arena |
| Heaven's Blade | 13000 | A sword of light as long as a house |
| Time Stop | 14500 | Time stands still while you hang thirty knives around them |
| Titan's Hand | 15000 | A stone hand grabs them, turns into a fist and smashes down |
| Black Hole | 16000 | Pulls in everybody around, then bursts |
| Dragon's Wrath | 18000 | A dragon of fire climbs out of the floor, circles the arena and crashes down |
| Supernova | 20000 | A small sun, dropped on the arena |

The scenes use slow motion, hit-stops, a camera that rolls and shakes, shock waves that bend the picture, and rocks that tear out of the floor.

Strong bots have finishers too.

## Style

Open the shop and pick Style, or press Style on the title screen. There are 61 things to wear: 11 skins, 16 hats, 9 for the face, 12 for the back and 13 pets. 42 of them are animated.

- Tap something to try it on for free. Only you see it until you buy it, then everybody does.
- Capes, scarves, ribbons and tails swing with your movement. Wings beat when you run and spread when you jump.
- Pets follow you, sit down when you wait, dance along with emotes and cheer for a knockout.
- A knockout throws your hat off.

Nothing in Style makes you stronger.

## Where things are

- `js/data.js`: every number in the game (weapons, moves, combo tree, abilities, prices)
- `js/anim.js`: attack poses. `js/rig.js`: the character, inverse kinematics, ragdoll
- `js/fighter.js`: what a fighter can do. `js/combat.js`: hits, blocks, parries. `js/abilities.js`: most of the abilities. `js/combos.js`: the effects of the deep combos
- `js/finishers.js`: the finisher engine (timeline, camera, slow motion, rocks) and the first 11 scenes. `js/scenes.js`: the other 10, with their props (bat, stone hand, dragon). Prices and damage are `FINS` in `js/data.js`
- `js/wardrobe.js`: skins, hats, pets and the rest. `js/looks.js`: draws them, with cloth and pet movement
- `js/weapons.js`: the weapon models. `js/steel.js`: the flying swords, knives and blades of abilities and finishers. `js/emotes.js`: gestures and dances. `js/social.js`: chat, speech bubbles and the emote menu
- `js/arena.js`, `js/fx.js`, `js/render.js`: the map, effects, image quality (smoothed edges, soft shading, glow, blur in the distance)
- `js/net.js`: PeerJS multiplayer. `js/net-iu.js`: the same over IU Arena rooms. `js/net-core.js`: the messages both use. `js/save.js`: checks progress, IU Arena storage. `js/safe.js`: names and chat phrases for the Arena version. `js/demo.js` and `js/seed.js`: the video demo. `js/bots.js`: computer fighters. Their level decides their health, damage, reactions and gear (`BOT` in `js/data.js`)

- `scripts/build-arena.mjs`: builds `arena/`. `scripts/record-demo.mjs`: records the demo frames. `tests/`: the tests for the Arena build (`all.mjs` runs them, `serve.mjs` is their local server)

Progress is saved in the browser (in IU Arena, by IU Arena).
