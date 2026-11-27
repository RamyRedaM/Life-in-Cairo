# خناقة كل يوم | Cairo Daily Brawl
## Build Specification for Google AI Studio (Web-Based 2D Street Fighting Game)

---

## 0. Instructions to the AI Builder

You are building a complete, playable, browser-based **2D side-view one-on-one street fighting game** (in the style of classic Street Fighter II and King of Fighters: hand-drawn cartoon sprites on layered parallax backgrounds). Read this whole document before writing code. Build it in the phases listed in Section 14 and make sure each phase runs without errors before starting the next one.

**Hard rules:**
1. The game must run in the browser even **before any art is added**. Every character and background has a **placeholder** drawn in code (simple cartoon vector shapes on canvas). When a sprite sheet or background PNG exists in `/public/assets/` with the expected file name (Section 5.5), the game loads it and replaces the placeholder automatically. All sounds and music are generated with the Web Audio API (no audio files).
2. The interface is **Egyptian Arabic first** (RTL layout), with an English toggle.
3. The tone is **dark comedy and slapstick**, never gore. No blood. Hits produce dust puffs, flying slippers, stars, sweat drops and comic sound effects.
4. The game must run at 60 FPS on a mid-range laptop and stay playable at 30 FPS on a mid-range Android phone.
5. Keep the code modular (one file per system, one file per character definition) so new characters and stages can be added later by editing data, not engine code.

---

## 1. Game Concept

The game follows **one ordinary Cairo citizen through one ordinary, exhausting day**, from the moment he wakes up at 6:00 AM until he finally falls asleep after midnight. Every small daily problem becomes a **street fight**.

He fights his neighbor over the hot water, the doorman over the elevator, the parking boy over 20 pounds, the customer service agent over a wrong bill, the microbus truck driving the wrong way, and so on, until he gets home, the water is cut again, and the day starts over.

**Core comedy idea:** the fights are exaggerated versions of real daily frustrations that every Cairene recognizes. The humor comes from recognition: the catchphrases, the props, the locations and the situations must feel authentic to Cairo street life.

**Target audience:** young Egyptians (16 to 35), designed to be shared on TikTok, Instagram Reels and Facebook. Every KO should be "clip-worthy".

---

## 2. Tech Stack

| Item | Choice |
|---|---|
| Framework | React 18 + TypeScript + Vite |
| 2D engine | **Phaser 3** (arcade physics, sprite animations, cameras, particles), mounted inside a React component |
| State | `zustand` |
| Styling | Tailwind CSS |
| Fonts | Google Fonts: **Cairo** (UI) and **Lalezar** (titles, KO text) |
| Audio | Web Audio API only (procedural SFX and music) |
| Input | Keyboard, Gamepad API, on-screen touch controls for mobile |
| Optional AI | `@google/genai` with `process.env.API_KEY` for dynamic trash talk (Section 11). The game must work fully without it. |
| Storage | `localStorage` wrapped in try/catch for unlocks, settings, best times |

---

## 3. Game Modes

### 3.1 Story Mode: "يوم في حياة مواطن" (A Day in the Life)
- The player plays as the default hero **المواطن (Al-Mowaten, "The Citizen")**.
- At the start the player chooses his **home neighborhood** (Section 6). This changes the look of the morning and night stages.
- The day is divided into **stages ordered by clock time** (Section 7). Each stage = one fight (best of 3 rounds).
- Between stages a short **comic-panel cutscene** (2 to 3 frames, speech bubbles in Egyptian Arabic) explains why the fight is happening.
- A **day clock** is shown on screen (e.g. 07:45 AM). Losing a fight costs time ("اتأخرت على الشغل"). Too much lost time triggers the "Late for Work" funny ending.
- Final scene: he gets home, opens the tap, no water. Screen: **"بكرة نفس اليوم"** ("Tomorrow, same day") and the credits roll over a sleeping animation.

### 3.2 Arcade Mode: "الكل ضد الكل" (Everyone vs Everyone)
- The player **chooses any character from the roster** (Section 5) to play as.
- He then fights **the whole remaining roster** one after another (ladder), in random order, with the Police Officer (أمين الشرطة) always as the final boss.
- Clearing the ladder with a character unlocks that character's ending card.

### 3.3 Versus Mode: "خناقة ودية" (Friendly Fight)
- 2 players on the same keyboard / 2 gamepads, or Player vs CPU.
- Free choice of character and stage.

### 3.4 Training Mode: "الإحماء"
- Free practice against a dummy (a stack of gas cylinders, "أنبوبة بوتاجاز", that wobbles when hit). Shows move list and input display.

---

## 4. Combat System

### 4.1 Fighting plane
- Classic **2D side view**. Two fighters on one ground line, always facing each other (sprites flip horizontally when they cross).
- Stage width is about 1.5 screens. The camera pans and zooms slightly based on the distance between fighters.
- Backgrounds use **3 to 4 parallax layers** (sky, far buildings, near buildings and crowd, ground and props) for depth.

### 4.2 Controls

| Action | Player 1 (Keyboard) | Player 2 (Keyboard) | Gamepad |
|---|---|---|---|
| Move | A / D | ← / → | Left stick / D-pad |
| Jump | W | ↑ | D-pad up |
| Crouch | S | ↓ | D-pad down |
| Taunt "تريقة" (fills 5% of الصبر) | Q | , | LB |
| Light Punch | J | Numpad 1 | X |
| Heavy Punch | K | Numpad 2 | Y |
| Light Kick | U | Numpad 4 | A |
| Heavy Kick | I | Numpad 5 | B |
| Block | L (hold) or hold back | Numpad 3 | RT |
| Special | Direction + attack (per character) | | |
| Super "فاض بيا" | J + K together when meter full | Numpad 1+2 | LT + RT |
| Pause | Esc | | Start |

**Mobile:** virtual joystick on the left, 4 attack buttons + block + super on the right, semi-transparent, resizable in settings.

### 4.3 Meters (shown in the HUD)
- **Health bar** labeled **"الأعصاب"** (Nerves). When it hits zero, the character "loses his nerves" and is KO'd.
- **Super meter** labeled **"الصبر"** (Patience). It fills **as you take damage and as you block**, not only when you hit. When it is full, the label changes to **"فاض بيا!"** ("I've had it!") and the super move is available. This is the core joke: the more Cairo abuses you, the stronger you get.
- **Money meter** (Story Mode only): starts at 200 EGP. Some fights can be avoided by paying (Section 7.2).

