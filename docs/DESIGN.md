# Musket & Crown — Design Document

A personal, offline, mobile-first strategy game set in Europe from 1740.
Inspirations: *The Ancient Art of War* (live battles, unit triangle), *Fantasy Empires* (conquest),
*Stronghold* (economy, popularity), *Civil War 1862* (the fallen stay on the field).

Every number here is the value in the code today. Edit this file freely to propose changes.

---

## 1. Pillars

1. **One more season.** Short turns, and a real decision every season.
2. **Battles you watch and steer.** Every fight involving you plays out live, with masses of figures.
3. **Rivals that remember and evolve.**
4. **Pocket-sized.** One file, works offline, fits a phone held in one hand.

Out of scope, by decision: sieges lasting several seasons, and naval or colonial layers.

---

## 2. Nations (you choose which one to play)

| Nation | Map colour | Uniform | Ruler (portrait) | Generals |
|---|---|---|---|---|
| Prussia | Dark blue | Prussian blue, buff facings | Frederick II, King in Prussia | Schwerin, Zieten, Seydlitz, Keith, Leopold of Dessau |
| Britain | Red | Red coat, blue facings | George II, King of Great Britain | Cumberland, Ligonier, Wolfe, Granby, Stair |
| France | Light blue | Light blue, red facings | Louis XV, King of France | Saxe, Belle-Isle, Broglie, Soubise, Chevert |
| Austria | Grey | White-grey, red facings | Maria Theresa, Queen of Hungary and Bohemia | Daun, Browne, Laudon, Lacy, Khevenhüller |
| Russia | Green | Green, red facings | Elizabeth, Empress of All the Russias | Saltykov, Apraksin, Fermor, Rumyantsev, Münnich |
| Sweden | Gold with blue borders | Blue, yellow facings | Frederick I, King of Sweden | Lewenhaupt, Buddenbrock, Ehrensvärd, Lantingshausen, Hamilton |
| Free cities | Brown | City guard, brown | none | none |

- **Austria's name**: "Austria-Hungary" as a name dates from 1867. In 1740 this was the Habsburg Monarchy, so the game calls it
  **Austria** and gives its ruler her real titles, including Queen of Hungary.
- **Portraits** use painted images of the six monarchs. The frame colour follows your relations with them; the original code-drawn SVG portraits remain as an export and fallback.

---

## 3. The campaign map

- **A new map every campaign**: about 100 irregular provinces on a 14×16 board. Where each nation starts is shuffled too.
- **Province size** (small / middling / large) sets how much it pays.
- **Terrain**:
  - plains: 1.2 gold × size;
  - forest: 0.8 × size, +20% defence;
  - hills: 1.0 × size, +30% defence;
  - lakes: impassable.
- **Two rivers**:
  - entering a river province ends the army's move;
  - defenders there get +25%;
  - the province earns +1 gold, and a farm on it +2.
- **12 villages**: +3 gold, room for 4 people, faster growth. You can **grow a village into a town** for 60 gold: +7 gold, room for 8, it raises militia and infantry, and it has a garrison of 2 militia.
- **6 free cities**: Danzig, Hamburg, Nuremberg, Lübeck, Bremen, Augsburg. See §7.
- **Movement**: one province per season; cavalry-only armies move two. You can split an army in half as it marches.
- **War first**: you must **declare war** before marching into any crown's land or a free city.
- **Map zoom** button for small screens. Province names appear on the map when it's large enough (zoomed in on a phone, always on a wide screen).
- **Army markers** use shaded, raised national plinths and miniature painted infantry, cavalry or gun figures, with a cast shadow and a readable troop count.

---

## 4. Economy: money and people

One resource, **gold**, plus **people** (needed to recruit) and **popularity**.

| Building | Cost | Where | Purpose |
|---|---|---|---|
| Farm | 20 | plains | feeds 3 people per level; 2 gold, +2 by a river |
| Sawmill | 20 | forest | all building 10% cheaper per level, 30% at most; 1 gold |
| Iron mine | 30 | hills | troops and guns 10% cheaper per level, 30% at most; 2 gold |
| Market | 45 | plains, hills | the gold building: 3 + size, and boosts trade roads |
| Houses | 20 | plains, forest | room for 6 people; raise civilian militia |
| Church | 50 | plains, hills | lifts popularity: 8, then 5, 3, 2… (20 at most) |
| Barracks | 55 | any land | line infantry; level 2 unlocks dragoons |
| Cannon foundry | 80 | plains, hills | field guns; level 2 unlocks howitzers |
| Wooden fort | 35 | any land | palisade + 1 gun, defence ×1.3 |
| Stone star fort | 90 | any land | bastions + 2 guns, defence ×1.6 |
| Capital | none | none | +8 gold, room for 12, walls + 3 militia + 1 gun |

Every land holds up to three buildings, all different, beside its capital, village, town or city. Each further
building in the same land costs one more time its price, and one project runs per land at a time.

- **Taxes**: gold per person (0 / .3 / .55 / .85) and where popularity settles (+20 / +10 / 0 / −20).
- **Pay**: every unit costs pay each season (see §5).
- **Empty treasury**: −6 popularity. Hussars leave first, then 8% of soldiers desert.
- **Population growth**:
  - popularity 60+: +2 people per season;
  - popularity 40+: +1;
  - villages and towns add +1 more;
  - below 25 the population shrinks.
- **Revolt**: below 20 popularity it may happen, more likely the lower it is: the province farthest from your capital leaves.

---

## 5. Armies

| Unit | Cost | Pay | Raised at | Strength | Good against |
|---|---|---|---|---|---|
| Militia | 3 gold + 1 person + 2 popularity | .15 | houses, capital, town, village, city | 1.8 | nothing (cheap filler) |
| Line infantry | 10 + 1 | .3 | capital, barracks, town | 3 | horse, militia |
| Dragoons | 20 + 1 | .5 | level 2 barracks | 4 | guns, howitzers |
| Russian hussars | 30 | 1 | hired (mercenaries) | 4.5 | guns, howitzers |
| Field guns | 26 + 1 | .5 | foundry | 4 | infantry |
| Howitzers | 32 + 1 | .6 | level 2 foundry | 3.5 | walls, massed troops |

**Generals**:
- **Appointing**: any army standing in your land can be given a named general for 60 gold. Each nation has five.
- **Experience**: a general gains experience with every victory, up to level 5.
- **In battle**:
  - he rallies units within 150 + 10 per level;
  - units near him fight 4% better per level.
- **Death**: he can be killed. His army then loses 25 morale in battle, and he is gone for good.
- **Without a general**: an army is led by a **colonel**, who has a smaller, weaker aura.

---

## 6. Live battles

### The field
- **Camera**: low-angle view. The enemy's side recedes; figures stand upright and shrink with distance.
- **Following**: the camera follows the fighting and zooms in as the lines close.
- **Pace**: infantry base speed is 3.2 paces per simulation second, modified by formation and fatigue; cavalry base charge speed is 12. Guns are dragged forward at 4, howitzers at 6.
- **Terrain**:
  - open ground: no bonus for either side;
  - forest: either side takes 20% fewer hits while its formation anchor occupies a marked grove;
  - hills: either side takes 15% fewer hits while occupying the raised ellipse;
  - river: a band across the field; troops wade at 45% speed.
- **Walls**:

  | Fortification | Cover (share of hits taken) | Wall strength |
  |---|---|---|
  | Stone star fort | 0.6 | 100 |
  | Wooden fort | 0.8 | 60 |
  | City walls | 0.85 | 100 |

  - A roundshot hit costs a wall 2.5; a howitzer shell costs 30 and can damage nearby wall guns.
  - Breaches show on the wall, and cover shrinks as the wall falls.
- **Damage**: shaded cannon and shell craters have raised rims, debris and cracks. Destroyed guns leave a broken barrel, separated wheels and splintered carriage. Shells open wall gaps with painted masonry rubble. Painted fallen infantry, horses and hussars stay where they fell. Partial hits on guns remove visible crew figures and leave crew casualties. Casualties show a brief blood spray, a wound during the fall, and lasting blood beneath and on the body. Shell-thrown figures shed droplets along their flight and on landing. Droplets follow gravity, freeze during pause, and are capped at 320 (120 in reduced-detail mode).
- **Ground art**: painted oak and pine cutouts stand above cast shadows along the field and forest edges. The road has worn wheel ruts and small stones. The river has contrasting banks, ripples, reeds and a shallow crossing. Hills have slope shading and contours; their gameplay elevation is still abstract. Timber cottages and stone townhouses replace the simple roof blocks inside forts and walled cities; nearby shell strikes swap in ruined building paintings.
- **Smoke**: individual shots and whole volleys leave layered, drifting smoke that lingers for 6–10 seconds; guns leave heavy banks that last 9–13 seconds. The renderer reduces smoke detail when measured frame time falls below 30 fps.
- **Painted motion**: infantry and militia alternate standing and marching poses; dragoons and hussars alternate standing and galloping poses. Regular infantry also have separate firing, reloading, bayonet and fleeing paintings. Horse-drawn howitzer wagons appear while limbered, with a deployed howitzer painting when ready. Officers, Prussian colour-bearers, mounted generals and aides have distinct painted figures. Flags wave, drummers carry a larger, more visible hip drum, and moving figures bob subtly. Full walk and gallop cycles remain a later art pass.
- **Defences**: wooden stakes have pointed tips, grain, a brace and ditch; star forts show stone courses and crenellations; city walls have masonry joints and battlements. Rampart guns and stores add detail. A **View fort** battle control frames the complete defence, while **Follow** returns to the armies.
- **Moving artillery**: field-gun and howitzer wheels rotate with distance travelled, the carriage bounces and tilts slightly, and surviving crew take alternating steps. Wheels stop when the gun stops; crew reload gestures appear only while stationary.

### Who is on the field
- **Scale**: up to about 650 figures a side (scaled down for very large armies).
- **Infantry**: 18 figures per unit, about 35 real men per figure.
  - Up to 8 battalions in two lines, paired into regiments ("2nd Regiment, I Bn").
  - Each battalion has an **officer**, a **colour-bearer**, and a **drummer**. Painted infantry figures carry a sash, standard, or drum to distinguish these roles.
  - Lose the officer: −12 morale, and the unit fights at 86% instead of 110%.
  - Lose the colours: −15 morale. Lose the drummer: −5.
- **Militia**: 9 figures per unit, civilian brown coats with a sash in the nation's colour. Their volley effectiveness is 38% of regulars, their fighting weight is half, and they lose morale 1.5× as fast.
- **Horse**: dragoons (8 figures per unit) and hussars (7) in squadrons on the flanks, each with an officer and a standard.
- **Field guns**: one gun per unit, with 6 crew. Roundshot at long range; canister up close, capped at about 5 casualties a blast.
- **Howitzers**: they travel **limbered on a wagon** and must **unlimber for 5 seconds** before firing.
  - Moving again takes 3 seconds to limber up.
  - Shells arc high, burst in a radius of 17 and **ignore wall cover**.
- **General**: a larger painted mounted figure with a gold sash. Two mounted aides ride beside him. He rides just behind the centre of the foot, and the camera keeps him in view.

