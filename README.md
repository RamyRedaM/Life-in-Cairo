<div align="center">

# خناقة كل يوم | Cairo Daily Brawl

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

**A dark-comedy 2D street fighting game about surviving one ordinary day in Cairo.**

![Title screen](docs/screenshots/title.jpg)

</div>

---

## About the Game

**خناقة كل يوم (Cairo Daily Brawl)** follows one tired Cairo citizen through one completely normal, completely exhausting day, from the moment he wakes up at 6:00 AM until he finally falls asleep after midnight.

Every small daily problem turns into a street fight. He fights his neighbor over the hot water, the doorman over the broken elevator, the parking boy over twenty pounds, the customer service agent over a wrong bill, the pickup truck driving the wrong way, and Madame Afaf on the third floor who just wants him to "come back tomorrow".

The humor comes from recognition. Every character, catchphrase, prop and location is something anyone who has lived in Cairo has met in real life, drawn in the style of classic Egyptian newspaper caricature.

> **فوت علينا بكرة** ... and tomorrow, it all starts again.

![Main menu](docs/screenshots/main-menu.jpg)

---

## Features

- **18 playable characters**, each a caricature of a real Cairo street type, with their own specials, super move and Egyptian Arabic catchphrases.
- **Story Mode "يوم جديد"**: a full day from 06:00 AM to midnight, with a day clock, a money meter, comic-panel cutscenes and "pay or fight?" choices.
- **7 home neighborhoods** to start your day from: إمبابة، العتبة، كوبري القبة، عزبة النخل، مدينة نصر، بولاق، الوراق.
- **16 authentic Cairo stages**: building stairwell, rooftop, Ataba vegetable market, the telecom branch, the government office on the third floor, the Nile Corniche at sunset, a night checkpoint under the bridge and more.
- **Arcade Mode "الكل ضد الكل"**: pick any character and fight the whole roster.
- **Versus Mode "خناقة ودية"**: against the computer or a friend on the same keyboard.
- **Training Mode "الإحماء"** to practice combos.
- **Cairo-flavored meters**: your health bar is **"الأعصاب"** (your nerves), and your super meter is **"الصبر"** (your patience). Patience fills up when you get hit, and when it is full you unleash **"فاض بيا!"**
- **Arabic-first interface** (RTL) with an English toggle, procedural mahraganat-style music, and touch controls for mobile.

---

## Screenshots

### Choose your neighborhood
![Neighborhood map](docs/screenshots/neighborhood-map.jpg)

### Choose your fighter
![Character select](docs/screenshots/character-select.jpg)

### Story Mode cutscenes
![Story cutscene](docs/screenshots/story-cutscene.jpg)

### VS screen
![VS screen](docs/screenshots/vs-screen.jpg)

### Fighting in Ataba market
| | |
|---|---|
| ![Fight in Ataba market](docs/screenshots/fight-ataba-market.jpg) | ![Combo hit](docs/screenshots/fight-combo.jpg) |

### The third floor: Madame Afaf, the final form of bureaucracy
![Fight against Madame Afaf](docs/screenshots/fight-madam-afaf.jpg)

---

## The Roster

| # | Character | Style |
|---|---|---|
| 1 | المواطن (The Citizen) | The hero. Balanced all-rounder |
| 2 | السايس فى الشارع | Fast and annoying, whistle attacks |
| 3 | السايس عند الشغل | Defensive, zone control |
| 4 | خدمة عملاء فوضافون | Pure boxer |
| 5 | الجار الغضبان | Heavy brawler, flying slippers |
| 6 | صاحب السوبر ماركت | Shouting sound-wave attacks |
| 7 | البواب | Slow tank, wooden bench (دكة) swings |
| 8 | مرات البواب | Ranged, homing slippers and laundry |
| 9 | ولاد البواب | Prank swarm (the kids are never hit) |
| 10 | الراجل اللى سايب عربيته فى نص الشارع | Counter fighter, "one minute!" |
| 11 | سواق النص نقل اللى جاى عكسى | Rushdown charges |
| 12 | الراجل اللى راكن عربيته و قافل على عربيتك | Starts off-screen, very slow to show up |
| 13 | الست اللى بتتعلم السواقة جديد | Chaotic and unpredictable |
| 14 | الراجل بتاع الفريسكا | Agile and acrobatic |
| 15 | الراجل بتاع الروبابيكيا | Grappler that throws junk |
| 16 | بياع عربية الخضار | Zoning with tomatoes and onions |
| 17 | أمين الشرطة | Final boss, paperwork attacks |
| 18 | مدام عفاف بتاعت الدور التالت | Defensive staller, stamps and "come back tomorrow" |

---

## Controls

| Action | Player 1 | Player 2 |
|---|---|---|
| Move / Jump / Crouch | `W` `A` `S` `D` | Arrow keys |
| Light / Heavy Punch | `J` / `K` | `N` / `M` (or Numpad `1` / `2`) |
| Light / Heavy Kick | `U` / `I` | `O` / `P` (or Numpad `4` / `5`) |
| Block | `L` | `.` (or Numpad `3`) |
| Special moves | `1` `2` `3` | `7` `8` `9` |
| Super "فاض بيا" | `Space` or `J` + `K` | `/` (or Numpad `0`) |
| Taunt "تريقة" | `Q` | |
| Pause | `Esc` | |
| Show hitboxes | `F1` | |

On mobile, on-screen touch controls appear automatically.

---

## Run It Locally

Requirements: [Node.js](https://nodejs.org/) 20+ (or [Bun](https://bun.sh/)).

```bash
git clone https://github.com/RamyRedaM/Life-in-Cairo.git
cd Life-in-Cairo
npm install
npm run dev
```

Then open http://localhost:3000.

To build for production:

```bash
npm run build
npm run preview
```

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- A custom **2D fighting engine** on HTML canvas (`src/engine/Game2DEngine.ts`)
- **Zustand** for game state, **Tailwind CSS** for the UI
- **Web Audio API** for procedural music and sound effects
- AI-generated character and stage art, with green-screen removal at load time (`src/engine/SpriteChromaLoader.ts`)
- Built with **Google AI Studio**

## Project Structure

```
src/
├── App.tsx                 # Screen routing
├── engine/                 # 2D fight engine and sprite loader
├── components/             # Menus, character select, HUD, cutscenes, endings
├── data/characters.ts      # All 18 characters: stats, moves, catchphrases
├── data/stages.ts          # All stages and neighborhoods
├── store/gameStore.ts      # Game state
├── audio/                  # Procedural mahraganat music engine
└── assets/images/          # Character and stage art
```

---

## A Note on Tone

This is a comedy about everyday situations, not about people. All characters are invented caricatures of social types, not real individuals. All brand names, shop names and logos in the game are fictional or parody. There is no blood: hits are slippers, tomatoes, stamps and dust clouds.

## License

Copyright (C) 2026 Ramy Reda

This game is free software: you can redistribute it and/or modify it under the terms of the **GNU General Public License v3.0** as published by the Free Software Foundation.

In short: you can play, study, change and share this game, but any version you share (modified or not) must also be released as open source under the GPL-3.0, with the source code available and this copyright notice kept.

This program is distributed in the hope that it will be fun, but WITHOUT ANY WARRANTY. See the [LICENSE](LICENSE) file for the full text.

---

<div align="center">

Made in Cairo spirit by **Ramy Reda**

</div>