### 4.4 Rules
- Best of 3 rounds, 60 seconds each (timer shown as a cheap wall clock).
- Round start announcer: **"الجولة الأولى... اتكل على الله!"**
- KO announcer: **"خلصت عليه!"**, Perfect: **"ولا لمسك!"**, Time out: **"الوقت خلص... زي المرتب"**.
- Combo counter text in Egyptian slang: 3 hits "حلوة", 5 hits "يا جامد", 8 hits "إيه ده يا عم!", 12+ "أسطورة الحتة".
- Hit-stop (2 to 4 frames freeze) on heavy hits, slight camera shake, slow-motion on final KO hit.

### 4.5 Physics feel
- Hitboxes and hurtboxes are rectangles defined per animation frame (stored in the move data), with a debug toggle (F1) to show them.
- Juggles, wall bounces against buildings, cars and kiosks.
- Each stage has **1 or 2 breakable props** (e.g. a fruit crate, a plastic chair, a shisha) that react when a fighter is thrown into them.

---

## 5. Character Roster

### 5.0 Art direction for all characters
- **Hand-drawn 2D cartoon caricature**, in the spirit of classic Egyptian newspaper caricature: big expressive heads, exaggerated facial features, thick black outlines, flat colors with one shade tone. Each character should look like **a real person you would meet on a Cairo street, drawn as a cartoon**.
- Real-life reference photos guide the look (clothes, props, posture, setting), but the final faces are **invented**, never traced from a real person.
- Placeholder (before art exists): drawn in code with simple shapes in the character's palette, with the key prop (whistle, slipper, stamp, cart) so each one is still recognizable.
- Each character has a **distinct silhouette and color palette** so they are recognizable at a glance.
- Every character has: idle animation, walk, jump, crouch, 4 normal attacks, 2 or 3 specials, 1 super, block, hit reaction, KO animation, victory pose, and **3 voice-bubble catchphrases** (speech bubbles over the head, in Egyptian Arabic) used at round start, on super, and on win.
- Characters are caricatures of **social types**, not real identifiable people.

### 5.1 The Hero (default in Story Mode, also playable in Arcade)

**المواطن | Al-Mowaten (The Citizen)**
- Look: mid-30s, tired eyes with dark circles, slightly messy hair, cheap office shirt half tucked in, tie loose, phone in pocket, plastic bag of bread.
- Style: all-rounder, balanced.
- Specials: "ضربة الإيصال" (throws a stack of unpaid bills that cut like shuriken), "شنطة اللاب توب" (laptop bag swing), "رنة الموبايل" (stun: his phone rings with a loud ringtone, opponent freezes to check their own phone).
- Super "فاض بيا": screams, shirt buttons pop off, rushes in with a 10-hit combo ending in a cartoon uppercut that sends the opponent above the building.
- Catchphrases: "أنا مش ناقص!" / "يعني كل يوم كدة؟" / "حسبي الله ونعم الوكيل"

### 5.2 Fightable / Playable Roster (17 characters)

| # | Character (Arabic) | English Label | Where you meet him (Story) | Fighting style |
|---|---|---|---|---|
| 1 | السايس فى الشارع | Street Parking Boy | Street under your building | Fast, annoying, whistle |
| 2 | السايس عند الشغل | Work Parking Attendant | Office parking lot | Defensive, zone control |
| 3 | خدمة عملاء فوضافون | Telecom Customer Service Agent | Telecom branch | Boxing (see note) |
| 4 | الجار الغضبان | The Angry Neighbor | Building stairwell, water tank | Brawler, heavy |
| 5 | صاحب السوبر ماركت اللى على طول بيزعق | The Shouting Grocer | Neighborhood supermarket | Sound-based attacks |
| 6 | البواب | The Doorman (Bawab) | Building entrance, elevator | Slow tank, grappler |
| 7 | مرات البواب | The Doorman's Wife | Building rooftop / laundry | Ranged, slipper throws |
| 8 | ولاد البواب | The Doorman's Kids | Building entrance | Swarm trickster (see special rules) |
| 9 | الراجل اللى سايب عربيته فى نص الشارع | Mid-Street Car Abandoner | Narrow alley | Ignores you, counter-based |
| 10 | سواق النص نقل اللى جاى عكسى | Wrong-Way Pickup Truck Driver | Main road | Rushdown, charges |
| 11 | الراجل اللى راكن عربيته و قافل على عربيتك | Double-Parking Guy | Parking area | Disappearing, slow to show up |
| 12 | الست اللى بتتعلم السواقة جديد | The New Learner Driver | Empty lot / road | Chaotic, unpredictable |
| 13 | الراجل بتاع الفريسكا | The Freska Seller | Corniche at sunset | Agile, acrobatic |
| 14 | الراجل بتاع الروبابيكيا | The Roba Bekya Man | Old alley | Grabs and throws junk |
| 15 | بياع عربية الخضار | The Vegetable Cart Seller | Market street | Throws produce, uses cart |
| 16 | أمين الشرطة | The Police Officer (Amin) | Night checkpoint | Final boss |
| 17 | مدام عفاف بتاعت الدور التالت | Madame Afaf, 3rd Floor | Government office building | Defensive staller, paperwork (see special rules) |

> **Note on #3:** this is based on the viral customer service boxing video. In the game use a **parody brand name** (e.g. "فوضافون / Fodafone") and a red-ish palette with a made-up logo shape, not the real logo or exact name, so the game can be published without trademark problems.

### 5.3 Character details

**1. السايس فى الشارع (Street Parking Boy)**
- Look: skinny teen-to-twenties guy, oversized reflective vest, whistle around neck, rag on shoulder, plastic sandals, cap backwards.
- Arena: the street right under your building.
- Specials: "التصفيرة" (whistle shockwave, short range stun), "الفوطة" (rag whip, long reach), "شمال شمال يمين" (fake directions: confuses opponent controls for 2 seconds, left and right swapped).
- Super: "ادفع يا باشا" : he summons 4 invisible "other sayes" who come from nowhere and hit at the same time.
- Catchphrases: "هاتلي حاجة يا باشا" / "أنا اللي حارسها من الصبح" / "عشرين بس عشان خاطرك"

**2. السايس عند الشغل (Work Parking Attendant)**
- Look: older, mustache, faded uniform with a plastic ID badge, holds a receipt booklet, chair always nearby.
- Arena: office building parking lot under a sun shade.
- Specials: "الكرسي البلاستيك" (throws a plastic chair), "مفيش مكان" (puts up a cone wall blocking projectiles), "الإيصال" (sticks a ticket on your face, blinding for 1 second).
- Super: "اركن ورا" : he directs a car that reverses into the opponent.
- Catchphrases: "المكان ده محجوز للمدير" / "ارجع شوية... شوية كمان" / "الاشتراك الشهري يا أستاذ"