### Line tactics
- Each battalion picks the enemy battalion opposite it and advances straight at it, drifting sideways only a little.
- **Dressing the line**: a battalion that gets ahead of its neighbours in the same line slows down; one that falls behind speeds up.
- It halts within its own musket range, closes further as the battle continues, and fires **rolling volleys by rank**: front rank, second, third, then the front rank again.
- The **second line is a reserve**: a battalion can't fire through friendly troops standing in front of it.
- After 90 seconds, or at 45 paces, the line closes with the bayonet.
- **Computer-controlled defenders** hold until 12 seconds in, then advance to meet the attack, if they have horse or guns and no walls. When you defend, the orders are yours.

### Targets, movement and your orders
- **At the start** your whole army stands in place and waits for orders (Stand / Wait). Standing troops still fire at enemies in range and fight back if attacked. The computer's side acts on its own.
- **Camera**: pinch or mouse wheel to zoom (×1 to ×4), drag to pan, the + and − buttons, and Follow to return to the automatic camera.
- **Commanding**:
  - Tap your units to select one or several (tap again to drop one), or use the Select row: All foot, All horse, All guns, Everyone.
  - Orders apply to everything selected. A selected group moved with Move to… or by dragging keeps its relative positions.
  - Tap an enemy to send the selection against it. Choose Move to… and tap a destination, or drag a unit to move; units hold the spot when they arrive. An ordinary tap on empty ground or outside the command controls clears selection and cancels a pending Move to… choice without changing existing orders.
  - With nothing selected, the Foot, Horse and Guns rows command whole groups.
- **Orders**:

  | Group | Orders |
  |---|---|
  | Foot | Stand (default), Fire when ready (hold position and fire at clear targets in range after forming and reloading), Advance, Hold the line, Dig in (8 seconds of digging, then 35% fewer hits), Charge (bayonets), Flank (march around the side, then attack) |
  | Horse | Wait (default), Charge, Shoot (dragoons carbines at 80 paces, hussars pistols at 45), Flank (ride around wide, then charge), Wait |
  | Guns | Bombard, Counter-battery (aim at enemy guns), Target the walls |
  | All | Retreat |

- **Automatic behaviour**:
  - Units pick targets by the preference table in the code: horse goes for guns, guns for infantry, infantry for horse.
  - Infantry fixes bayonets under 60 paces.
  - Infantry storms enemy guns within 95 paces.
  - Infantry halts and fires 30% faster when horse charges it.
- **Flanks**: attacks from the side hit 1.5× and from the rear 2×, with the same multiplier on morale shock.
- **Fatigue** (0–100):
  - Marching adds 1.2 per second, a bayonet charge 4, galloping 6, melee 10, and each volley +2.
  - Resting removes 3 per second.
  - Every point costs 0.4% of fighting efficiency and 0.3% of speed.

### Morale and the end
- **Casualties**: each costs about 120 ÷ unit size in morale.
- **Wavering**: below 30 a unit fights at 60%.
- **Breaking**: below 8 it runs. It rallies above 45, helped by its flag, its drum and its general.
- **Rout**: an army whose steady strength drops below 35% routs.
- **Time limit**: after 240 simulation seconds, the army retaining the larger fraction of its original steady strength holds the field; ties favour defenders.

### Historical balance (before the 15 October fixes)

These older samples describe an earlier rule set and are retained as history. Use [the current sweep](GRAPHICS_GAMEPLAY_SWEEP.md) for present diagnostics. The militia “equal gold” label below reflected an older price.

60 battles per matchup, October 2026. Even matchups were also run for 120 battles each; those longer results appear in parentheses. The largest even matchup was sampled 360 more times and gave 58%.

| Matchup | Attacker wins |
|---|---|
| 8 infantry vs 4 dragoons | 100% |
| 4 dragoons vs 3 guns | 80% |
| 3 guns vs 6 infantry | 100% |
| 6 infantry vs 6 infantry | 53% (54% in 120) |
| 8 infantry vs 6 | 100% |
| 6 infantry + 2 dragoons each, plain | 48% (43% in a final 120) |
| 10 infantry + 2 dragoons + 2 guns each, plain | 63% (62% in 120; 58% in a further 360) |
| 6 infantry vs 12 militia at equal gold cost | 95% |
| 6 infantry + 2 dragoons each, attacking horse flanks | 65% (68% in 120) |
| Equal infantry, attacker led by a level-4 general | 88% |
| 8 infantry + 2 field guns vs a stone fort | 55% |
| 8 infantry + 2 howitzers, target walls, vs a stone fort | 100% |
| 8 infantry + 2 guns vs a wooden fort | 100% |
| 8 infantry + 1 dragoon + 1 gun vs a free city | 100% |

---

## 7. Diplomacy

| Treaty | Effect |
|---|---|
| Non-aggression pact | Armies can't enter each other's land |
| **Cease-fire** | Stops a war for 4 or 8 seasons. If no peace is signed by then, the war resumes |
| Peace | Ends a war |
| Alliance | Allies may join each other's wars. Refusing a call to arms ends the alliance |
| Protectorate | A beaten crown keeps its land and army, pays a quarter of its income and follows its protector to war, who must defend it. Either side can end it by force |
| Trade pact | Opens a caravan road between capitals. It pays 3 + markets (up to 3) + road length ÷ 2 (up to 3) gold each season. An enemy army on the road stops it |

- **Other actions**: talks (gold, border land and a treaty in one deal), gift 25 gold, demand tribute, demand or offer surrender, declare war.
- **Rules**:
  - One envoy per court per season. Repeated envoys and gifts do less each time.
  - A crown that breaks a treaty must wait one season before it can fight; its guests are sent home first.
  - Breaking any treaty (cease-fire included) is a betrayal: −50 with the victim, −10 with everyone else, and it's remembered.

**City states** (free cities; see version 1.10.0 below for how they think):
- **Goodwill** (0–100): a gift gives +15. At 40 (10 more for each city you already protect) you can take a city under **protection**. A neglected city leaves.
  - It pays you 3 gold per season.
  - Others can't attack it without being at war with you.
- **War**: declare war on a city to storm it.
  - Its garrison starts with 3 battalions, 3 militia and a gun behind city walls, and grows.
  - Plunder: 40 gold. Other cities lose 20 goodwill toward you.

---

## 8. Rival AI: the brain

1. **Doctrine**: Militarist, Merchant, Fortifier or Diplomat. Doctrines that did well before get picked more often.
2. **Genome**: five instincts (aggression, war spending, fortifying, expansion, commerce).
3. **Evolution**: the best 12 brains survive each campaign and breed mutated offspring.
   The pool ships pre-trained by 120 self-play campaigns on this map and economy.
4. **Memory of you**: your favourite troops (they counter them), how early you strike (they fortify),
   and treaty trust (they refuse your pacts or strike first).

**Also**:
- The AI declares war on free cities before storming them.
- It courts cities with gifts.
- It appoints generals, grows villages into towns and builds howitzers when its enemies have forts.

**Difficulty** (measured with an AI in your seat, after 120 seasons):

| | Cadet | Colonel | Field Marshal |
|---|---|---|---|
| Rival income | ×0.75 | ×1 | ×1.25 |
| Earliest rival war | season 16 | season 6 | season 3 |
| Brain | raw | evolving | champion |
| Your survival (100 simulations each) | 93% | 62% | 43% |
| Your average land rank (of 6) | 2.66 | 3.42 | 4.27 |

The last three rows were measured before version 1.9.0, which made rivals much more warlike.

---

## 9. Homepage, settings and sound

- **Art files**: painted monarchs, title scene, battlefield ground, and transparent unit figures sit in `assets/realistic/`; older figure exports, map icons and previews sit elsewhere in `assets/` (see `assets/README.md`).
- **Homepage**: over a painted dusk battle scene with a dark area for the menu.
  - Continue.
  - New campaign: choose your nation and a difficulty.
  - Practice battle.
  - Settings.
  - How to play.
- **Settings**: watch every battle / only your attacks / resolve instantly; battle speed ×1 / ×2 / ×4; sound on or off; separate music and battle sound levels; hear an effects sample; erase rival memory.
- **Sound**: all synthesised, so it works offline.
  - Music: distinct original home, campaign and battle fife phrases, four-chord progressions, bass pulse, strings, brass harmony and marching drums. The battle score uses a D-minor march at about 115 beats/minute. Recent shots, volleys and explosions build string motion and brass accents; intensity eases over five seconds without firing. Fife phrases leave space during heavy combat. Mode changes fade the music bus between phrases.
  - Battle drums: a deeper membrane tone falls from 138 to 62 Hz, supported by a wooden body tone and restrained snare noise. Moving drummers and rally rolls share the score's beat clock; music snares step back while live drummers play. Rally rolls add a short pickup. Live drums remain on the Battle sounds volume control, so muting Music does not mute troops. Pause and battle completion stop field drums and leave quiet harmony; drummer loss removes the live cadence.
  - Mixing: volleys, cannons and explosions briefly lower the music through a separate gain stage, preserving the Music slider setting. Combat timing is unchanged. Audio uses the audio clock, so changing battle speed does not detune or speed up the score.
  - Effects: layered cannon crack, low rumble and echo with distance adjustment; rolling musket volleys; shell whistle and burst; sabre clash, horse hooves and neigh, commands, bugle, moving battalion drummer, subtle wounded voice and distant ambience. The compressor, separate volume controls and event throttles keep crowded battles in range.

---

## 10. Tech

- **Build**: `python3 build.py` assembles
  - `game/shell.html` (markup and styles),
  - `game/script.js` (campaign, AI, drawing),
  - `game/battle.js` (battle simulation),
  - `game/sound.part.js`, and
  - `game/brains.json`

  into `game/musket-crown.html` and `offline/index.html`.
- **Campaign tests**: `node tools/sim.js check 40 normal` (set `TURNS=` to change the season limit).
- **Brain training**: `node tools/sim.js train 120 normal`.
- **Battle balance**: `node tools/battletune.js 60`.
- **Straight to a battle**: open the game with `#practice` at the end of the address to jump into a practice battle.

---

## 11. Decisions log

- Defender's edge in even fights on open ground: **removed** (now about 50/50). Terrain, rivers, forts and digging in still favour the defender.
- Province names on the map: **yes**.
- Generals with traits: **no**.

## 12. Open questions

- Recorded instrumental music remains a possible future direction; the current score is entirely synthesised for offline play.

## Battle update (1 October) — measured with `node tools/battletune.js 30`

| Matchup | Attacker wins |
|---|---|
| 6 infantry vs 6 infantry | 70% (30 battles; earlier runs 40–57%) |
| 6 infantry + 2 dragoons each, plain | 53% |
| Same, attacking horse flanks | 80% |
| 10 infantry + 2 dragoons + 2 guns each | 57% |
| 3 guns vs 6 infantry | 100% |
| 6 infantry vs 12 militia (equal cost) | 100% |
| 8 infantry + 2 guns vs stone star fort | 30% |
| 8 infantry + 2 howitzers vs stone star fort | 100% |
| 8 infantry + 2 guns vs wooden fort | 100% |
| 8 infantry + 1 dragoon + 1 gun vs free city | 13% (bring guns or howitzers) |

Gun ranges: field guns 200, canister 85, howitzers 240 (field 400 × 620). Walls are sections: roundshot does 1.2 to stone, 1.8 to city walls and 3 to timber; a shell does 12; each section has 30 (timber 18). Troops cross only through a breach.

Difficulty after retraining (40 campaigns each, AI in your seat, 120 seasons): Cadet 90% survival, Colonel 73%, Field Marshal 43%.