**3. خدمة عملاء فوضافون (Telecom Customer Service Agent)**
- Look: young agent in branded polo, headset, lanyard, tired smile, boxing gloves appear when the fight starts.
- Arena: telecom branch with a ticket number screen ("رقم ٣٥٧ شباك ٤"), chairs, a long queue of NPCs who cheer.
- Style: **pure boxer**: jabs, hooks, fast footwork, weaving.
- Specials: "اضغط ١" (a phone menu voice slows opponent movement), "مستني على الخط" (hold music: opponent is frozen in a "waiting" state, can mash to break out), "الباقة خلصت" (drains 25% of opponent super meter).
- Super: "تم تحويل المكالمة" : chain of 6 punches, each one by a different agent appearing behind the counter.
- Catchphrases: "أقدر أساعد حضرتك إزاي؟" / "السيستم واقع يا فندم" / "هل في حاجة تانية أقدر أساعدك فيها؟" (said after KO)

**4. الجار الغضبان (The Angry Neighbor)**
- Look: big belly, white tank top (فانلة حمالات), pajama pants, slippers, towel on shoulder, wet hair (he just used all the hot water).
- Arena: building stairwell landing with the elevator door and water meter.
- Specials: "الشبشب" (slipper throw, boomerangs back), "المواسير" (pipe bang: ground shockwave), "أنا ساكن هنا من قبلك" (armor: absorbs 1 hit).
- Super: "السخان" : he opens a water heater and sprays steaming hot water across the screen.
- Catchphrases: "الميه السخنة دي بتاعتي!" / "انت مين أصلاً؟" / "هشتكيك لاتحاد الملاك"

**5. صاحب السوبر ماركت (The Shouting Grocer)**
- Look: middle-aged, glasses on head, apron, calculator in pocket, always mouth open shouting.
- Arena: small neighborhood supermarket with crowded shelves, a fridge of soft drinks, a cat sleeping on rice bags.
- Specials: "الزعيق" (sound wave projectile with visible Arabic letters flying), "مفيش فكة" (throws candy instead of change, like small bullets), "الحساب" (calculator smash).
- Super: "الدكان كله" : he knocks the whole shelf over onto the opponent.
- Catchphrases: "ما تقفش هنا!" / "الحاجة غليت من امبارح" / "مفيش فكة خد بسكوتة"

**6. البواب (The Doorman)**
- Look: tall, wide, galabeya, scarf on head, prayer beads, sitting on a wooden bench (دكة) that he can lift.
- Arena: building entrance with the bench, mailboxes and the old elevator.
- Style: slow tank, strong grabs.
- Specials: "الدكة" (bench swing, huge range), "الأسانسير عطلان" (traps opponent inside a cage-like elevator for 2 seconds), "المفتاح" (key ring whip).
- Super: "الضريبة الشهرية" : he holds the opponent upside down and shakes coins out of his pockets (opponent loses money in Story Mode).
- Catchphrases: "الأسانسير عطلان يا بيه" / "المية مقطوعة من الشركة" / "كل سنة وانت طيب"

**7. مرات البواب (The Doorman's Wife)**
- Look: galabeya, headscarf, holding a laundry basket and a wooden spoon, bucket nearby.
- Arena: rooftop with laundry lines, satellite dishes and water tanks.
- Style: ranged and comedic, slapstick only (never cruel).
- Specials: "الشبشب الطاير" (homing slipper), "جردل الميه" (water bucket: opponent slips), "الغسيل" (laundry line trap).
- Super: "أنا هقول للبواب" : she calls her husband, the Doorman appears and does one bench swing.
- Catchphrases: "انت بتبص على إيه؟" / "عندك غسيل ولا إيه؟" / "ربنا يهديك"

**8. ولاد البواب (The Doorman's Kids): special rules**
- Look: 3 small mischievous kids with a plastic football, a slingshot and an ice-pop.
- Arena: building entrance at afternoon.
- **Important design rule: the player never punches or kicks the kids.** This fight is a **comic mini-game variant**:
  - The kids run around, throw the ball at you, ring the doorbells and steal your bread bag.
  - The player's attacks against them become **non-violent actions**: "catch" (grab and lift, kid giggles and gets placed on the bench), "confiscate" (take the ball), "scare" (a big funny face that makes them run).
  - Win condition: put all 3 kids on the bench, or survive 60 seconds and recover your bread bag.
- When the kids are a **playable character** in Arcade/Versus, they fight as a swarm: their attacks are pranks (ball hits, water balloons, tripping, stealing), with comic damage only.
- Catchphrases: "عمو عمو هات الكورة!" / "مش أنا والله!" / "هقول لبابا"

**9. الراجل اللى سايب عربيته فى نص الشارع (Mid-Street Car Abandoner)**
- Look: man in a polo shirt, sunglasses, car keys spinning on finger, talking on the phone the whole fight.
- Arena: narrow alley with his old car parked in the middle, hazard lights blinking.
- Style: counter fighter: he keeps talking on the phone and auto-parries the first hit, then counters.
- Specials: "دقيقة واحدة" (holds up one finger: invincible for 1 second), "الكلاكس" (car horn blast), "الفلاشر" (hazard light flash: blind).
- Super: "رايح أجيب حاجة وجاي" : he walks away; the car rolls forward by itself and hits the opponent.
- Catchphrases: "دقيقة وجاي" / "انت مستعجل ليه؟" / "الشارع واسع أهو"

**10. سواق النص نقل اللى جاى عكسى (Wrong-Way Pickup Truck Driver)**
- Look: tough driver, sleeveless shirt, sunburned arm, toothpick in mouth, music blasting from his truck.
- Arena: main road at rush hour, a small pickup truck (ربع نقل / نص نقل) loaded with gas cylinders and watermelons, driving against traffic in the background.
- Style: rushdown, charge attacks.
- Specials: "العكسي" (charging shoulder tackle across the screen), "البطيخة" (throws a watermelon, breaks into slices that slide), "المهرجان" (loud mahraganat beat makes him faster for 5 seconds).
- Super: "حاسب!" : the truck itself drives through the stage in reverse.
- Catchphrases: "الطريق ده بتاعي" / "إنت اللي جاي غلط!" / "وسع يا عم"

**11. الراجل اللى راكن عربيته و قافل على عربيتك (Double-Parking Guy)**
- Look: man in house clothes coming down slowly with a cup of tea, keys in hand, no rush at all.
- Arena: building parking with your car blocked, you pressing the horn.
- Style: slow but tricky. Starts the round **off-screen**: the player must first "honk" (press any attack button 5 times) to make him appear. While he slowly comes down, he throws objects from the balcony.
- Specials: "نازل أهو" (teleports short distance), "كوباية الشاي" (hot tea splash), "مش لاقي المفتاح" (searches pockets, any hit during this is reflected).
- Super: "حركلك العربية" : he finally moves his car, which runs over the opponent's foot (cartoon foot inflates).
- Catchphrases: "نازل أهو... نازل!" / "مالك مستعجل؟" / "كنت بصلي"

**12. الست اللى بتتعلم السواقة جديد (The New Learner Driver)**
- Look: woman in sunglasses and a colorful scarf, holding a steering wheel she pulled out of the car, an "L" learner sign on her back. Comedy is about the **chaos of learning to drive**, not about women. She is a confident, funny character.
- Arena: an empty lot with traffic cones, a driving instructor fainted on a chair.
- Style: chaotic: moves are partly random, very hard to predict.
- Specials: "الرجوع للخلف" (reverse dash in a random direction), "الفرامل" (sudden stop: opponent bumps into her and is stunned), "الإشارة الغلط" (signals left, attacks right).
- Super: "أنا عارفة بسوق!" : she drives the training car in circles around the arena.
- Catchphrases: "متتكلمش وأنا بسوق!" / "الفرامل فين؟" / "أنا بأخد بالي على فكرة"

**13. الراجل بتاع الفريسكا (The Freska Seller)**
- Look: skinny, sunburned, straw hat, metal box of Freska wafers on his shoulder, barefoot.
- Arena: Cairo Corniche at sunset, Nile, felucca boats, Cairo Tower in the distance.
- Style: agile, acrobatic, good air game.
- Specials: "فريسكا فريسكا!" (sound projectile), "العلبة" (box smash), "الحلاوة الطايرة" (throws freska sheets like frisbees).
- Super: "الموسم" : jumps with a flurry of wafers raining from the sky.
- Catchphrases: "فريسكاااا!" / "واحدة بس جربها" / "الصيف جه"

**14. الراجل بتاع الروبابيكيا (The Roba Bekya Man)**
- Look: old man with a cart and a donkey (or tricycle), loudspeaker on the cart, sack on his back.
- Arena: old alley with balconies, cables, satellite dishes.
- Style: grappler that uses junk.
- Specials: "روبابيكيا!" (loudspeaker shout, pushes back), "الشوال" (puts opponent in a sack), "حاجة قديمة للبيع" (random junk throw: old TV, fan, radio, each with different damage).
- Super: "بيكيااا!" : the cart crashes through and everything flies out.
- Catchphrases: "روبابيكيا... بيكيا!" / "عندك حاجة قديمة؟" / "هشتريك بخمسة جنيه"

**15. بياع عربية الخضار (The Vegetable Cart Seller)**
- Look: strong man, scale (ميزان) in hand, wooden cart full of tomatoes, onions, potatoes.
- Arena: busy market street with stalls and tuk-tuks.
- Style: zoning with produce.
- Specials: "الطماطم" (tomato barrage, splashes), "البصلة" (onion throw: opponent cries and attack speed drops), "الميزان" (scale swing).
- Super: "العربية كلها" : he pushes the cart across, vegetables flying everywhere.
- Catchphrases: "الطماطم بعشرة!" / "نقي براحتك" / "مش هتلاقي أحسن من كدة"

**16. أمين الشرطة (The Police Officer): Final Boss**
- Look: big, mustache, sunglasses at night, uniform, radio, notepad.
- Arena: night checkpoint (كمين) under a bridge, with street lights and a few parked cars.
- Tone: keep this one **light and comedic**, a parody of bureaucracy (papers, licenses, stamps), not a political statement. No weapons.
- Style: boss with super armor and long-range moves.
- Specials: "الرخص" (demands papers: a stack of documents falls on the opponent), "اللاسلكي" (radio call: two background cones fly in), "الختم" (stamp slam: big ground stomp).
- Super: "اركن على جنب" : time freezes, he writes a huge ticket that wraps the opponent like a mummy.
- Catchphrases: "الرخص لو سمحت" / "انت رايح فين الساعة دي؟" / "اتفضل يا باشا"

**17. مدام عفاف بتاعت الدور التالت (Madame Afaf, 3rd Floor): the symbol of government bureaucracy**
- Look: middle-aged government employee, big glasses hanging on a beaded chain, beige cardigan over a long skirt, neat headscarf, a glass of tea with mint always in one hand, a rubber stamp in the other. Her desk is buried under towers of brown paper files tied with string. A small radio plays old songs, and a half-eaten foul sandwich sits on a newspaper.
- Arena: **"الدور التالت"**, a long corridor in an old government building. Peeling green paint, slow ceiling fans, a broken elevator with a handwritten sign "عطلان", a long queue of tired NPCs holding papers, windows numbered "شباك ١" to "شباك ٥" (only one has a person behind it), a wall clock that is always wrong, and signs: "ممنوع التدخين", "الموظف المختص في إجازة", "الرجاء عدم الإزعاج".
- Style: **defensive staller**. She barely moves from behind her desk, and she wins by wasting your time and blocking your progress rather than by hitting hard. The desk acts as a shield that absorbs frontal hits until it is broken (3 heavy hits).
- Specials:
  - "ناقصك ورقة" (You're missing a paper): throws a fan of documents as a projectile spread. Each paper that hits sticks to the opponent and slows him 10% (max 3 stacks).
  - "الختم: مرفوض" (Stamp: Rejected): stamp slam at close range. The opponent gets a red "مرفوض" stamp on his forehead and **cannot use specials for 3 seconds**.
  - "روح الشباك اللي جنبه" (Go to the next window): points to the side; the opponent is teleported to the far end of the arena and has to walk back while she sips tea.
  - "صورة البطاقة" (Copy of your ID): demands a photocopy; a photocopier rolls in and blocks the path like a wall for 2 seconds.
- Super "فوت علينا بكرة" (Come back tomorrow): the screen dims, a giant desk calendar flips one page with a loud "طاخ", and the opponent is sent back to his starting position with his **"الصبر" meter emptied**. The NPC queue groans together.
- Special rule "بريك الفطار" (Breakfast break): once per round, at a random moment, she puts up a sign "الموظفة في الفطار" and becomes untouchable for 5 seconds while she eats. **The round timer keeps running.** The player can use this time to break her desk.
- Special rule "الإمضاءات" (Signatures): to finish her, the opponent's final hit must land after her desk is broken. If her health reaches zero while the desk still stands, she stays at 1 HP and says "لازم إمضاء المدير الأول".
- AI profile: very low aggression, high zoning, long block times, uses "روح الشباك اللي جنبه" every time the player gets close.
- KO animation: she slowly lowers her glasses, sighs, stamps her own file "تم", and goes back to her tea. The whole queue cheers.
- Victory pose: stacks the opponent's papers neatly, ties them with string, and drops them in a drawer labeled "بكرة".
- Catchphrases: "فوت علينا بكرة" / "الورقة دي محتاجة ختم النسر" / "انت جاي الساعة كام؟ إحنا قافلين على ٢"

### 5.4 Real-Life Reference Guide (for the artist / image generator)

Each character must look like **a real Cairo person drawn as a cartoon**. Before generating art, collect 3 to 5 real reference photos per character using the search terms below, and use them only for **clothes, props, posture, body type and setting**. Never copy a real person's face: faces are invented caricatures. Do not use people from the viral customer service video as face references.

| ID | Character | Search terms for reference photos | What to take from the photos |
|---|---|---|---|
| `citizen` | المواطن | "موظف مصري الصبح" / "Cairo office worker commute" | Cheap shirt and loose tie, tired posture, plastic bag |
| `street_sayes` | السايس فى الشارع | "سايس شارع القاهرة" / "Cairo parking attendant" | Reflective vest, whistle, rag, waving-arm pose |
| `work_sayes` | السايس عند الشغل | "سايس جراج" / "Cairo parking lot attendant uniform" | Faded uniform, plastic chair, receipt booklet |
| `telecom_agent` | خدمة عملاء فوضافون | "موظف خدمة عملاء فرع" / "call center agent headset" | Polo shirt, headset, lanyard, counter and ticket screen |
| `angry_neighbor` | الجار الغضبان | "فانلة حمالات بيجامة" / "Egyptian man pajamas balcony" | Tank top, pajama pants, slippers, towel |
| `grocer` | صاحب السوبر ماركت | "سوبر ماركت شعبي مصر" / "Egyptian corner grocery shop owner" | Apron, crowded shelves, calculator |
| `bawab` | البواب | "بواب عمارة" / "Egyptian bawab doorman" | Galabeya, scarf, wooden bench (دكة), prayer beads |
| `bawab_wife` | مرات البواب | "مرات البواب" / "Egyptian woman galabeya rooftop laundry" | Galabeya, headscarf, laundry basket, rooftop setting |
| `bawab_kids` | ولاد البواب | "عيال بتلعب كورة في الشارع" / "kids playing football Cairo street" | Plastic football, oversized t-shirts, sandals |
| `car_abandoner` | الراجل اللى سايب عربيته | "عربية راكنة صف تاني" / "double parked car Cairo" | Polo shirt, sunglasses, phone, old sedan with hazards |
| `wrong_way_driver` | سواق النص نقل | "عربية نص نقل" / "Egyptian pickup truck driver" | Sleeveless shirt, sunburned arm, loaded small pickup |
| `double_parker` | اللى قافل على عربيتك | "صف تاني القاهرة" / "Egyptian man house clothes tea" | House clothes, tea glass, keys, slow walk |
| `learner_driver` | الست اللى بتتعلم السواقة | "مدرسة تعليم قيادة مصر" / "driving school Egypt" | Sunglasses, colorful scarf, learner "L" sign, cones |
| `freska` | الراجل بتاع الفريسكا | "بياع فريسكا" / "freska seller beach Egypt" | Straw hat, metal freska box on shoulder, sun-tanned |
| `roba_bekya` | الراجل بتاع الروبابيكيا | "روبابيكيا عربية كارو" / "roba bekya cart Cairo" | Cart with junk, loudspeaker, sack, donkey or tricycle |
| `veg_seller` | بياع عربية الخضار | "عربية خضار في الشارع" / "Cairo vegetable cart vendor" | Wooden cart, hand scale, tomatoes and onions |
| `amin_shorta` | أمين الشرطة | "زي أمين شرطة" / "Egyptian traffic police uniform" | Uniform, radio, notepad, sunglasses (no weapon) |
| `madam_afaf` | مدام عفاف | "موظفة حكومية مكتب ملفات" / "Mogamma Cairo office" | Cardigan, glasses on chain, tea glass, file towers, stamp |

### 5.5 Character Art Pipeline (2D, simple)

To keep the art workload small, each character uses **8 key poses** instead of full frame-by-frame animation. The engine animates between them with code: squash and stretch, bobbing, quick snaps, shake on hit, and motion-blur smears on attacks. This "cartoon puppet" style fits the dark comedy tone and is fast to produce.

**Files per character** (folder `/public/assets/chars/<id>/`):

| File | Pose | Also used for |
|---|---|---|
| `idle.png` | Fighting stance, facing right | Idle bob, crouch (squashed), walk (bob + tilt) |
| `walk.png` | Mid-step | Alternates with idle for walking |
| `punch.png` | Arm fully extended | Light/heavy punch, punch-based specials |
| `kick.png` | Leg extended | Light/heavy kick, jump attacks |
| `special.png` | Signature move pose with key prop (whistle, slipper, stamp...) | All specials and the super |
| `hit.png` | Getting hit, face squashed | Hit reaction, block (tinted + shield flash) |
| `ko.png` | Lying down, dizzy | KO |
| `win.png` | Victory pose | Win screen, VS screen |
| `portrait.png` | Head and shoulders, expressive | Character select, HUD, super cut-in |

**Image rules:** 1024 x 1024 PNG, full body, character facing **right**, feet touching the bottom center, **solid pure green background (#00FF00)**. The game removes the green at load time (chroma key in a canvas pass), so the image generator does not need to support transparency. The engine flips the sprite for the left side.

**Consistency tip:** generate `idle.png` first. Then generate every other pose by giving the image model the `idle.png` as a reference image and asking for "the same character, same clothes, same colors, now in pose X". Gemini's image model in AI Studio supports this kind of reference editing.

**Shared style prompt** (put at the start of every image prompt):

> 2D cartoon caricature character for a street fighting video game, in the style of classic Egyptian newspaper caricature, big expressive head, exaggerated funny facial features, thick black outlines, flat bright colors with one shadow tone, full body, facing right, feet at the bottom center, solid pure green #00FF00 background, no text, no logos, no watermark, invented face, not a real person.

**Per-character prompt (add after the shared style prompt):**

| ID | Character description for the image prompt |
|---|---|
| `citizen` | Tired Egyptian man in his mid-30s, dark circles under his eyes, messy black hair, short beard stubble, cheap light-blue office shirt half tucked in, loose red tie, grey trousers, black shoes, phone sticking out of shirt pocket, holding a plastic bag of baladi bread, fists raised, frustrated face. |
| `street_sayes` | Skinny young Egyptian street parking attendant, oversized orange reflective vest, whistle on a string around his neck, dirty rag over one shoulder, backwards cap, plastic sandals, one arm waving cars in, sly grin, missing tooth. |
| `work_sayes` | Older Egyptian parking attendant with a thick grey mustache, faded blue uniform, plastic ID badge, receipt booklet in one hand, white plastic chair beside him, bored but stubborn face. |
| `telecom_agent` | Young Egyptian customer service employee in a red polo shirt with an invented simple logo, headset with microphone, lanyard ID card, wearing red boxing gloves, polite fake smile, boxer stance. |
| `angry_neighbor` | Big-bellied Egyptian man in his 50s, white sleeveless undershirt, striped pajama pants, plastic slippers, towel on his shoulder, wet hair, furious red face, holding one slipper ready to throw. |
| `grocer` | Middle-aged Egyptian grocery shop owner, glasses pushed up on his forehead, green apron, calculator in apron pocket, mouth wide open shouting, pointing finger. |
| `bawab` | Tall, wide Egyptian building doorman, brown galabeya, white scarf wrapped on his head, prayer beads in hand, lifting a wooden bench (dekka) over his shoulder, calm but huge. |
| `bawab_wife` | Egyptian doorman's wife, colorful galabeya, headscarf, holding a laundry basket on her hip and a wooden spoon, plastic slipper in the other hand, sharp suspicious look, confident and funny (not humiliating). |
| `bawab_kids` | Three small mischievous Egyptian kids standing together, oversized t-shirts, plastic sandals, one holding a plastic football, one with a slingshot, one licking an ice pop, cheeky grins (cute, harmless). |
| `car_abandoner` | Egyptian man in a polo shirt and sunglasses, talking on his phone, spinning car keys on one finger, holding up one finger meaning "one minute", relaxed annoying smile. |
| `wrong_way_driver` | Tough Egyptian pickup truck driver, sleeveless shirt, one very sunburned arm, toothpick in mouth, thick mustache, charging forward shoulder first. |
| `double_parker` | Egyptian man in house clothes (vest and track pants), plastic slippers, holding a small glass of tea and a key ring, sleepy face, walking very slowly. |
| `learner_driver` | Confident Egyptian woman in big sunglasses and a colorful headscarf, holding a car steering wheel like a weapon, a red "L" learner sign on her back, determined face, funny and cool (not humiliating). |
| `freska` | Skinny sun-tanned Egyptian freska seller, straw hat, faded t-shirt, rolled-up pants, barefoot, metal freska box on his shoulder, holding a freska wafer like a frisbee, energetic smile. |
| `roba_bekya` | Old Egyptian roba bekya man, worn galabeya, cloth cap, big sack on his back, holding a small loudspeaker, wiry and tough, shouting. |
| `veg_seller` | Strong Egyptian street vegetable seller, rolled-up sleeves, holding a hand scale in one hand and a tomato in the other, wooden cart of vegetables behind him, loud cheerful face. |
| `amin_shorta` | Big Egyptian police officer caricature with a thick mustache, sunglasses, uniform with an invented badge, radio on his chest, notepad and pen in hand, no weapon, stern comic face. |
| `madam_afaf` | Middle-aged Egyptian government employee, big glasses on a beaded chain, beige cardigan, long skirt, neat headscarf, glass of mint tea in one hand, big rubber stamp in the other, unimpressed bored look, tower of brown paper files tied with string beside her. |

**Stage backgrounds** (folder `/public/assets/stages/<stageId>/`): 4 layers per stage, each 2560 x 720 PNG: `sky.png`, `far.png`, `near.png` (with green #00FF00 sky area for chroma key), `ground.png`. Prompt style: "2D cartoon background for a fighting game, Egyptian caricature style, thick outlines, flat colors, [stage description], wide panoramic, no characters, no text, no real shop names or logos."

---

## 6. Home Neighborhoods (Starting Locations)

The player picks one at the start of Story Mode. Each neighborhood changes the **building style, color grading, street props, background NPCs and ambient sound** of the morning stages (stages 1 to 4) and the final night stage.

| Neighborhood | Visual identity to build |
|---|---|
| **إمبابة (Imbaba)** | Dense red-brick unfinished buildings, narrow streets, tuk-tuks, cables between balconies, small mosques, laundry hanging, kids playing football. |
| **العتبة (Ataba)** | Old downtown, crowded market, khedivial-style old buildings with arches, street vendors everywhere, very busy pedestrians, buses. |
| **كوبري القبة (Kobri El Qobba)** | Older middle-class apartment blocks, trees along the street, the metro line passing, classic Cairo balconies. |
| **عزبة النخل (Ezbet El Nakhl)** | Informal brick buildings, unpaved side streets, the metro line nearby, palm trees, very local feel. |
| **مدينة نصر (Nasr City)** | Wide streets, repeating concrete residential blocks, malls, lots of cars, big parking problems. |
| **بولاق (Bulaq)** | Historic old buildings mixed with workshops, spare parts shops, narrow lanes, Nile and towers visible in the background. |
| **الوراق (Al-Warraq)** | Nile island feel, ferry boats, farmland edges, mixed brick houses, palm trees, river at the edge of the stage. |

**Shared "Cairo DNA" for every stage (procedurally placed):**
- Satellite dishes on rooftops, water tanks, AC units, tangled cables.
- Balconies with laundry and plants, some with people watching the fight and cheering.
- Street cats, a few pigeon towers on rooftops.
- Tuk-tuks, microbuses and old cars in the background.
- Ambient sound loop: car horns, call of a street vendor, distant mahraganat music, birds in the morning, crickets at night.
- Arabic shop signs made with canvas textures generated in code (e.g. "سوبر ماركت الأمانة", "مكوجي", "عصير قصب"). All shop names must be fictional.

---

## 7. Story Mode Stage Order (the Day)

### 7.1 Timeline

| Time | Stage | Opponent | Location |
|---|---|---|---|
| 06:00 AM | الميه السخنة | الجار الغضبان | Your building stairwell (your neighborhood) |
| 06:40 AM | الأسانسير | البواب | Building entrance (your neighborhood) |
| 06:55 AM | الكورة والعيش | ولاد البواب (mini-game) | Building entrance (your neighborhood) |
| 07:10 AM | السطوح | مرات البواب (optional bonus, triggered if you go up to check the water tank) | Rooftop |
| 07:20 AM | قافل عليا | الراجل اللى راكن عربيته و قافل على عربيتك | Under your building |
| 07:30 AM | عشرين جنيه | السايس فى الشارع | Street of your neighborhood |
| 07:50 AM | عكسي | سواق النص نقل اللى جاى عكسى | Main road / bridge |
| 08:10 AM | نص الشارع | الراجل اللى سايب عربيته فى نص الشارع | Narrow alley shortcut |
| 08:40 AM | باركينج الشغل | السايس عند الشغل | Office parking, Nasr City or downtown |
| 11:00 AM | الدور التالت | مدام عفاف بتاعت الدور التالت | Government office building (he takes 2 hours off work to renew a document) |
| 01:00 PM | الفاتورة | خدمة عملاء فوضافون | Telecom branch (lunch break) |
| 03:00 PM | التجربة | الست اللى بتتعلم السواقة جديد | Road on the way back |
| 04:00 PM | الخضار | بياع عربية الخضار | Market street in Ataba |
| 04:30 PM | الروبابيكيا | الراجل بتاع الروبابيكيا | Old alley in Bulaq |
| 05:30 PM | الكورنيش | الراجل بتاع الفريسكا | Corniche at sunset |
| 08:00 PM | السوبر ماركت | صاحب السوبر ماركت اللى على طول بيزعق | Neighborhood supermarket |
| 11:30 PM | الكمين | أمين الشرطة (Final Boss) | Night checkpoint under a bridge |
| 12:30 AM | Ending | (no fight) | Home: no water, sleep, "بكرة نفس اليوم" |

### 7.2 Dark comedy choices ("ادفع ولا اتخانق؟")
Before some fights (Parking Boy, Work Parking, Doorman, Police checkpoint) show a **choice popup**:
- **"ادفع"** (Pay): costs money from the money meter, skips the fight, but a sarcastic caption appears ("وفرت خناقة... وخسرت كرامتك"). Paying too often gives the "Broke Ending".
- **"اتخانق"** (Fight): starts the fight.

For **مدام عفاف** the choice is different, because paying does not work in her office:
- **"استنى في الطابور"** (Wait in the queue): skips the fight but the day clock jumps forward 3 hours, with the caption "خلصت الورقة... وخلص اليوم". This pushes the player toward the Late Ending.
- **"اتخانق"** (Fight): starts the fight.

### 7.3 Endings
- **True Ending:** beat every stage, gets home, no water, sleeps smiling: "بكرة نفس اليوم".
- **Late Ending:** lost too much time: boss yells, screen "اتخصم منك يوم".
- **Broke Ending:** money hits 0: he walks home because he can't pay for the microbus.

### 7.4 Comic cutscenes
- Between stages: 2 to 3 comic-book panels (character sprites in poses over the stage background, a halftone dot overlay and speech bubbles).
- Example before the Customer Service stage:
  - Panel 1: The Citizen looks at his phone: "فاتورة ٢٠٠٠ جنيه؟! أنا مكلمتش حد!"
  - Panel 2: In the branch, the agent: "السيستم بيقول إنك اتكلمت يا فندم"
  - Panel 3: Both put on boxing gloves. Text: "الجولة الأولى".

---

## 8. Screens and UI Flow

1. **Splash:** Cairo skyline at dawn, call to prayer-free ambient (birds, first car horns), logo "خناقة كل يوم" in Lalezar font, shaking slightly.
2. **Main Menu:** background is an animated 2D rooftop with satellite dishes and laundry moving in the wind. Buttons: "يوم جديد" (Story), "الكل ضد الكل" (Arcade), "خناقة ودية" (Versus), "الإحماء" (Training), "الإعدادات", "English".
3. **Neighborhood Select (Story):** a stylized hand-drawn map of Cairo with pins for the 7 neighborhoods. Hovering a pin shows a preview of the building.
4. **Character Select (Arcade/Versus):** 6 x 3 grid of portraits (18 characters) (each portrait plays the character's idle animation). Selected character appears large on the left with name, "style" tag and a catchphrase bubble. P2 on the right.
5. **Stage Select (Versus):** cards for each arena.
6. **VS Screen:** split screen, both characters in poses, big "ضد" in the middle, catchphrases.
7. **Fight HUD:** health bars ("الأعصاب") at top with portraits, round wins as small "شبشب" icons, timer as a wall clock in the center, super meters ("الصبر") at bottom, combo counter on the side, day clock and money (Story only) at top-center.
8. **Results:** winner pose, loser in KO pose, stats (max combo, damage, time), "كمّل" / "تاني" / "القائمة".
9. **Pause:** Resume, Move List, Settings, Quit.
10. **Settings:** volume (music, SFX), graphics quality (Low/Medium/High), touch control size, language, difficulty (سهل / عادي / قاهري "Cairene" for hard).

---

## 9. Visual Style

- **Rendering:** flat cartoon sprites with thick outlines, crisp scaling (sprites drawn at 2x and displayed at 1x), and a light paper-grain overlay so the whole game feels like a moving caricature page.
- **Resolution:** design at 1280 x 720, scale to fit any screen with letterboxing.
- **Color grading by time of day** via a full-screen tint layer and per-layer tint (very important, it tells the story of the day):
  - 06:00 to 08:00: soft orange dawn, long shadows, light haze.
  - 09:00 to 15:00: harsh white Cairo noon, slight dusty yellow tint, heat shimmer.
  - 16:00 to 18:00: golden hour, warm.
  - 19:00 to midnight: blue night, yellow sodium street lights, neon shop signs.
- **Dust and pollution particle layer** always on, lightly.
- **Hit effects:** comic "POW" style bursts with **Arabic onomatopoeia** text: "طاخ!", "بوم!", "ترااخ!", "طررر!".
- **Camera:** smooth side pan, a quick zoom-in on round start, zoom and slow-motion on KO, and for supers the screen darkens and a big character cut-in portrait slides across (like Street Fighter super art).
- **Crowd:** background NPC sprites (simple 2 to 3 frame loops) on balconies and sidewalks who cheer, film with phones (a tiny phone light), and shout random lines in speech bubbles: "اضربه!", "صوّر صوّر!", "حد يفصلهم!".

---

## 10. Audio (all procedural via Web Audio API)

- **Music:** a procedural **mahraganat-style beat** for fights (kick, clap, synth lead with an oriental scale such as Hijaz), a calmer **oud-like pluck loop** for menus, a tense version for the boss fight. Tempo increases in the final 10 seconds of a round.
- **SFX:** punches (filtered noise bursts), slipper slap (short high snap), car horns (two-tone square wave), whistle (sine sweep), crowd cheer (layered noise), KO bell, coin sounds.
- **Voices:** no recorded voices. Catchphrases appear as speech bubbles with a short "gibberish voice" blip effect (like Animal Crossing), pitched per character.
- Master volume and mute stored in settings.

---

## 11. Optional AI Feature: Dynamic Trash Talk (Gemini)

If `process.env.API_KEY` is available:
- Before each fight, call Gemini (`gemini-2.5-flash` or the latest available Flash model) via `@google/genai` to generate **2 short, funny Egyptian Arabic trash-talk lines** (max 8 words each), one for each fighter, based on: character names, stage, time of day, and who won the last fight.
- System instruction for the model: "You write very short, funny, family-friendly Egyptian Arabic street banter for a comedy fighting game. No insults about religion, family honor, ethnicity, gender or politics. No profanity. Max 8 words per line. Return JSON: {\"p1\": \"...\", \"p2\": \"...\"}."
- Timeout after 2 seconds and fall back to the built-in catchphrases. The game must never wait on the API.

---

## 12. AI Opponent (CPU)

- State machine: Approach, Poke, Block, Punish, Special, Super, Retreat.
- Difficulty affects reaction time (سهل 500ms, عادي 250ms, قاهري 120ms), block rate and combo length.
- Each character has a **personality weighting**: e.g. the Shouting Grocer spams projectiles, the Doorman waits and grabs, the Learner Driver picks random actions 40% of the time, the Double-Parking Guy starts off-screen.
- The boss (أمين الشرطة) has 2 phases: at 50% health he takes off his sunglasses and gains super armor on heavy attacks.

---

## 13. Data Structure (so new characters and stages are easy to add)

Each character is a data object:

```ts
type CharacterDef = {
  id: string;                  // "street_sayes"
  nameAr: string;              // "السايس فى الشارع"
  nameEn: string;              // "Street Parking Boy"
  palette: { skin: string; main: string; accent: string; };
  spriteSheet: string;         // "/assets/chars/street_sayes.png" (Section 5.5)
  portrait: string;            // "/assets/portraits/street_sayes.png"
  props: string[];             // ["whistle", "vest", "rag"]
  stats: { health: number; speed: number; power: number; defense: number; };
  normals: MoveDef[];          // LP, HP, LK, HK, crouch and air versions
  specials: MoveDef[];         // input sequence + frames + damage + effect
  super: MoveDef;
  catchphrases: { intro: string[]; super: string[]; win: string[]; };
  aiProfile: { aggression: number; zoning: number; randomness: number; };
  homeStageId: string;
  specialRules?: "non_violent_minigame" | "starts_offscreen" | "boss_two_phase" | "desk_shield_breakfast_break";
};

type MoveDef = {
  id: string;
  nameAr: string;
  input: string;               // e.g. "down,forward,LP"
  startup: number; active: number; recovery: number; // frames at 60fps
  damage: number;
  hitbox: { limb: string; radius: number; length: number; };
  effect?: "stun" | "slow" | "blind" | "knockdown" | "projectile" | "swap_controls" | "drain_meter";
  projectile?: { sprite: string; speed: number; arc: boolean; };
  frames: { hitbox?: Rect; hurtbox: Rect[] }[]; // per-frame boxes
};

type StageDef = {
  id: string;
  nameAr: string;
  neighborhood?: string;       // for Story morning/night stages
  timeOfDay: "dawn" | "noon" | "golden" | "night";
  props: string[];
  breakables: string[];
  bounds: { left: number; right: number; };
  ambientSound: string;
};
```

---

## 14. Build Phases

**Phase 1: Core fight (must be fun before anything else)**
- One stage (building entrance in Imbaba), two characters (المواطن vs الجار الغضبان).
- Movement, jump, crouch, block, 4 normals, 1 special each, hit detection, health bars, rounds, KO, simple CPU.
- Keyboard controls.
- Placeholder art drawn in code, plus the asset loader with green chroma key (Section 5.5), so real art can be dropped in at any time.

**Phase 2: Full roster**
- All 18 characters (hero + 17) with their unique looks, specials, supers and catchphrases.
- Character Select screen, VS screen, Versus mode, Training mode.
- Special rules for ولاد البواب (non-violent mini-game) the Double-Parking Guy (starts off-screen), and مدام عفاف (desk shield, breakfast break, signature finish).

**Phase 3: Cairo stages**
- All story stages + the 7 neighborhood variants for morning stages.
- Time-of-day color grading, crowd NPCs, breakables, ambient sound.

**Phase 4: Story Mode**
- Neighborhood select map, day clock, money meter, pay-or-fight choices, comic cutscenes, 3 endings, Arcade ladder with boss.

**Phase 5: Polish**
- Procedural music and SFX, hit effects with Arabic onomatopoeia, slow-motion KOs, mobile touch controls, gamepad, settings, localStorage saves, optional Gemini trash talk, performance tuning (texture atlases, object pooling for projectiles and particles, quality presets).

---

## 15. Acceptance Checklist

- [ ] Game loads with no console errors with **zero** art files (placeholders), and automatically uses sprite sheets once they are added to `/public/assets/`.
- [ ] Arabic UI is RTL and uses the Cairo font; English toggle works.
- [ ] All 18 characters are selectable, visually distinct, and each has at least 2 specials and 1 super.
- [ ] مدام عفاف's desk shield, breakfast break and "لازم إمضاء المدير الأول" finish rule all work.
- [ ] ولاد البواب fight contains no punches or kicks against the kids.
- [ ] All 7 neighborhoods produce visibly different morning stages.
- [ ] Story Mode runs from 06:00 AM to the ending with the day clock and money meter working.
- [ ] Pay-or-fight choice appears for the parking, doorman and checkpoint stages.
- [ ] "الصبر" meter fills when taking damage and the "فاض بيا" super triggers.
- [ ] No blood or gore anywhere; all hit effects are comic.
- [ ] All brand names and shop names in the game are fictional or parody.
- [ ] Runs at 60 FPS on a mid-range laptop (High) and is playable on mobile (Low).
- [ ] Touch controls work on mobile and gamepad works on desktop.
- [ ] Game works fully with no API key (Gemini feature falls back to built-in lines).

---

## 16. Content and Tone Guardrails

- Comedy targets **situations and daily frustrations**, not people's religion, class, gender, appearance or origin.
- Female characters (مرات البواب, الست اللى بتتعلم السواقة) are confident and funny, never humiliated. Their KO animations are comic (dizzy stars, sitting down annoyed), not violent.
- Children (ولاد البواب) are never hit (see Section 5.3, #8).
- The Police Officer is a parody of paperwork and bureaucracy only.
- مدام عفاف is a parody of the government paperwork system (stamps, queues, "come back tomorrow"), not a mockery of older women or of any real office. The government building and its signs are fictional.
- Telecom brand is a parody name (فوضافون / Fodafone) with an invented logo.
- No real people, no real company logos, no real shop names.