## Measured battle pace — 4 October 2026

Normal live play advances 0.75 simulation seconds per real second. Infantry moves at 3.2 and cavalry at 12; infantry/field-gun/howitzer reloads are 6.4/9.5/9 seconds. Melee lethality is 0.28. This gives formations and firing cycles more time to read. Pause allows tactical orders; half speed offers additional planning time. Sound and transient effects stop advancing with the paused battle.

Small unseeded 12-trial matchup samples yielded roughly 1½–2⅓ real minutes for matched infantry and combined armies at normal speed; sieges take longer. This is a pacing observation, not a guaranteed match duration or comprehensive balance claim. Music runs more slowly, varies by phrase and briefly recedes during major gun reports.


## Tactical readability and reliability — 5 October 2026

This section supersedes older battle numbers above: howitzer reload 11.5 seconds, wall damage 8, wall-gun collateral radius 25.5. Militia in defensive forest/fort positions or dug in takes 20% less hit probability. Infantry battalion rows use 52-unit separation; cavalry is limited to eight columns.

Instant resolution and watched battles share the live simulation; manual player commands remain a meaningful difference. Completion always resolves the 600-second deadline and retreat. Abandoned guns no longer count as combat strength. Rally nearby restores 18 morale within 150 units of a living commander, once per 60 simulation seconds. Guided practice introduces selection, advancing, pausing and flanking. Further human balance and phone-speaker evaluation remain unverified.


## Contextual help, battle explanations and recovery — 8 October 2026

This section supersedes older capital-loss and opening-flow descriptions.

- The campaign remains freeform: no ambition system or scripted opening was added. Dismissible help appears for army movement, recruiting sites, and foreign lands/Diplomacy. Settings can disable or re-enable it. How to play remains available, but no longer interrupts every new campaign.
- Continue includes season-one campaigns and preserves their actions. The automatic home-screen preview is not treated as a started campaign. Older v4 saves remain supported.
- Choose an opening doctrine with any crown: Combined arms (4 infantry, 1 dragoon, 1 militia; 120 gold), Cavalry column (3 dragoons; 125 gold), or Gun train (4 infantry, 1 militia, 2 field guns; 88 gold). Cadet still adds 60 gold. These trade starting troops against treasury at ordinary recruitment costs. There are no permanent nation stat buffs or general traits. Adding foot/guns to a cavalry army reduces its remaining movement allowance.
- Each crown gets one capital-recovery opportunity if a safe owned province remains. The captured capital becomes an occupied town and the conqueror takes half the treasury. A temporary court in remaining territory grants +8 income, 12 population capacity, and capital recruitment. The crown keeps its other land and armies and has three full subsequent seasons to retake its original capital. The loss season does not decrement the timer. Recapture restores the capital; expiry, loss of the final province, or a second capital loss eliminates the crown. The rule applies to rivals as well as the player. The temporary court can relocate if its province falls. Recovery is saved and its remaining deadline is always visible.
- Armies receive persistent names and service records; splits begin a new detachment record. General records track battles, victories, successful defences, retreats survived and death/return to court. The Chronicle retains records and recent battle explanations. Legacy victories are not invented; existing general experience stays intact.
- Diplomacy records actual declarations, betrayals, peace and trade agreements. Betrayals by the player are also remembered across campaigns and shown in Council. Rival learning details remain available under a disclosure.
- Battle feedback explains blocked firing lines, formation deployment, fatigue, morale, crew losses, wall obstruction and river movement. Reports distinguish the actual end trigger from observed turning points, including officer/colour/general losses and damaging flank attacks. Instant and watched battles collect the same evidence. No counterfactual victory claims are generated.
- Pause/Resume and Rally stay outside the scrolling command panel. More orders reveals advanced commands. Selected formations are outlined above smoke, with marked destinations and targets. A new order replaces the old target/destination. Status refreshes preserve command buttons instead of rebuilding them while a player is trying to tap.

Validation: `node tools/engagement_check.js` covers season-one resume, context help, mounted movement after recruitment, recovery expiry/recapture/relocation/save-load, persistent histories, recorded battle evidence, legacy saves and order replacement. Existing battle/startup/projection checks and short campaign simulations are also run. Human enjoyment, long-campaign balance and physical-phone performance still need playtesting.

## Battle movement, musicians and casualties — 8 October 2026

- Foot spacing is now 9.4–10.4 across a line, 9.4 in a column and 12 between ranks. Horse uses 15 across and 18 between ranks. Open-field deployment normally uses at most three battalions per row. Oversized formations use deeper ranks within their assigned lane; row distances account for their depth (minimum 56). Original firing cohorts are retained, so deeper visual ranks do not silently lose musket fire. Officers, colours and drummers stand clear of the ranks. Foot and mounted sprites use smaller, consistent scales. Bounded friendly personal-space corrections reduce merging during formation changes; close combat and very large armies can still partly obscure figures.
- Individual stride phases advance with distance travelled. Soldiers ease into their positions; melee uses continuous small movement instead of fresh random jitter every tick. Rendering interpolates the fixed simulation positions, while pause displays a stable current position. Combat orders, fixed-step timing and battle pace remain shared by watched and instant resolution.
- Living drummers recover 0.8 morale/second for their own formation (previously 0.5). **Drum rally**, on selected foot formations, adds 2 morale/second for 8 simulation seconds, capped at 100 morale, and has a 45-second cooldown. The formation halts and ceases fire, then resumes its prior orders. It cannot start while routing, broken, in melee or within 28 units of an enemy. An enemy closing within that distance interrupts the rally. Losing the drummer stops the effect and passive drum recovery, with a visible explanation and −5 morale shock. AI formations can use the same action below 55 morale. The existing commander's instant Rally nearby is separate.
- Rallying drummers have a faster stick animation, a distinct drum roll, expanding gold pulses and an on-field label. The contextual button shows active/cooldown/lost states. Multi-selection advice is deduplicated and critical combat advice precedes passive drummer help.
- Human and mounted casualties retain their upright figure during an 0.85-second fall, blending into a persistent fallen sprite on landing. Shell casualties and crew killed with an exploding gun use a 1.15-second outward trajectory and airborne arc, followed by landing dust. Effects are depth-sorted with troops and terrain, stop advancing during pause, and are bounded in number. Missing corpse art has a simple fallback. Visual scatter and animation do not postpone damage or morale loss.

Validation: all eight automated checks, including `tools/battle_feel_check.js` for recovery amount, cooldown, action cost, unsafe activation, drummer loss, gradual separation, moving sprite rendering, source propagation and casualty lifecycle. Browser practice checks cover 390×844 and desktop layouts, live movement, combat casualties and drummer controls. A 2,454-figure, 120-tick simulation sample averaged about 8ms per tick on the development machine; this excludes rendering and is not a phone performance claim. Physical-device performance, speaker quality and human assessment of battle feel remain unverified.

## Battle reactions and formation commands — 8 October 2026

- Hits record their direction and trigger a short body recoil and wound flash, including the opening of a fatal fall. Foot charges articulate the legs beneath the bayonet pose, with stronger stride, body lean and bounce; mounted charges also lean and bounce with the gallop.
- Form line and March column preserve the current order and destination while figures walk into their assigned places. With Hold position, the battalion anchor stays still; Advance continues after forming. Selected formations show destination slots and forming progress. Live drummers play during deployment. Fire waits at least 2.6 simulation seconds and until 90% of surviving figures are within four field units of their assigned places. Close combat interrupts the deployment state.
- Fire when ready explicitly selects line formation, clears movement orders and holds position. It chooses an unobstructed enemy in musket range when available, respects reload time and friendly masking, and never advances or automatically storms a nearby gun.
- Empty-ground and outside taps clear selection. Move to… explicitly arms destination placement; dragging formations still works. Buttons, tactical pause, zoom and the command panel do not cancel selection.

Validation: simulation checks for gradual formation changes, completed deployment, firing/range/reload/masking gates and directional hits; renderer checks for hit flinch and articulated charging; audio checks for formation drumming; interaction checks for empty-ground/outside deselection and explicit movement. Browser checks cover desktop and 390×844 touch layouts, column-to-line commands, pause, charging and selection cancellation.

## Fixed bayonets — 8 October 2026

- Select infantry or militia and use **Fix bayonets**. The battalion forms a line and holds position for three simulation seconds without firing. A countdown, hand/blade animation and ready stance show progress. Bayonets remain fixed through later movement, formation and fire orders; a queued Charge starts after preparation finishes.
- Fixed bayonets multiply infantry melee hit probability by 1.25. A settled line with morale at least 30, no movement destination, and Stand / Hold / Fire when ready / Dig in orders takes 40% fewer frontal cavalry melee hits. This protection is lost while moving, forming, wavering, routing or attacked from a flank/rear. It is a line defence, not an infantry square.
- Preparation cannot begin during melee, routing, Drum rally, within 28 field units of an enemy, or after battle completion. An enemy closing inside 28 or a rout interrupts incomplete preparation. AI infantry use the same preparation before charges or when cavalry is approaching.
- Checks cover preparation duration and cost, unsafe activation, duplicates, interruption, queued charges, persistent melee bonus, frontal-only protection and loss of brace eligibility. Infantry/militia rendering and the live command/countdown/ready transition are checked.

## Small-arms firing ranges — 8 October 2026

| Troops | Previous range | Current range |
|---|---:|---:|
| Line infantry | 115 | 130 |
| Militia | 115 | 105 |
| Dragoons | 75 | 80 |

These are game paces, chosen to distinguish battlefield roles. One per-type range function controls actual firing, distance-based accuracy, approach/holding distances, column-to-line deployment, Fire when ready targeting and out-of-range advice. Selected troops show their range. Hussar pistols stay at 45, field guns at 200 and howitzers at 240. Reload times and base damage are unchanged.

Validation: exact/inside/outside firing boundaries for both sides; approach into each unit's firing range; infantry outranging militia; Fire when ready choosing an available in-range target; range advice and unchanged artillery/hussar values. Existing orders, bayonets, campaign integration, startup and battle completion checks pass.


## Campaign development, intelligence and battle control — 8 October 2026

- Recruitment is paid up front (gold and one person; militia also costs 2 popularity). Militia take 1 season; line infantry 2; dragoons and field guns 3; howitzers 4. Training runs in parallel, joins the army at the recruiting province, and begins upkeep on arrival. Hired hussars remain immediate. Enemy occupation delays arrival; capture destroys training immediately, even if recaptured. Rival recruitment follows the same timing.
- Construction takes 1 season for farms, sawmills, houses and wooden forts; 2 for mines, markets, churches and barracks; 3 for foundries and stone forts. One project per province. Existing buildings remain active during upgrades. Capture or revolt loses unfinished work without a refund; occupied sites wait to complete. Progress bars in Orders and Realm expose elapsed/total seasons and percentage, with accessible progress semantics.
- Level 2 barracks unlock dragoons, never artillery. Basic foundries cast field guns; level 2 unlocks howitzers. Level 2 upgrades take 2 seasons and cost 65% of the base cost rounded up (36 gold for barracks, 52 for foundries). Economic upgrades add 50% building income; housing capacity and church popularity double. Villages become towns for 60 gold over 2 seasons; wooden forts become stone forts for 65 gold over 3 seasons. Stone forts have no further upgrade. Existing v4 buildings default to level 1 and existing armies remain intact.
- Orders and Realm explain cannon recruitment and offer a direct shortcut to a foundry, its construction site, or suitable empty owned land. A field gun costs 26 gold and one person, with 3 seasons of training.
- Built roads coexist with buildings, cost 20 gold, and take 1 season. A move between adjacent completed road provinces costs 0.5 movement points, giving foot/gun armies up to 2 and mounted armies up to 4 such moves each season. Combat costs 1 and ends movement; rivers still end movement. Only completed roads affect travel. Roads are visible on the map. Caravan trade paths remain a separate system and do not require road construction.
- Before a player attack, Cancel attack preserves troops at their starting province and ends movement, including when a detachment was selected. When attacked, a field army can withdraw to an empty friendly adjacent province other than the attacker's origin. It loses no troops but surrenders the province and garrison. No retreat is offered without a safe destination. Battle settings do not bypass this decision; headless simulations continue automatically.
- Enemy map counters and diplomacy no longer disclose exact strengths. A spy mission against a selected foreign army costs 20 gold, with 75% success and one attempt per army per season. Capture provides no new report, loses the payment and reduces bilateral relations by 15. Successful intelligence is a saved snapshot of composition, strength, province and season; it never silently updates with reinforcements and is marked outdated after 2 seasons. Diplomacy provides army scouting shortcuts. AI's existing strategic evaluation retains full information.
- Envoys improve a crown's relations or a free city's goodwill by up to 10 for 10 gold, once per target per season, while peaceful. Independent cities accept trade at 20 goodwill if a land path connects them to the capital. Open city routes earn 2–6 gold/season; hostile armies block them, war with a protector suspends them, and direct city war or conquest ends the pact. City gifts and protection remain separate actions.
- Incoming peace offers support Accept peace, Reject, or gold demands (up to 25, 50 or 100, limited by the rival's treasury). Acceptance depends on treasury and relative strength: min(treasury, floor(35% treasury + 2 × positive player strength advantage)). Refusal preserves the original offer. Acceptance transfers the payment exactly once and signs peace. Stable sender/type matching prevents stale clicks answering a different envoy. Empty reports now close after the last refusal; every report includes a return-to-orders button.
- Battle orders and formation choices are independent. Form line / March column / Automatic do not clear an Advance order or explicit destination. Hold position plus a formation choice forms in place. Fire when ready explicitly requests a line and halts. Fix bayonets still clears movement and pauses fire for preparation. The panel separates troop selection, formation, orders, and support actions; active choices and short command explanations are visible, with Pause always outside the scrolling panel.
- Painted action changes blend over 0.24 seconds, fast walk/gallop frames over 0.085 seconds, and howitzer deployment over 0.45 seconds. Movement/charge lean, gun crew work, gun movement and drummer tempo ease between states using simulation time. Support figures and mounted commanders articulate their strides. Pausing freezes transitions. These are canvas sprite/procedural transitions, not a new graphics engine.

Validation: campaign options/expansion, peace/levy/animation, engagement, battle controls, bayonets, battle feel, visual spacing, gun crew, firing range and startup checks; a 12-season headless campaign completed without errors. Browser checks covered militia costs, two recruitment durations, foundry construction and cannon recruitment during upgrades, progress bars, independent formation/Advance selection, phone controls, spy capture and peace rejection/refused/accepted reparations. Long-campaign balance and physical-phone animation performance still need playtesting.


Strategy-map selection can be cancelled by tapping the selected army's province again, choosing Deselect army, or pressing Escape with the map active. Deselecting clears movement highlights and half-army mode without spending moves. Diplomacy now includes a collapsible military-power ranking and comparison bars: player power is exact; rival power rounds to 10, equal estimates share a rank, and each entry lists controlled provinces. This compares field armies; spy reports remain the source of exact rival army composition.

## Rule corrections — 15 October 2026

Howitzers obey their 240-pace range on either side and deploy without moving under Hold position. All foot soldiers participate in three firing cohorts even when their visual formation has more ranks. Cavalry melee uses current flank geometry (×1.5 side, ×2 rear); completing a flank waypoint grants no permanent damage multiplier. Intact walls block melee until a nearby breach opens, while musket fire remains possible. Abandoned guns cannot retaliate.

Merged armies obey their resulting movement allowance and accumulated march distance, and entering a river ends movement even when merging. Wage desertion is rounded across the crown before allocating losses to armies, with at least one unit lost for a nonempty unpaid force; splitting detachments cannot eliminate desertion. Diplomatic offers become invalid when their relationship prerequisites change.

See [the sweep report](GRAPHICS_GAMEPLAY_SWEEP.md) for animation changes, completed terrain/facing implementation, repeatable balance measurements and validation limits.


## Graphics and strategy follow-up — 15 October 2026

Small forts use a shared figure-representation scale (at most 180 nominal defender figures before staff/gun rounding), measured courtyard/exterior placement, and adaptive figure/spacing reduction for extreme custom armies. Supporting troops outside the walls receive no wall cover. Courtyard building art yields to troop placement. Capital cities retain their larger deployment area.

Forest cover regions are shared by rendering and simulation; hill cover matches the raised ellipse (centre 200,205, radii 190,82). Cover is positional for both sides. Infantry have a front vector, rotated line/column offsets and a front firing arc (dot product ≥0.25). Face toward halts and reforms infantry; the existing formation completion and firing gates apply. Automatic commands turn as needed, while explicit facing remains held until replaced. Bayonet defence and flank/rear multipliers use that vector. Friendly fire masking measures the actual target ray.

Campaign presentation interpolates friendly arrivals without delaying state changes. Completion feedback waits behind reports and season processing, honours reduced motion and clears on a new campaign. All overlays have focus isolation, keyboard containment and focus restoration.

See the sweep report for the current paired-seed balance results and cost comparisons. These supersede older unseeded diagnostic tables; human playtesting remains necessary.

## Phone-first battle facelift, version 1.6.0 (29 December 2026)

This section supersedes the older battle numbers and layout notes above.

- **Pace**: normal play advances 1.05 simulation seconds per real second. Opening lines stand about 260 paces apart, so the first volley comes at about 15 seconds, and field battles end after roughly 45 to 75 seconds. Sieges take about 50 to 85.
- **Numbers**: infantry 7.5, cavalry 21, guns 9 and howitzers 11 paces per second. Reloads are 5.2 (infantry), 5.4 (field guns) and 9.5 (howitzers). Musket hit chance .105, canister .5, melee .25, time limit 240 seconds. Lines close with the bayonet at a varying moment between 38 and 66 seconds.
- **Orders**: `#bbar` holds the arms and four large orders; `#bquick` holds pause, speed, volley, rally and more. **Volley!** fires every loaded line in range at once, then needs 16 seconds. Retreat needs a second tap.
- **Deployment**: guns stand behind the first line, horse and general behind the last one. A city garrison forms inside its walls.
- **Layout**: the field always fills its panel at a fixed size, notices float over it, and detailed orders open as a sheet. Only selected troops move on a drag; any other drag moves the map.
- **Scale**: foot soldiers are about 17 units tall, riders 22, cottages 40, townhouses 54, walls 21 to 31, towers 30 to 46. `WALL_H`, `FOOT_SCALE` and `HORSE_SCALE` hold these.
- **Walls**: `wallPlan` lays out each fortification once; `drawWall`, `drawTower` and `drawGate` draw lit faces, walkways and battlements, and read the damage live.
- **Sound**: `BANK` in `sound.part.js` computes the recordings on the device when sound starts. The older live synthesizer stands in until they are ready. Sounds follow the camera, and audio stops when the page is hidden.

## 3D models, flight and cavalry, version 1.7.0 (29 December 2026)

- **Models**: `models.part.js` builds every soldier, rider, horse, gun, house and field prop from solid shapes in metres. A pose is a skeleton: legs and arms reach their hand and foot positions by two-bone inverse kinematics. WebGL renders each action from eight sides into small sheets, and the battle copies those pictures. If WebGL is missing, the painted figures are used as before.
- **Speed**: `M3D.prepare` renders what the opening needs behind the "Preparing" notice, then a few milliseconds of extra work per frame. A figure whose sheet is not ready shows the nearest action it has. Sheets unused for nine seconds are dropped above a memory limit (150 MB on phones, 260 MB elsewhere).
- **Facing**: figures turn towards where they run or whom they face, at most seven radians per second.
- **Flight**: `runAway` gives each man his own delay, speed, heading, weave and stumbles. About six in ten drop a musket or hat (`v.litter`). `gatherMen` reforms a rallied unit where its men stopped. A routed army runs for five seconds before the result.
- **Cavalry**: `roundTheWing` takes horsemen round their own infantry in a narrow column. `chargeSpeed` builds from a walk to a gallop. `chargeHit` throws men back, costs up to 12 casualties and 22 morale, and gives 2.4 times melee strength for four seconds (1.15 against braced bayonets). Infantry fire at horse is now multiplied by 1.25, not 1.6.
- **Balance** (24 simulated battles each, attacker wins): equal mixed armies 15, three infantry and four cavalry against five infantry and a gun 12, five cavalry against five infantry 0.
- **Sound**: `musketVoice` layers flint and pan, blast, barrel resonance, thump, echoes from the tree line and a tail. `volleyRoll` is a whole company, `crush` the charge impact, plus distant muskets, ricochets and panic.

## Walled cities, army choice, gore and deeper sound, version 1.8.0 (29 December 2026)

- **Practice setup**: either side can be any crown (`PRACTICE_NATS` overrides `NF` and `fname` only while the practice battle runs) and can start from a ready-made army (`ARMIES`). The defended place is an open field, a walled city, city walls only, a wooden fort or a star fort. `CITIES` names three cities for each crown.
- **Walled city**: `townPlan(seed)` in `battle.js` builds the same streets for the same city. `makeBattle({fortKind:'capital', city})` keeps the garrison on the parade ground, limits men per side so they fit, and `clearOfHouses` keeps everyone out of the houses. Campaign capitals use it too.
- **Gore**: `bloodBurst` droplets, `bloodMist`, spreading pools (`goreStamps`) and wounds on the fallen. `bloodSplat` and `bloodTrail` paint into the ground picture, so stains last all battle at no extra cost. `tearApart` throws limbs from cannon and shell hits. Caps: 640 droplets and 200 parts, 180 and 70 in reduced-detail mode.
- **Sound**: muskets, volleys and marching moved down in pitch, with overtones kept between 150 and 600 Hz so small phone speakers still carry them. `marchDrum` adds a large low drum under the field drum.
- **Sieges**: computer besiegers with no breach and no working guns give up after eight seconds instead of standing until the time limit.

## City choice first, version 1.8.1 (29 December 2026)

- **Practice setup order**: "Where you fight" is now the first block, above both armies, because the city list was hidden below two long unit lists. The city list is always visible. Choosing a city also selects the walled city, so it takes one step. "You attack it" and "You defend it" sit directly under it.

## Smarter campaign, version 1.9.0 (29 December 2026)

Code: `game/diplomacy.part.js` (goals, protectorates, treaties, deals) and the AI section of `game/script.js`. Check: `node tools/diplomacy_check.js`.

- **Victory goal** (`GOALS`, `S.goal`): half the land, three capitals or total annihilation, chosen before the campaign. The first two must be held for `GOAL_HOLD` (4) seasons, count protectorates, and can be won by a rival. Saves from before 1.9.0 continue as total annihilation.
- **Protectorates** (`F.lord`, `makeVassal`, `freeVassal`): a quarter of the income goes to the protector (`TITHE`). The protector can attack again, the protectorate can revolt, and neither the revolt nor honouring an ally counts as breaking your word. Rivals surrender, demand surrender, attack their own protectorates and revolt.
- **Deals** (`judgeDeal`, `signDeal`): one signed deal per court per season. The court answers at once and names the missing gold.
- **War choice** (`warOdds`): rivals compare both sides with their allies, weigh relations and treaties, fight one war at a time by choice, avoid friendly treaties with the neighbour they could beat (`preyOf`), and join forces against `leader()`. Aggression is measured against the average of the brain pool, so evolution cannot make every rival timid.
- **War conduct** (`assaultOdds`, `aiJoin`): no assault on intact walls without guns, and small armies gather on the main one. Rivals spend large hoards.
- **Rival against rival** battles are settled at once by `fight()` instead of the full simulation. Battles with the player are unchanged.
- **Loopholes closed**: a lost capital plus peace no longer destroys a crown; no ambush from inside an ally's land; tribute once per 8 seasons; trust only grows after a treaty is kept for 8 seasons; bought friendship fades; city protection gets dearer. A watched battle is saved as `S.pending` first, so closing the game no longer undoes it.

Measured with a computer in all six seats, up to 100 seasons, 28 campaigns: about 6 to 8 wars started per campaign (before: 20 wars in 33 campaigns), 3 to 6 alliances, 27 wars against the leader (before: 0), and 16 campaigns ended with a winner.

## City states and the territory card, version 1.10.0 (29 December 2026)

Code: `game/cities.part.js`. Check: `node tools/city_state_check.js`.

- **Character** (`MINDS`): merchant, fortress, scheming or faithful. It sets income, the size of the guard and how a city chooses friends. All four appear on every map.
- **A city's turn** (`cityTurn`, once a season): it earns gold, hires guards, looks for the crown it fears most (`cityThreat`), and remembers attacks (`grudge`). Goodwill moves toward what a crown deserves (`cityTarget`): trade and common enemies hold it up, presents fade.
- **City League**: threatened cities band together. War on one is war with all, they send troops to the attacked city, and peace covers the whole league.
- **Protection**: a frightened city asks its strongest friend. Scheming cities change protector for a better friend, fortress cities leave when they feel safe, neglected cities leave.
- **Letters to the player**: asking for protection, offering a trade road, offering peace, or paying for the war against a common enemy. Making peace early after taking the money costs goodwill.
- **Favours** (`CITY_ASKS`, `cityAnswer`, `cityFavour`): trade, protection, hiring guards, news of a rival's armies, closing the road to a rival, gold. Rivals use the same rules.
- **News**: a friendly city reports a rival's armies without being asked, and warns when that rival sees the player as easy prey.
- **Losses last**: a repulsed attack still weakens the guard (`c.g`).
- **Territory card** (`tilePanel`): name, owner and key facts first, then one block at a time (Army, Train, Build or Improve, About). Every option shows its price, and what is missing when it cannot be used. Foreign land shows talks, war and the nearest army. The Card/Map button gives the card more of a phone screen; short phones start that way, and sideways phones show map and card side by side.

---

## The simple map, several buildings and the orchestra, version 1.11.0 (29 December 2026)

- **Buildings** (`bldsOf`, `lvlB`, `addB`, `canBuild`, `buildCost`): `t.b` is the settlement, the fort or the first building; `t.x` lists the others. Old saves have no `t.x` and load as they are. Rivals use the same rules.
- **Purposes** (`BLD`, `saving`, `unitCost`): farm feeds, sawmill makes building cheaper, mine makes troops cheaper, market earns. Measured over 100 computer-only campaigns: treasuries and campaign length stay close to 1.10.0.
- **Card** (`tilePanel`): pictures, short lines, tabs Army, Train and Build. A troop type that is missing shows only what it needs. The × button, Escape or a second tap on the land lets go of it. On small phones the map takes the room while nothing is selected (`mapFirst`).
- **Nothing to confirm**: news shows on the map for a few seconds (`showNews`), letters wait behind a button (`#mail`, `showReport`). Ending the season with open letters needs a second tap; unanswered letters lapse.
- **Pinch**: two fingers zoom the map (`zoomMap`) and the battle. The page itself never zooms.
- **Battle orders for everyone** (`troopsOf`, `toolRow`): with nobody selected, the special orders reach the whole army from the main bar: hit drummers, general or sergeants, drum rally, bayonets, line, column, walls, move. The same button again takes a target or formation back.
- **Music** (`ORCHESTRA`, `SCORES`, `note`): strings, flute, harpsichord, horn and timpani are computed on the device in about half a second on a computer, one voice at a time. The menu has an overture, peace has Petzold's minuet (about 1725) and a pastoral, war has a march, battles alternate two marches and grow with the fighting. All other pieces were written for this game.

---

## Eight crowns, 3D buildings and city fighting, version 1.12.0 (30 December 2026)

- **Crowns** (`NATIONS`, `PERKS`, `perkOf`): Spain and Poland join. All crowns field the same troops; each has one small strength (9 to 18 percent): faster reload, stronger volleys, charges or cavalry, cheaper guns or infantry, faster marching, steadier foot. In a battle the strengths live in `B.perk`.
- **Map size** (`WORLDS`, `setWorld`): small (4 crowns), medium (6) or large (8). `MW`, `MH` and `NN` are set from the campaign, `S.size` is saved, and a save without it is a medium map with six crowns. The free cities' side is `CITYF` (99).
- **Buildings**: no upgrades. A farm brings food (faster growth), houses give room for 10 people or 12 with a farm in the same land (`houseRoom`), the barracks trains infantry and dragoons, the foundry casts guns and howitzers, and there is one fort. A village becomes a town after 8 seasons in the same hands (`growTowns`). Second-level buildings and wooden forts in old saves keep their worth.
- **3D campaign buildings** (`scene`, `M3D.site`, `drawBuilding`): every building is a small lit model scene, rendered once per crown and shrunk in steps for the map and the cards. Without WebGL the drawn symbols (`paintBuilding`) remain.
- **Lands tab** (`landsPanel`): all your lands in one list, with training and building in place. The Chronicle is gone; the news strip opens on a tap.
- **Marching with chosen units** (`UI.part`, `chosenPart`): pick any units, and the general or not, instead of half the army.
- **City fighting** (`hitHouse`, `fallHouse`, `burnHouses`, `orderHouse`): shot that flies over the wall hits houses. They break, burn and fall into rubble, cost the defenders 2 morale each, and can be chosen as a target. A garrison stays behind standing city walls.
- **Orders**: position, line, column, dig in, facing, bayonet, drum, sergeant and drummer orders are gone. Bayonets and drums look after themselves.
- **Pace**: marching is about 17 percent slower, an army breaks at a fifth of its strength, computer armies sound the retreat after 45 seconds at the earliest and withdraw at a walk. More musket and cannon smoke, capped by `SMOKE_CAP`.
- **Music**: the harpsichord leads, with running figures (`cembalo`), a walking bass (`walkBass`) and trills (`ornament`). War on the map brings variations on the folia, a dance tune of the 1600s.

Checks: `node tools/city_fight_check.js` is new; `campaign_expansion_check.js` covers sizes, old saves, houses, towns and the fort.

### Version 1.12.1

A fort is one of the three buildings in every land: also beside a village or a town, and in the capital (`canBuild`, `fortIn`). Beside a village or town it gives the star fort and 2 guns; in the capital the city walls stay and get 2 more guns. A fort still takes one of the three places. Rivals do not build one in their capital.

## The calm map, version 1.13.0 (30 December 2026)

- **Detail follows the zoom** (`mapNear`, `draw`): from afar the map shows realms, capitals, free cities, towns, villages, forts and armies. Other buildings, roads, names and scaffolds appear when you zoom in. A land you tap always shows all of its buildings.
- **Colours** (`MAP_LAND`): paper tones for the ground, one clear colour per realm, borders only between realms, and a bold border around your own.
- **Armies** (`drawArmy`): yours show their number, with a bright edge while they can march. Rivals are plain flags without a question mark: bigger beside your lands, red-edged at war.
- **Lines**: trade roads show on the Realm and Diplomacy tabs only; a raided road of yours always shows. Lands an army can reach light up, red means battle.
- **Around the map**: a shorter date line, training and building folded into one line (`underWayHtml`), fewer facts on the land card.

### Version 1.13.1

On the Train card and in the Lands tab the troop buttons come first and never move (`trainHtml`), so one can be tapped many times. A small number on the button counts what is in training there; the list below groups equal troops (`recruitmentHtml`).

### Version 1.13.2

- **Defenders obey**: the player's town militia and garrison follow every order (`fixedGuard`); before, they only fired. The computer's guard still keeps its post.
- **Own gate**: the player's defenders go out and in through their gate (`gateFor`, `wayThrough`), in a city, a fort and a wooden fort. The doors open while they pass and the men file between them. Attackers still need a breach. Until told otherwise, everyone holds as before.
- **Finished targets**: a battery without working guns or crews (`silent`) is no longer a target. Hit guns moves to the next enemy battery, then to ordinary targets. An order against one unit ends with that unit. After a chosen wall section falls, the guns fire on the enemy.
- **Howitzers** reach 270 instead of 240.

Check: `node tools/defender_orders_check.js`.

### Version 1.13.3

**Why the battle ended** names what decided that battle (`battleCauses`): cavalry, cannons, howitzers, the bayonet, musketry, numbers, units that ran, a fallen general, a broken wall, lost siege guns and so on. Each cause is measured from hits, losses and events before the rout (`B.tally`, `B.end`), and the strongest comes first. A second reason shows only when it adds something. Musketry is named only when nothing else stood out.

## Version 1.14.0 (30 December 2026)

### Sieges

One squadron riding out used to end almost every siege of a fort: the besiegers' foot stood far behind and never fired at it. Now the front line walks up beside its guns until the wall opens (`aiCommand`, `r.escort`), foot that holds its ground and field guns fire at horsemen who come close (`pickTarget`), siege guns stand behind earthworks (`cover`), and foot nearby keeps horsemen off them (`guardedGuns`). Howitzers (270) outreach wall guns (200). Check: `node tools/siege_guns_check.js`.

### Opinions and diplomacy

- **Reasons** (`r.op`, `addRel(a,b,n,key)`): an opinion is the sum of named reasons. Standing ones (`views`: treaty, trade, marriage, border, armies at the border, old land, common enemy, sides, fear, broken word) grow by 2 a season toward their weight. Memories (gifts, envoys, war, insults) fade by one a season, betrayal by one in three (`FADE`). `seedOpinions` explains older saves.
- **Seven levels** (`relWord`): Hateful, Hostile, Cold, Neutral, Warm, Friendly, Devoted. They change trade income (`tradeTone`), land prices, how strong a rival must be before it attacks (`warNeed`), and what courts do unasked (`courtsTurn`): warn, send gold, ask for land back, for gold, or to leave an enemy, close the trade road, insult.
- **Into your war**: a friend can be asked to join a war (`war:x` in the talks). Making peace without it costs 15.
- **Royal marriage** (`makeMarriage`): two at most for each crown. Holds wars back; betrayal costs 80 instead of 50.
- **Ultimatum** (`ultimatum`, `yields`, `threatenPlayer`): gold, land, or peace with someone. Backing down costs opinion with every crown and weakens later threats (`bluffs`).
- **Insult** (`insult`, `provoked`): lowers the opinion and may make them declare war. The insulted side may go to war for four seasons without breaking its word (`hasCause`).
- **Screen** (`crownHtml`): one line for each crown, details on tap.

Check: `node tools/opinions_check.js`.

### Battles from close by

- **Zoom** goes to 10 (`ZOOM_MAX`), it was 5. Past about 4 the figures come from sharp sheets (`bakeSharp`, `PPMH`), modelled with buttons, cuffs, buckles, faces, fingers and musket locks (`FINE`, `trimmings`, `features`). They are drawn two frames at a time and have their own memory limit (`SHARP_LIMIT`); until one is ready the ordinary sheet stands in.
- Up close the ground is drawn in finer strips with grass, pebbles and flowers (`drawMeadow`), and smoke is thinner.
- **Spacing**: files in the open and in cities stand 10.8 to 12 apart, they were 9.4 to 10.4. Same files and ranks, so the same number of muskets fire. Inside forts there is no room, so the spacing there is unchanged. The first volley comes about a second later because the men walk a little further into line.

## Version 1.14.1: thinner smoke

A shot gives a thick puff for about a second, then a light veil that clears in about 8 seconds instead of 14. Puffs that hang over the same ground share a limit (`SMOKE_VEIL`), so many units firing at once no longer hide the field.

## Version 1.15.0: the fort on the map, a shorter Lands list

- **Fort**: a land holds three buildings (`civilOf`, `LAND_ROOM`) and a fort on top of them. It no longer takes a place, and its price (70) no longer grows with the other buildings. Tapping a land of yours shows a fort button in the corner of the map (`showFortButton`); the building lists don't offer it.
- **Lands**: two modes, Build and Train. Build lists only the lands with a free place and, inside, only what can still be built (`buildHtml(p,true)`). Lands where work goes on and full lands are folded below (`landfold`). The open land stays in place until another one is opened, and the tapped row stays under the finger.
- **People**: everyone can be trained; the last two no longer have to stay (`recruit`). From 0 people come back while popularity is 40 or more. Rivals keep one person at home in peace and train everyone when at war or threatened.

## Version 1.16.0: soldiers, walls and an orchestra

- **Drill** (`DRILL`, `LOADING`, `drillFrame`): reloading is a real drill of 16 positions, from the cartridge to the ramrod and back to the shoulder, each held for its own time. Aiming raises the musket, fires with a kick and lowers it again. Marching, charging and falling have more steps; standing men shift, look round and rest. Phones use fewer pictures for a stride (`PPM0<40`), and `prepare` first makes only what the start of a battle needs, then the rest while it runs.
- **Uniforms** (`KIT`): mitre caps for Prussia, Russia and Sweden, bearskins for Britain, France, Austria, Spain and Poland, with cockades, lace, bags and packs. Drummers wear their nation's colours reversed.
- **Drummers** (`SND.stroke`, `drumSign`, `drumArms`): a rope-tension drum with gut snares, and three cadences: march, rally and charge. Every stroke is stored with its hand, and the drummers' arms follow those strokes, so the stick lands when the sound does.
- **Walls** (`mountWalls`, `wallStations`, `manStations`, `climb`): at the start of a siege the defending foot already stand on the walls facing the enemy, as many battalions as find room. Each man has his own place on the walkway. A man who is hit falls over the parapet, falls back into the yard, or stays lying on the walkway. When a section breaks, the men on it come down with it (`BT.wallFall`). Any order except Hold & fire brings a battalion down.
- **Siege balance**: the besiegers' front line comes on to musket range and shoots it out with the walls. They storm when the garrison has lost 30% of its men or 38 seconds after the first gap (`BT.stormAt`, `BT.stormWait`). `BT.wallCover` and `BT.wallFire` keep the results close to 1.14: equal armies rarely take a fort, three against two usually do, and a walled city still needs far more.
- **Two concertos** (`SCORES.concerto`, `fieldconcerto`, `readConcert`, `SND.concert`): written for this game in the manner of the Italian and German concertos of 1720. The map piece is in G major (40 bars); the battle piece turns the same figure to G minor on the drummers' pace (32 bars). Violins, violas and cellos each have their own line and hand one lively figure to each other. The harpsichord never rests and plays alone in between. A line that is not written follows a third or so under its neighbour (`under`). They return more often than the other pieces.
- **Strings and harpsichord** (`ORCHESTRA`, `wood`): bowed tones sound through a wooden body, whose resonances the vibrato sweeps across. The harpsichord has two strings at pitch and one an octave up, plucked a moment apart.

## Version 1.16.1: only our own music

- Every older theme is gone, both the famous ones and the short pieces written before. What plays is written for this game: the bright concerto in the menu and on the map in peace, the dark one at war and in battle. The drummers keep their cadences.
- The map takes a piece up again where a battle interrupted it (`SND.place`), and going from the menu to the map no longer restarts it.
- Oboe, bassoon, flute and horn are no longer computed, so the sound is ready sooner.

## Version 1.17.0: lines, walls and gun teams

- **Advance in line** (`formOrder`, `lineAdvance`, `roughGround`): selected foot walk on in a wide line and fire as they go. The rank that fires halts for a moment while the others keep walking. They stop within firing range and win by musketry, not by the bayonet. Woods and hills slow a line to 70% and break its order until it has re-formed. A second tap returns to the column.
- **Hold & fire** (`spreadLine`): line infantry spread over the room their neighbours leave, two or three men deep, so more muskets reach.
- **Dragoons** (`horseSpeed`, `chargeHit`): slower than hussars, with a much heavier blow against foot and guns. Braced bayonets still stop them, and against other horse nothing changed.
- **Walls** (`WALL_H`, `drawParapet`, pose `duck`): walls, towers and gates are to the scale of the men, with a walkway and a parapet. Defenders duck to reload and rise to fire. This is only drawn; the cover they get is the same as before.
- **Wall strength** (`segHp`): fort 50, city 46, palisade 29 (they were 30, 30 and 18). In test sieges with the same armies the siege lasted 5 to 30 seconds longer, and the attacker won 0 to 6 points less often.
- **Hits and blasts** (`blast`, `breach`, `kindle`, `paintCrater`): howitzer shells burst with fire, sparks, splinters and smoke that clears within 5 seconds, and leave deep craters. Walls throw stone or wood and shiver; timber walls smoke and burn for a while.
- **Gun teams** (`gunTeams`, `moveTeams`, `gunWrecked`, `blowWagon`): horses and a limber for each gun and an ammunition wagon for each battery. They are scenery: guns are as strong and as fast as before. A destroyed gun breaks up, a wheel rolls away, one horse falls and the other bolts. A shell close to a wagon can blow it up, which hurts nobody.
- **Howitzer sound**: a deep, long boom, more than an octave below the cannon.
- The follow camera keeps men behind a fort in full view.

## Version 1.17.1: music for war and victory

- **War on the map** (`SCORES.warconcerto`): D minor, 40 bars. A dotted figure over a bass that steps down, a harpsichord solo that finds its way to F major, a lament over a sinking bass, a storm, and the opening again. Battles keep their own piece in G minor.
- **Victory** (`SCORES.triumph`): a dance in three in D major, with trumpets (`t`) and kettledrums (`k`). A battle you win earns one round of it back on the map (`SND.won`); a campaign you win keeps it.

## Version 1.18.0: cover, horses and answers

- **Cover on the wall:** once the siege is under way the defenders kneel behind the parapet and load there (`hiding`, pose `duck`). The rank whose turn it is rises, fires and goes down again. Crouching men take 35% of the usual shot and shell (`BT.parapet`), and most men who are hit fall over the parapet.
- **The rest of the garrison** crouches close behind the front wall (`shelter`, shoulder to shoulder, half the harm from shells: `BT.huddle`), with the guns and the horse in the yard behind. When a place on the wall falls empty, a man of the same kind climbs up (`feedWalls`, one every `BT.wallRelief` seconds). Once there is a gap they go back to their old places and form up. Forts keep their own layout.
- **Shut in:** behind an unbroken wall nobody walks into it: the foot holds and the horse waits for a gate or a gap (`shutIn`).
- **Horses:** 19.5 between files and 25 between ranks (were 15 and 18). Only very large bodies keep the old spacing, so that they fit on the field.
- **Gun teams:** in the open the guns stand 38 apart (were 26 to 30), so each has room for its own horses and limber. Cannon and howitzers stand side by side while they fit, not one behind the other, and each battery keeps its wagon on its outer side.
- **Answers to an order** (`ANSWERS`, `answerVoice`): soldiers shout back in their own language: Jawohl, Yes sir, Oui mon général, Zu Befehl, Tak tochno, Ja herr, Sí señor, Tak jest. The speech is computed on the device from a throat, breath and five resonances, with no recordings. A few men answer for one unit, a company when the whole army gets an order. Only the player's own language is made, when the battle opens.

## Version 1.18.1: flags on the walls

- **Flags** (`wallFlags`, `drawWallFlag`): every tower and a row of poles along the walls fly the flag of the crown that holds the place, and long cloths in its colours with a crown hang down the front of a city wall. A flag goes down with its wall section, and a place that is taken flies the winner's flag.

## Version 1.19.1: ruins, volleys, gun drill, uniforms and the list of lands

- **Ruined walls** (`RUIN`, `inRuin`, `shotChance`): within 30 of a gap nothing protects the defenders any more, and a battered parapet protects less than a whole one. Balls that land at a gap roll on through it. On Bombard and Hit walls, half of the shots go at the men in the nearest gap (`BT.gapShare`, `gapMan`); a tap on a gap in "Aim at wall" picks that gap (`orderGap`). In test sieges cannons kill about three times as many men beside a gap as before and howitzers four times. The attacker wins as often as before (300 sieges of a capital with cannons only: 39%, was 37%).
- **Houses** (`houses`, `nextHouse`, `BT.houseRange`): "Hit houses" sets the guns on one house after another. A house is large, so it can be hit from farther away than men. About one shot in three goes wide and falls among the garrison. On Bombard a shot sometimes flies over the wall into a house.
- **Volley** (`readyVolley`, `armedVolleys`, `followVolley`): the button always works while there is foot. With nobody in reach the men hold their fire ("Ready…") and shoot when the enemy is close. A battalion that has nobody in reach yet keeps its volley for up to 15 seconds. A second tap cancels it.
- **Orders before closed walls** (`shutOut`): Attack and All charge set the guns on the walls first. The horse waits for a gap, foot told to charge goes up and shoots, and the banner says so. "To the walls" leaves the men who already stand there in place and uses only the side that faces the enemy.
- **Serving the gun** (`crewWork`, `walkOf`): the shot throws the gun back, the crew rolls it forward, one man sponges, one brings powder and ball, one rams, the captain primes, all cover their ears, and he fires. The steps follow the real reload time (`g.cd` / `g.cd0`), so the crew is ready when the gun is. A step is missing when its man has fallen.
- **Uniforms** (`r.look`, `outfit`): grenadiers, line, second regiment with other facings, light infantry, two kinds of militia, town guard, heavy cavalry with breastplate and helmet, and three gunners. Only the looks differ, not the strength.
- **Lands tab** (replaced in 1.21.0): all your lands in one list, each with its buildings, free places and a row of build or train buttons. One tap builds and the list stays where it is. A tap on the name opens the full card in the list and shows the land on the map.
- The version line no longer shows a date.

## Version 1.20.0: stone walls, falls and units that go in

- **Units that did not go** (`foot`, `stormsGap`, `sallies`): "Advance in line" stopped in front of a gap, now the men go in with the bayonet once it is open. A unit whose target stood off to one side stopped for good, now it walks up to three quarters of its range. A line that stands masked behind another line for nine seconds goes closer. The defender's sheltered men leave the wall when told to advance, charge or flank.
- **The fabric of the walls** (`fabricOf`, `wallPanel`, `breastPanel`, `merlonPanel`, `logPanel`, `towerFabric`, `gateFabric`): each piece is painted once, for five strengths of light, and then set into the picture with one stroke (`setPiece`). Courses of cut stone, a sloping foot, buttresses, arrow slits, corner stones, a ledge on brackets, capped merlons, tiled tower roofs, and a gate with iron straps and the arms of the crown. The palisade has trunks with bark, splintered heads, beams and rope.
- **A gap** keeps the torn ends of the wall on both sides, stepping down to the rubble.
- **Men on the wall**: they aim down at the enemy (`aimdown`) and look over the edge between two shots (`peek`).
- **Falling from the wall** (`FALL_TIMES`, `wallFall`, `drawPlunge`, poses `plunge` and `slump`): most tip over the edge and tumble down, some cling to the stones first, some fall back into the yard, and some stay hanging over the parapet. Hat and musket go before them, and they land with dust and a thud.

## 1.26.0: wings, howitzer and cannon, map edges

- **Wings**: a unit whose nearest enemy ahead is out of range turns in on the nearest enemy beside it (up to 1.8 times its range; a unit that holds only turns to one it can hit). Second-line units more than 60 paces from the middle relieve the first line 5 to 11 seconds after the first volleys. Field battles only; sieges keep their own rules.
- **Howitzer**: reload 13 seconds (was 9.5), price 42 gold (was 32). Range unchanged at 270. In a siege each shell does more to walls (26 in a city, 14.5 elsewhere) and to the men behind them, so that a siege stays as winnable as before.
- **Cannon**: three balls in ten keep their speed and go on for 200 paces through line after line (`through`, `farRoll`). Range and reload unchanged.
- **Defenders in the open** chose their ground: shots at them hit 5% less often, which keeps field battles at the old difficulty.
- **Campaign map**: half a tile of sea on every side (`EDGE`). The zoom button is gone: pinch, trackpad pinch or mouse wheel.

## Version 1.25.0: close fire, drums, guns you can tell apart, experience

- **Close fire** (`nearness`, `CLOSE`, `frontMan`, `BT.aim`, `BT.close`): the chance to hit climbs steeply over the last 85 units. Within 70 a volley from a full rank always brings somebody down, and the men nearest to the muskets fall first. Militia shoot almost as well as infantry there. A rank with fewer than three men fires together with the others.
- **Nobody sleeps** (`r.other` in `foot`, `inReach` in `guns`): a loaded line whose chosen enemy is out of reach or behind friends fires at the nearest enemy it can hit. Cannons and howitzers do the same, except besieging guns, which still roll to their target.
- **Drums** (`drums`, `DRUM`, `lineBeat`): a living drummer rolls by himself below 45 morale and until 54: +1.5 morale a second standing, +0.7 on the move. On Advance in line he beats the step the whole way, +0.35. Nobody halts or ceases fire. This replaces the 8-second Drum rally described further down.
- **Cannon and howitzer** (`barrel`, `cannon`): a long, slim, level barrel of bright bronze against a short, fat, raised pot of dark iron with brass rings and a chest of shells. The shell climbs higher and the howitzer's smoke goes up instead of forward. Strength and range are unchanged.
- **Triangle hat** (`head`, `hat==='tri'`): a round crown inside a thick brim that is cocked up on three sides and drawn out at the corners.
- **One look for every unit** (`r.look`): line infantry, militia and dragoons have one uniform each. Grenadiers are the only change, and they are earned.
- **Experience** (`skill`, `learn`, `rankArmy`, `mixArmy`, `mettle`, `GREN`): a battle gives 22 when won and 12 when lost, times the strength of the enemy compared with the army (0.5 to 1.3). At 50 the army's infantry become grenadiers: 10% better in fire and melee, 16% less morale lost for each casualty, the same range. Recruits count for a third, so each lowers it a little; below 35 they are line infantry again. Detachments keep it, joined armies share it. The same for every crown.
- **Checks**: `tools/experience_check.js`, `tools/battle_feel_check.js`.

## Version 1.24.0: tired armies, winter, the garrison, the throne room

- **Health** (`health`, `wearArmy`, `restArmies`, `vigour`): every army has a health from 5 to 100, with a bar on the map and on its card. A battle costs 12 when won and 20 when lost, and more with the share of men lost. An army that stands still heals 26 in a season in a town, city, capital or fort of its own, 20 in a village, 15 on other own land and 9 abroad; a marching one a quarter of that, and one that fought nothing. Strength on the map is `.7 + .3 × health`. In the battle a worn army starts tired, with lower morale, and never gets quite fresh (`r.worn`). Rivals follow the same rules and rest when worn out (`stayToHeal`, `wayHome`).
- **Bandages** (`hurtOf`, `headBand`): the more worn the army, the more of its foot have a dressing on head and arm, some without their hat.
- **Voices** (`scream`, `groan`): men who are hit cry out, never more than one voice at a time.
- **Winter** (`isWinter`, `B.winter`): the fourth season. Farms give half their gold and help growth less, armies heal at half speed. The map, the buildings (`SNOW` in the model builder), trees (`treeImage`), walls (`snowCap`) and the battlefield are white, and light snow falls (`drawSnowfall`). Practice battles can be set in winter and with tired soldiers.
- **Garrison** (`watchWalls`, `patrol`, `m.beat`): the walkway is wider. While the enemy is far away and no shot has struck, part of the second rank walks its beat along the wall and halts at each end to look out. When the alarm goes they run to their places. Most men stay on their feet in plain view and duck only when shot strikes home.
- **Throne room** (`court`, `courtMesh`, `lady`, `COURT`, `hallScene`): the fallen crown page and the end pages show a hall with a full court, built and lit on the device like the soldiers. In mourning: the portrait in black crepe, the crown on the empty throne, candles, bowed heads. In victory: the ruler in robe and crown, and a cheering court. Without 3D the drawn halls take its place.
- **Checks**: `tools/health_check.js`.

## Version 1.23.0: the end game and the crowns' letters

- **A crown falls** (`eliminate`, `S.mourning`, `fallenHtml`, `stateScene`): a full page with the ruler lying in state, last words, who holds the seat, and what remains of Europe. One page for each fallen crown, before any news.
- **Ending in peace** (`concord`, `COUNTS`, `tickConcord`, `endInPeace`): when at least one crown has fallen or bowed and every crown that still stands is an ally, married to the player or a protectorate, the player chooses to win or to play on. With total annihilation a protectorate does not count. The question comes once; the button stays in Diplomacy.
- **After a victory** (`ruleOn`, `S.crowned`) the player may rule on. The campaign then ends when the last rival falls or the player does.
- **End pages** (`overHtml`, `throneScene`, `verdict`): victory, victory in peace, defeat by a fallen capital, defeat by a rival's goal. Each has the judgement of history, numbers of the reign and the fate of every crown. Ending in peace is always judged well.
- **Letters** (`WORDS`, `buzz`, `crownsSpeak`, `answerWord`): events of the season are collected and the best one or two become letters, each crown in its own voice. Every letter has two answers with a stated effect. A firm answer from the stronger side makes that crown careful for six seasons (`r.wary`); a promise of peace binds the player for eight (`r.vow`). Letters never block the season and lapse after three.
- **Checks**: `tools/endgame_check.js`.

## Version 1.22.0: room in big armies, heavier impacts, walls with depth

- **Big armies** (`crowdScale`, `B.each`, `headcount`): above 330 men an army is drawn with fewer figures, and the numbers on the screen still count every man. Battalions stand 130 apart with `lanes` between them and `rear` behind them. The second line (`inReserve`) keeps its distance behind the first until that gives way, until it is time to relieve it, or until the player chooses that unit by hand.
- **Smoke and splinters** (`splinters`, `jet`, `drawJets`): a shell throws earth in tongues, hot splinters with a trail, a low grey ring and a black column that climbs (`rise`, `fade`, `thick`). A gun makes a thick white cloud, dust under the barrel and burning wads, and its flash points where the barrel points.
- **Stone** (`markWall`, `holeFabric`, `shotHoles`, `drawBlock`, `layRubble`, `collapse`): a ball leaves its hole where it struck, two close hits make one larger hole, blocks tumble down and stay as rubble, and a beaten stretch sinks into its own dust.
- **Walls** (`paving`, `wallPanel`, `drawParapet`): stones with edges, deep shadow under the ledge, arches inside, a paved walkway with the parapet's shadow, and solid merlons on the walls that run away from the viewer.
- **Garrison** (`CRENEL`, `mountWalls`): in a city one man stands in every gap, a second rank behind the merlons, and up to four battalions share the wall. The men below hand up loaded muskets. `BT.wallFire.capital` keeps sieges as hard as they were.
- **Checks**: `tools/big_army_check.js`.

## Version 1.21.0: lands, orders, choosing units, guns in rows

- **Lands tab** (`landsPanel`, `showLand`, `openLand`, `landPick`): every land you hold, always, without pictures. The land that is open in the list is the land chosen on the map (`S.sel`), both ways. A dim button says why it cannot be used (`data-why`). While the tab is open a tap on the map only picks a land, no army marches.
- **People** (`peopleGrowth`, `peopleText`): the number shows next season's growth, and a tap says how much room is left and what brings more people.
- **Orders** (`heed`, `prompt`, `obeyed`, `drawAcks`): the player's units drop what they were doing and go at once. They light up with an arrow (go) or a bar (hold), and the button of the current order stays lit. The computer's units keep their old pace, so the balance is the same.
- **Choosing units** (`pickUnits`, `commandBar`, `whoIs`): a tap chooses that unit alone, a second tap or a tap on empty ground lets it go. "+ Add" collects several. The first row always says who gets the next order: All, Foot, Horse, Guns, or the chosen unit by name with its men. When the chosen unit breaks or falls, the choice ends and the next tap does not reach the whole army by surprise (`lostPick`).
- **Quick taps** (`tapField`, `finger`, `lifted`): a busy phone drops the click of a tap that is followed at once by another. On the field and on the battle buttons a finger counts when it lifts, and the click of that same tap is ignored.
- **Guns in rows** (`gunPlaces`, `GUN_ROW`): at most eight to a row, further rows stand in the gaps. The lines of foot leave a lane for them and their horses. With more than one row only the last keeps its horses, the crews in front haul by hand.
- **Torn limbs** (`fallen`, `stump`, `remember`): what a ball takes off (`tearApart`) is missing on the falling man and on the body: a leg, or a leg and an arm.
- **Poland** is turquoise.

## 1.27.0: orders that do what they say, smarter morale, defences from the map

- **Charge**: foot give one volley on the way in, then the bayonet. **Attack**: close the range, fire, and charge when the enemy wavers.
- **Attack on a walled place**: the foot wait beside the guns until there is a gap, then storm (`stormTime`, `awaitGap`, shared with rival crowns). The player's guns move into range and change from the walls to the men behind them by themselves (`B.gunsAuto`).
- **Hold & fire** keeps a unit that is already in line exactly as it stands (`inRanks`).
- **Morale** is judged for each unit (`unhurt`, `staysOn`, `spreadFear`, `beaten`). A battery that nobody has touched stays and fires when the foot run, unless the enemy is on it. An army gives up at 30% of its steady strength (20% in a siege).
- **Dragoons and hussars** draw swords at close range. The general calls his orders in his own language (`SHOUTS`) and uses his pistol. Screams keep a place above the guns.
- **Walls**: patrols keep apart, better falls, crumbling stone, smoke and small fires where a wall is hit.
- **Defences from the map**: trenches 18 gold, wooden fort 35, stone fort 70. Each is replaced by a stronger one for less. Trenches are left after a while, when the attacker is close and firing.
- **Camp**: an army that gives up its move for the season recovers faster.
- **Generals**: after the five named ones a new one comes forward every 6 seasons, for rivals too. Add general is always shown, with the reason when it can't be used.
- **Rival armies** aim at a mix of their own and never read the player's. About one troop in nine is a gun.
- **Protected cities** can change crown, both ways: a weak protector, presents, a royal marriage or a bishop (`cityPull`, `LEAVE_AT`). They warn 3 seasons ahead and can be won back. In test campaigns about one a campaign changes crown.
- **Letters** do not repeat until all lines were used. The count says how many need an answer.
- **Lands**: road state on every row and a filter for lands without a road.
- **Start fresh** in Settings asks first, then erases every `musket-crown*` key.
- `tools/big_version_check.js` covers these rules.

## 1.28.0: night sieges, ambushes and recorded sound

- **Night** (`B.night`, `NIGHT`, `nightness`, `darkShot`): the attacker of a walled place chooses day or night, rivals too (`wantsNight`). In the dark the defenders shoot worse from afar and the guns find the wall less often. Full dark until second 55, morning by second 115.
- **Ambush** (`orderAmbush`, `lieDown`, `spring`): only militia and warriors, only in a forest without walls. They hide in the woods between the armies, unseen until the enemy is near. After the first volley they fire on from the trees for 22 seconds (`r.trap`). Enemy ambushers are not drawn, cannot be chosen and do not count in the numbers (`unseen`). The forest sounds the same with or without them.
- **Fire and fall back** (`orderFallBack`): militia and warriors fire, run back, and about two enemy units in three run after them out of their line (`r.lured`). Rivals use both orders (`wildTricks`).
- **Native warriors**: hired like hussars (`BANDS`, `hireHussars(f,n,'war')`), 24 gold a band, 0.8 upkeep, they leave when unpaid. No walls, no cities of their own.
- **Rangers** (`RANGER`, `rangers.part.js`): the militia of an army with grenadiers. Better shots, calmer, unseen until the enemy is closer. Town militia stay militia.
- **Fallen flag** (`raiseFlag`): another man picks it up after 2.6 seconds, twice at most.
- **Mist** in autumn and by rivers, a low sun in the morning. Looks: `atmosphere.part.js`, `camp.part.js`, `warriors.part.js`.
- **Recorded sound** (`recordings.part.js`, `offline/sound/`): music, guns, calls and buttons. The files stay outside the page, are fetched when needed and kept on the device under their fingerprint. Without them the computed sound plays. `battleMood` tells it what the battle looks like. Keep "Sound credits" in the settings, one licence asks for it.
- **Home page** (`home.part.js`): smoke, flashes and flags move; the first button leads back to the campaign.
- **Battle zoom**: no + and − buttons. Two fingers, trackpad or mouse wheel.
- Checks: `night_check.js`, `recordings_check.js`, `rangers_check.js`, `atmosphere_check.js`.

## 1.29.0: Europe stays at war

- **Popularity** (`F.mood`, `feel`, `nextMood`, `popHtml`): 55 plus named reasons, and the number is always their sum. Taxes, churches and a war longer than 8 seasons pull it up or down by at most 4 a season until they are paid in full. News (victories, defeats, heavy losses, land lost or regained, a wedding, a good peace, militia called up, a broken promise, unpaid wages, being caught) fades by a point a season. One kind of news moves it by 15 at most. Old saves keep their number: what has no reason is "Older events" and fades too.
- **Treaties end** (`TIE`, `r.ends`, `r.wedEnds`, `tickTies`): peace 16 seasons, alliance 28, marriage 48. Rivals sign for up to 3 seasons more or less, so they never end together. Two seasons before the end the player gets a `renew` letter: free, for a price, or only the news that they will not. It blocks nothing until its last season. Rivals renew by `renewOdds`; after a treaty has lapsed they wait 8 seasons. Protectorates and trade roads have no end. `seedTies` gives the ties of old saves a last term, one after the other.
- **Restless crowns** (`restless`, `aiRestless`): 16 seasons without a war. Such a crown attacks a neighbour only when it has less than half its power (`weakTo`), no treaty and no strong friends. Power is army strength; land adds very little, so many lands with few soldiers are weak only when the army is. The player is told a season before.
- **Careless courts** (`peaceArmy`, `aiStandDown`): after 6 quiet seasons a merchant, a diplomat or a fortifier lets soldiers go home, down to a share of its strongest neighbour. Militarists never do, and nobody does beside an enemy. Without this all armies grow alike and no neighbour is ever weak.
- **Uprisings** (`spark`, `t.rise`, `tickRisings`, `riseHtml`): from the card of a land on the shared border of a weak crown that is no friend. 2 to 6 militia by size, 150 to 400 gold, half as much again behind walls, never a capital, once in 8 seasons. Found out one time in three: −25 opinion, a cause for war, −6 popularity. Rebels hold the land as `CITYF`; only the crown they rose against can march in. After 2 seasons the popularity of whoever paid decides: 65 joins, 40 a free city under protection (`foundCity`), below that the land is free. Rivals do it only to a player with less than half their power (`aiSpark`).
- Measured over eight campaigns, turns 41 to 90, before and after: wars between rivals at any time 0.28 → 0.76, lands changing hands in ten turns 2.7 → 10.7.
- Check: `unrest_check.js`.

## 1.30.0: guns that hit guns, and training from Lands

- **Hit guns** (`gunToHit`, `liveGuns`, `huntsGuns`): a battery with this order, or with one enemy battery tapped, fires on guns only, one battery at a time until it is silent. Before, in the open, it fired on the nearest troops in reach and never rolled closer, so no shot went to a gun. Only horsemen within 70 still draw a cannon's fire.
- Gun against gun the reach is 290 for cannons and 370 for howitzers (200 and 350 at troops), with less certain aim beyond 200 (`gunReach`). The besieger keeps the ordinary reach; cannons on the defender's side of a siege reach 345 (`artWall`), so they can answer howitzers. In the open, guns do not roll into musket range of the enemy foot (`musketsNear`).
- **Why not** (`gunsNote`): too far and rolling closer, out of reach from the walls, muskets in the way, no guns left. When the last enemy gun is silent the player's guns go over to the troops.
- A tap on an enemy also works for guns that were on Hit walls, Hit houses or Hold & fire. The automatic siege guns never change back an order the player gave after the breach (`gunsAuto`).
- **Howitzer range**: 350 at troops (was 270). From its starting place it now reaches the enemy front line. Reload stays 13 seconds, as asked for in 1.26.0. Sieges and open battles of equal cost come out the same at 270, 300, 330 and 350.
- **Lands, Train** (`landsPanel`, `trainsHere`): all lands that can train, each with its units and prices ready. A button stays in place, so it can be tapped many times.
- Checks: `hit_guns_check.js`, `endgame_check.js`.
- **Recorded men and horses** (`offline/sound/men.mp3`): cheers, the yell of an attack, men answering an order and a gallop, loaded with the first battle. The words of the orders are still made on the device.

## 1.31.0: statecraft, and orders that hold

Battle:
- **Hold & fire** (`formLines`): the infantry spreads into one line first, so every musket can fire, and keeps it.
- **Guard the side** and **Square**: orders for infantry. A guard stands at the end of the line and turns to what comes around it. A square stops horsemen and is an easy target for guns. Rivals use both.
- **Pursuit** is automatic: horsemen and nearby infantry run after an enemy that flees, fire, and come back.
- **Reach**: muskets 130, cannons 260 (was 200), howitzers 350. Beyond 200 a standing line is a sure target, a marching one is hard to hit (`marching`, `farMissMarch`, `farAimMarch`); otherwise the longer reach helps only the side that waits. In the open an attacking battery opens fire at 260 and rolls on between the shots to 200.
- Check: `square_check.js`.

Diplomacy, all in `diplomacy.part.js`:
- **One screen per crown** (`crownScreen`): talk, ask, its wars, pressure, end. An action that is not possible says why. Open screens are drawn again after every action (`openScreen`, `REDRAW`), so no button outlives what it did.
- **Any sum** (`goldSlider`, `paySum`): every sum starts where the other side started. A crown takes less than it asked for down to a smallest sum (`leastSum`), and names it when the offer is lower.
- **Barter** (`counterOffers`, `barterIdea`, `crownsBarter`): a crown that says no says what it would sign instead, and every such offer passes `judgeDeal`. Rivals open barters themselves; the player can change them before signing.
- **Causes for war** (`giveCause`, `causesOf`, `hasCause`, `CAUSE`): insult, sparked rising, broken promise, taken city, refused warning, help for the enemy, blockade, old claims, a crown that is too strong. Without one a war costs −5 popularity and −8 with the other crowns, also for rivals. Claims and fear are causes but never excuse a broken treaty.
- **Harm** (`harms`): what a crown does now that hurts another: courts its city, helps its enemy, takes part in a blockade, stands at the border, spies. Each can be asked to stop (`askPromise`), threatened about (`demandsOn`) and promised away. Rivals ask and threaten for the same reasons.
- **Promises** (`S.promises`, 8 seasons). A broken one is a cause for war and costs trust. Most rivals keep their word.
- **Help in a war** (`S.backs`): 30 gold for six seasons. The side with help tires half as fast, the other half as fast again (`warTire`).
- **Trade blockade** (`S.block`): at least two crowns against one that grew too strong, 8 seasons.
- **Free cities** (`cityContest`, `suitors`): from 40 influence, 15 more for each city it already protects, the crown with the most becomes protector. Nobody protects more than three (`MAX_WARDS`). Each character of city gives its protector something (`MINDS[].gives`).
- **Events** (`EVENTS`): 18 letters with two answers, about one in five seasons, none twice before all were used. They never block the end of a season.

People:
- **Popularity list** (`popRows`): every reason with its value now and its change next season. Both columns add up to what the top bar shows.
- **Great victory and rout** ±12, fading over nine seasons: the loser lost at least 8 units, more than half of its men, and three times the winner's losses. A war longer than 8 seasons weighs up to −15, and is remembered as it fades once peace is made.
- Churches stand in every kind of land. The camp is in the menu of the fort. Messages stay 4.5 to 14 seconds and appear at the top, away from the buttons.
- Over 30 campaigns wars and conquests are as frequent as in 1.30.0. A campaign of 100 seasons sees about 7 cases of help in a war, 5 promises, one blockade and 18 events.
- Check: `statecraft_check.js`.
