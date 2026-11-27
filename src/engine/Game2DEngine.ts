import { audioEngine } from '../audio/MahraganatAudioEngine';
import { getCharacter } from '../data/characters';
import { CROWD_SHOUTS_AR, CROWD_SHOUTS_EN, getStage, NEIGHBORHOOD_MAP, NEIGHBORHOODS } from '../data/stages';
import {
  CharacterDef,
  Difficulty,
  FightHudSnapshot,
  GameMode,
  GraphicsQuality,
  Lang,
  MatchResult,
  MoveDef,
  NeighborhoodId,
  StageDef,
} from '../types/game';
import {
  CAIRO_MAP_BG_URL,
  CORNICHE_BG_URL,
  getCachedBackground,
  getCachedCharacterSprite,
  getStageBgUrl,
  loadCharacterSprite,
  loadStageBackground,
  MENU_ROOFTOP_BG_URL,
  preloadCoreAssets,
} from './SpriteChromaLoader';

export type TouchButton =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'block'
  | 'lp'
  | 'hp'
  | 'lk'
  | 'hk'
  | 'sp1'
  | 'sp2'
  | 'sp3'
  | 'superBtn'
  | 'taunt';

export interface FightStartConfig {
  mode: GameMode;
  p1CharId: string;
  p2CharId: string;
  stageId: string;
  neighborhood: NeighborhoodId;
  difficulty: Difficulty;
  quality: GraphicsQuality;
  lang: Lang;
}

type EngineMode = 'menu_rooftop' | 'cairo_map' | 'character_preview' | 'fight';

interface InputSnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  block: boolean;
  lp: boolean;
  hp: boolean;
  lk: boolean;
  hk: boolean;
  sp1: boolean;
  sp2: boolean;
  sp3: boolean;
  superBtn: boolean;
  taunt: boolean;
}

interface Box2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FighterRuntime {
  slot: 1 | 2;
  def: CharacterDef;
  x: number; // world units (-8.5 .. +8.5), converted to virtual 1280x720 pixels
  y: number; // height above ground in world units (>= 0)
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  patience: number;
  roundsWon: number;
  combo: number;
  comboTimer: number;
  state: 'idle' | 'walk' | 'crouch' | 'jump' | 'attack' | 'block' | 'hitstun' | 'knockdown' | 'taunt' | 'win' | 'lose';
  stateFrame: number;
  currentMove: MoveDef | null;
  moveHitConnected: boolean;
  hitFlash: number;
  speechBubble: string | null;
  speechTimer: number;
  tauntCooldown: number;
  status: {
    confused: number;
    blind: number;
    slowed: number;
    sealed: number;
    hasted: number;
    armor: boolean;
    breakfastBreak: boolean;
    breakfastTimer: number;
    nextBreakfastIn: number;
    phase2: boolean;
  };
  // Special character rule states
  deskHp: number;
  kidsOnBench: number;
  honksNeeded: number;
  offscreen: boolean;
  offscreenThrowTimer: number;
  // Squash & stretch puppet animation springs
  scaleX: number;
  scaleY: number;
  tilt: number;
  lungeX: number;
  // AI memory
  aiTimer: number;
  aiGoal: 'approach' | 'retreat' | 'attack' | 'block' | 'idle' | 'taunt';
}

interface Projectile2D {
  owner: 1 | 2;
  mesh: NonNullable<MoveDef['projectile']>['mesh'];
  x: number;
  y: number;
  vx: number;
  vy: number;
  arc: boolean;
  damage: number;
  knockback: number;
  effect?: MoveDef['effect'];
  onomatopoeia: string;
  life: number;
  rot: number;
  color: string;
}

interface Particle2D {
  x: number; // virtual canvas px
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'dust' | 'spark' | 'star' | 'paper' | 'splinter' | 'sweat';
  rot: number;
  vrot: number;
}

interface ImpactBurst2D {
  id: number;
  text: string;
  x: number; // virtual px
  y: number;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface BreakableProp2D {
  id: number;
  kind: 'crate' | 'chair' | 'cone' | 'shisha' | 'dossiers';
  x: number; // world X
  broken: boolean;
}

// Virtual 16:9 canvas coordinates (Spec §6.1: 1280x720 base scaled responsively)
const VW = 1280;
const VH = 720;
const GROUND_Y = 618;
const WORLD_TO_PX = 98; // 1 world unit = 98px horizontally
const WORLD_Y_TO_PX = 95; // 1 world unit = 95px vertically
const GRAVITY = 28;
const JUMP_VELOCITY = 11.4;

// Map pin coordinates (% of 1280x720 on bg_cairo_map)
const CAIRO_MAP_PINS: Record<NeighborhoodId, { x: number; y: number }> = {
  al_warraq: { x: 0.42, y: 0.23 },
  imbaba: { x: 0.34, y: 0.44 },
  bulaq: { x: 0.45, y: 0.56 },
  ataba: { x: 0.62, y: 0.53 },
  kobri_el_qobba: { x: 0.72, y: 0.37 },
  ezbet_el_nakhl: { x: 0.80, y: 0.25 },
  nasr_city: { x: 0.84, y: 0.56 },
};

function emptyInput(): InputSnapshot {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    block: false,
    lp: false,
    hp: false,
    lk: false,
    hk: false,
    sp1: false,
    sp2: false,
    sp3: false,
    superBtn: false,
    taunt: false,
  };
}

function rectsOverlap(a: Box2D, b: Box2D): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * High-performance 60fps 2D Street-Fighter-Style Canvas Engine
 * for خناقة كل يوم | Cairo Daily Brawl
 */
export class Game2DEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private grainPattern: CanvasPattern | null = null;
  private onHudUpdate: (snapshot: FightHudSnapshot) => void;
  private onMatchComplete: (result: MatchResult) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private paused = false;
  private lang: Lang = 'ar';
  private quality: GraphicsQuality = 'high';
  private engineMode: EngineMode = 'menu_rooftop';
  private debugHitboxes = false;

  // Map & Preview states
  private selectedHood: NeighborhoodId = 'imbaba';
  private mapCamX = 0.5;
  private mapCamY = 0.5;
  private mapZoom = 1.08;
  private previewP1Id = 'al_mowaten';
  private previewP2Id: string | null = null;

  // Fight runtime state
  private fightConfig: FightStartConfig | null = null;
  private stageDef: StageDef | null = null;
  private p1: FighterRuntime | null = null;
  private p2: FighterRuntime | null = null;
  private projectiles: Projectile2D[] = [];
  private particles: Particle2D[] = [];
  private bursts: ImpactBurst2D[] = [];
  private breakables: BreakableProp2D[] = [];
  private burstCounter = 1;

  // Camera & Juice
  private camWorldX = 0;
  private camZoom = 1.0;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private hitStopTimer = 0;
  private slowMoTimer = 0;

  // Match phase & announcements
  private roundNumber = 1;
  private roundTimer = 99;
  private phase: 'intro' | 'fighting' | 'round_over' | 'match_over' = 'intro';
  private phaseTimer = 0;
  private announcement: string | null = null;
  private announcementSub: string | null = null;
  private crowdBubble: { text: string; xPct: number } | null = null;
  private crowdTimer = 0;
  private nextCrowdIn = 4;
  private superFlash: { active: boolean; nameAr: string; nameEn: string; attacker: 1 | 2; attackerId: string } | null =
    null;
  private superFlashTimer = 0;
  private specialBanner: string | null = null;
  private matchElapsed = 0;
  private p1MaxCombo = 0;
  private p1DamageDealt = 0;
  private winnerSlot: 1 | 2 | null = null;
  private matchReported = false;
  private hudThrottle = 0;
  private ambientHornTimer = 5;
  private tukTukX = -260;
  private metroX = 1480;
  private gasCylinderWobble = 0;
  private gasCylinderVel = 0;

  // Input tracking
  private keys = new Set<string>();
  private touchState: InputSnapshot = emptyInput();
  private prevP1: InputSnapshot = emptyInput();
  private prevP2: InputSnapshot = emptyInput();

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: FightHudSnapshot) => void,
    onMatchComplete: (result: MatchResult) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onMatchComplete = onMatchComplete;

    this.canvas = document.createElement('canvas');
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas2D context unavailable');
    this.ctx = ctx;

    this.createPaperGrainPattern();
    preloadCoreAssets();
    this.handleResize();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.showMenuRooftop();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private createPaperGrainPattern() {
    const tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    const gctx = tile.getContext('2d');
    if (!gctx) return;
    const img = gctx.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 24;
      img.data[i] = v;
      img.data[i + 1] = v - 6;
      img.data[i + 2] = v - 14;
      img.data[i + 3] = Math.floor(Math.random() * 18);
    }
    gctx.putImageData(img, 0, 0);
    this.grainPattern = this.ctx.createPattern(tile, 'repeat');
  }

  private handleResize = () => {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(240, rect.height || window.innerHeight);
    const maxDpr = this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'F1') {
      e.preventDefault();
      this.debugHitboxes = !this.debugHitboxes;
      if (this.engineMode === 'fight') this.emitHudSnapshot();
      return;
    }
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) &&
      this.engineMode === 'fight'
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  public setTouchButton(btn: TouchButton, pressed: boolean) {
    this.touchState[btn] = pressed;
  }

  public setPaused(p: boolean) {
    this.paused = p;
  }

  public setLanguage(lang: Lang) {
    this.lang = lang;
  }

  public setQuality(q: GraphicsQuality) {
    this.quality = q;
    this.handleResize();
  }

  public showMenuRooftop() {
    this.engineMode = 'menu_rooftop';
    void loadStageBackground(MENU_ROOFTOP_BG_URL);
    void loadCharacterSprite('al_mowaten');
    void loadCharacterSprite('angry_neighbor');
  }

  public showCairoMap(hood: NeighborhoodId) {
    this.engineMode = 'cairo_map';
    this.selectedHood = hood;
    void loadStageBackground(CAIRO_MAP_BG_URL);
  }

  public updateCairoMapSelection(hood: NeighborhoodId) {
    this.selectedHood = hood;
  }

  public showCharacterPreview(p1CharId: string, p2CharId?: string) {
    this.engineMode = 'character_preview';
    this.previewP1Id = p1CharId;
    this.previewP2Id = p2CharId ?? null;
    void loadStageBackground(CORNICHE_BG_URL);
    void loadCharacterSprite(p1CharId);
    if (p2CharId) void loadCharacterSprite(p2CharId);
  }

  public startFight(config: FightStartConfig) {
    this.engineMode = 'fight';
    this.fightConfig = config;
    this.lang = config.lang;
    this.quality = config.quality;
    this.stageDef = getStage(config.stageId);
    this.projectiles = [];
    this.particles = [];
    this.bursts = [];
    this.matchElapsed = 0;
    this.p1MaxCombo = 0;
    this.p1DamageDealt = 0;
    this.winnerSlot = null;
    this.matchReported = false;
    this.roundNumber = 1;
    this.camWorldX = 0;
    this.camZoom = 1;
    this.shakeTime = 0;
    this.hitStopTimer = 0;
    this.slowMoTimer = 0;
    this.superFlash = null;
    this.superFlashTimer = 0;
    this.crowdBubble = null;
    this.tukTukX = -260;
    this.metroX = 1480;
    this.gasCylinderWobble = 0;
    this.gasCylinderVel = 0;

    // Preload fighters & stage bg immediately
    void loadStageBackground(getStageBgUrl(this.stageDef.id));
    void loadCharacterSprite(config.p1CharId);
    void loadCharacterSprite(config.p2CharId);

    const p1Def = getCharacter(config.p1CharId);
    const p2Def = getCharacter(config.p2CharId);
    this.p1 = this.createFighterRuntime(1, p1Def, -2.9, 1);
    this.p2 = this.createFighterRuntime(2, p2Def, 2.9, -1);

    this.spawnStageBreakables();
    this.startRound(1);

    audioEngine.unlock();
    audioEngine.playTrack(this.stageDef.musicTrack);
    audioEngine.setUrgent(false);
  }

  private createFighterRuntime(slot: 1 | 2, def: CharacterDef, x: number, facing: 1 | -1): FighterRuntime {
    const isAfaf = def.specialRules === 'desk_shield_breakfast_break';
    const isDoublePark = def.specialRules === 'starts_offscreen';
    return {
      slot,
      def,
      x,
      y: 0,
      vx: 0,
      vy: 0,
      facing,
      hp: def.stats.health,
      maxHp: def.stats.health,
      patience: 20,
      roundsWon: 0,
      combo: 0,
      comboTimer: 0,
      state: 'idle',
      stateFrame: 0,
      currentMove: null,
      moveHitConnected: false,
      hitFlash: 0,
      speechBubble: null,
      speechTimer: 0,
      tauntCooldown: 0,
      status: {
        confused: 0,
        blind: 0,
        slowed: 0,
        sealed: 0,
        hasted: 0,
        armor: false,
        breakfastBreak: false,
        breakfastTimer: 0,
        nextBreakfastIn: isAfaf ? 18 : 999,
        phase2: false,
      },
      deskHp: isAfaf ? 3 : 0,
      kidsOnBench: 0,
      honksNeeded: isDoublePark ? 5 : 0,
      offscreen: isDoublePark,
      offscreenThrowTimer: 2.2,
      scaleX: 1,
      scaleY: 1,
      tilt: 0,
      lungeX: 0,
      aiTimer: 0.35,
      aiGoal: 'approach',
    };
  }

  private spawnStageBreakables() {
    this.breakables = [];
    if (!this.stageDef) return;
    const kinds: BreakableProp2D['kind'][] =
      this.stageDef.arenaType === 'gov_floor3'
        ? ['dossiers', 'chair', 'dossiers']
        : this.stageDef.arenaType === 'checkpoint'
          ? ['cone', 'cone', 'cone']
          : this.stageDef.arenaType === 'market_street'
            ? ['crate', 'crate', 'chair']
            : ['chair', 'crate', 'shisha'];
    const xs = [-5.4, 0.2, 5.4];
    xs.forEach((x, idx) => {
      this.breakables.push({ id: idx + 1, kind: kinds[idx % kinds.length], x, broken: false });
    });
  }

  private startRound(num: number) {
    if (!this.p1 || !this.p2 || !this.fightConfig) return;
    this.roundNumber = num;
    this.roundTimer = 99;
    this.phase = 'intro';
    this.phaseTimer = 1.65;
    this.projectiles = [];
    this.specialBanner = null;
    audioEngine.setUrgent(false);

    const resetF = (f: FighterRuntime, x: number, facing: 1 | -1) => {
      const isAfaf = f.def.specialRules === 'desk_shield_breakfast_break';
      const isDoublePark = f.def.specialRules === 'starts_offscreen';
      f.x = x;
      f.y = 0;
      f.vx = 0;
      f.vy = 0;
      f.facing = facing;
      f.hp = f.maxHp;
      f.combo = 0;
      f.comboTimer = 0;
      f.state = 'idle';
      f.stateFrame = 0;
      f.currentMove = null;
      f.moveHitConnected = false;
      f.hitFlash = 0;
      f.scaleX = 1;
      f.scaleY = 1;
      f.tilt = 0;
      f.lungeX = 0;
      f.status = {
        confused: 0,
        blind: 0,
        slowed: 0,
        sealed: 0,
        hasted: 0,
        armor: false,
        breakfastBreak: false,
        breakfastTimer: 0,
        nextBreakfastIn: isAfaf ? 18 : 999,
        phase2: false,
      };
      f.deskHp = isAfaf ? 3 : 0;
      f.kidsOnBench = 0;
      f.honksNeeded = isDoublePark ? 5 : 0;
      f.offscreen = isDoublePark;
      f.offscreenThrowTimer = 2.0;
    };

    resetF(this.p1, -2.9, 1);
    resetF(this.p2, 2.9, -1);

    // Intro catchphrases
    const p1Intro = this.lang === 'ar' ? this.p1.def.catchphrases.intro[0] : this.p1.def.catchphrases.introEn[0];
    const p2Intro = this.lang === 'ar' ? this.p2.def.catchphrases.intro[0] : this.p2.def.catchphrases.introEn[0];
    this.say(this.p1, p1Intro, 2.5);
    this.say(this.p2, p2Intro, 2.5);

    this.announcement =
      this.fightConfig.mode === 'training'
        ? this.lang === 'ar'
          ? 'الإحماء — أنبوبة البوتاجاز'
          : 'TRAINING — GAS CYLINDER'
        : this.lang === 'ar'
          ? `الجولة ${num}`
          : `ROUND ${num}`;
    this.announcementSub = this.lang === 'ar' ? 'استعد للخناقة...' : 'GET READY...';
    audioEngine.playKoBell();
    this.emitHudSnapshot();
  }

  private say(f: FighterRuntime, text: string, duration = 2.1) {
    f.speechBubble = text;
    f.speechTimer = duration;
    audioEngine.playVoiceBlip(f.def.voicePitch);
  }

  private loop = (now: number) => {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (!this.paused) {
      this.elapsed += rawDt;
      if (this.engineMode === 'cairo_map') {
        this.updateCairoMap(rawDt);
      } else if (this.engineMode === 'fight') {
        this.updateFight(rawDt);
      }
    }

    this.render();
  };

  private updateCairoMap(dt: number) {
    const pin = CAIRO_MAP_PINS[this.selectedHood] ?? { x: 0.5, y: 0.5 };
    const k = Math.min(1, dt * 5);
    this.mapCamX += (pin.x - this.mapCamX) * k;
    this.mapCamY += (pin.y - this.mapCamY) * k;
    this.mapZoom += (1.16 - this.mapZoom) * k;
  }

  private readP1Input(): InputSnapshot {
    const k = this.keys;
    const t = this.touchState;
    const inp: InputSnapshot = {
      left: k.has('KeyA') || t.left,
      right: k.has('KeyD') || t.right,
      up: k.has('KeyW') || t.up,
      down: k.has('KeyS') || t.down,
      block: k.has('KeyL') || t.block,
      lp: k.has('KeyJ') || t.lp,
      hp: k.has('KeyK') || t.hp,
      lk: k.has('KeyU') || t.lk,
      hk: k.has('KeyI') || t.hk,
      sp1: k.has('Digit1') || t.sp1,
      sp2: k.has('Digit2') || t.sp2,
      sp3: k.has('Digit3') || t.sp3,
      superBtn: k.has('Space') || (k.has('KeyJ') && k.has('KeyK')) || t.superBtn,
      taunt: k.has('KeyQ') || t.taunt,
    };

    // Standard Gamepad 0 support (including LB for Taunt)
    const gp = navigator.getGamepads ? navigator.getGamepads()[0] : null;
    if (gp) {
      if (gp.axes[0] < -0.35 || gp.buttons[14]?.pressed) inp.left = true;
      if (gp.axes[0] > 0.35 || gp.buttons[15]?.pressed) inp.right = true;
      if (gp.axes[1] < -0.45 || gp.buttons[12]?.pressed) inp.up = true;
      if (gp.axes[1] > 0.45 || gp.buttons[13]?.pressed) inp.down = true;
      if (gp.buttons[2]?.pressed) inp.lp = true;
      if (gp.buttons[3]?.pressed) inp.hp = true;
      if (gp.buttons[0]?.pressed) inp.lk = true;
      if (gp.buttons[1]?.pressed) inp.hk = true;
      if (gp.buttons[5]?.pressed) inp.block = true;
      if (gp.buttons[4]?.pressed) inp.taunt = true;
      if (gp.buttons[6]?.pressed && gp.buttons[7]?.pressed) inp.superBtn = true;
    }

    if (this.fightConfig?.mode !== 'versus_2p') {
      if (k.has('ArrowLeft')) inp.left = true;
      if (k.has('ArrowRight')) inp.right = true;
      if (k.has('ArrowUp')) inp.up = true;
      if (k.has('ArrowDown')) inp.down = true;
    }

    return inp;
  }

  private readP2Input(): InputSnapshot {
    const k = this.keys;
    return {
      left: k.has('ArrowLeft'),
      right: k.has('ArrowRight'),
      up: k.has('ArrowUp'),
      down: k.has('ArrowDown'),
      block: k.has('Numpad3') || k.has('Period'),
      lp: k.has('Numpad1') || k.has('KeyN'),
      hp: k.has('Numpad2') || k.has('KeyM'),
      lk: k.has('Numpad4') || k.has('KeyO'),
      hk: k.has('Numpad5') || k.has('KeyP'),
      sp1: k.has('Numpad7') || k.has('Digit7'),
      sp2: k.has('Numpad8') || k.has('Digit8'),
      sp3: k.has('Numpad9') || k.has('Digit9'),
      superBtn: k.has('Numpad0') || k.has('Slash'),
      taunt: k.has('Comma'),
    };
  }

  private computeAiInput(ai: FighterRuntime, target: FighterRuntime, dt: number): InputSnapshot {
    const inp = emptyInput();
    if (!this.fightConfig) return inp;

    if (this.fightConfig.mode === 'training') return inp;
    if (ai.offscreen) return inp;

    const diff = this.fightConfig.difficulty;
    const reactMult = diff === 'easy' ? 0.55 : diff === 'cairene' ? 1.45 : 1.0;

    ai.aiTimer -= dt * reactMult;
    const dist = Math.abs(ai.x - target.x);
    const dirToTarget = target.x > ai.x ? 1 : -1;

    if (ai.aiTimer <= 0) {
      ai.aiTimer = (0.18 + Math.random() * 0.34) / reactMult;
      const r = Math.random();
      const agg = ai.def.aiProfile.aggression;
      const zone = ai.def.aiProfile.zoning;

      if (ai.def.specialRules === 'non_violent_minigame') {
        ai.aiGoal = dist < 2.8 ? 'retreat' : r < 0.45 ? 'attack' : 'approach';
      } else if (target.state === 'attack' && dist < 2.4 && r < (diff === 'cairene' ? 0.55 : 0.3)) {
        ai.aiGoal = 'block';
      } else if (dist > 3.8 && r < zone) {
        ai.aiGoal = 'attack';
      } else if (dist > 2.0 && r < agg + 0.3) {
        ai.aiGoal = 'approach';
      } else if (dist <= 2.3 && r < agg + 0.45) {
        ai.aiGoal = 'attack';
      } else if (r < 0.08 && ai.tauntCooldown <= 0) {
        ai.aiGoal = 'taunt';
      } else {
        ai.aiGoal = r < 0.6 ? 'retreat' : 'idle';
      }
    }

    if (ai.aiGoal === 'approach') {
      if (dirToTarget > 0) inp.right = true;
      else inp.left = true;
      if (Math.random() < 0.014) inp.up = true;
    } else if (ai.aiGoal === 'retreat') {
      if (dirToTarget > 0) inp.left = true;
      else inp.right = true;
      if (Math.random() < 0.015) inp.up = true;
    } else if (ai.aiGoal === 'block') {
      inp.block = true;
    } else if (ai.aiGoal === 'taunt') {
      inp.taunt = true;
      ai.aiGoal = 'idle';
    } else if (ai.aiGoal === 'attack') {
      if (ai.patience >= 100 && Math.random() < 0.5) {
        inp.superBtn = true;
      } else if (dist > 2.8) {
        const pick = Math.random();
        if (pick < 0.4) inp.sp1 = true;
        else if (pick < 0.72) inp.sp2 = true;
        else inp.sp3 = true;
      } else {
        const pick = Math.random();
        if (pick < 0.25) inp.lp = true;
        else if (pick < 0.48) inp.hp = true;
        else if (pick < 0.68) inp.lk = true;
        else if (pick < 0.84) inp.hk = true;
        else if (pick < 0.94) inp.sp2 = true;
        else inp.sp3 = true;
      }
      ai.aiGoal = 'idle';
    }

    return inp;
  }

  private updateFight(rawDt: number) {
    if (!this.p1 || !this.p2 || !this.stageDef || !this.fightConfig) return;

    // Background animated Cairo elements always move smoothly
    this.tukTukX += rawDt * 185;
    if (this.tukTukX > VW + 340) this.tukTukX = -320;
    this.metroX -= rawDt * 240;
    if (this.metroX < -640) this.metroX = VW + 560;

    // Training mode wobbling gas cylinder physics
    const kSpring = 46;
    const damp = 4.2;
    this.gasCylinderVel += (-kSpring * this.gasCylinderWobble - damp * this.gasCylinderVel) * rawDt;
    this.gasCylinderWobble += this.gasCylinderVel * rawDt;

    // Super flash cut-in freeze
    if (this.superFlashTimer > 0) {
      this.superFlashTimer -= rawDt;
      if (this.superFlashTimer <= 0) {
        this.superFlash = null;
      }
      this.updateParticlesAndBursts(rawDt * 0.35);
      this.emitHudSnapshot();
      return;
    }

    // Hit-stop impact freeze frames (30-75ms)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      this.updateCameraShake(rawDt);
      return;
    }

    const dt = this.slowMoTimer > 0 ? rawDt * 0.28 : rawDt;
    if (this.slowMoTimer > 0) this.slowMoTimer -= rawDt;

    // Phase state machine
    if (this.phase === 'intro') {
      this.phaseTimer -= rawDt;
      if (this.phaseTimer <= 0.65 && this.announcement !== (this.lang === 'ar' ? 'ابدأ الخناقة!' : 'FIGHT!')) {
        this.announcement = this.lang === 'ar' ? 'ابدأ الخناقة!' : 'FIGHT!';
        this.announcementSub = null;
        audioEngine.playWhistle();
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'fighting';
        this.announcement = null;
        this.announcementSub = null;
      }
    } else if (this.phase === 'fighting') {
      this.matchElapsed += dt;

      // Ambient Cairo horns
      this.ambientHornTimer -= rawDt;
      if (this.ambientHornTimer <= 0) {
        this.ambientHornTimer = 6 + Math.random() * 7;
        if (this.stageDef.ambientSound === 'traffic' || this.stageDef.ambientSound === 'morning_cairo') {
          audioEngine.playCarHorn();
        }
      }

      // Balcony crowd shouts
      if (this.crowdTimer > 0) {
        this.crowdTimer -= rawDt;
        if (this.crowdTimer <= 0) this.crowdBubble = null;
      } else {
        this.nextCrowdIn -= rawDt;
        if (this.nextCrowdIn <= 0) {
          this.nextCrowdIn = 4.5 + Math.random() * 4.5;
          const pool = this.lang === 'ar' ? CROWD_SHOUTS_AR : CROWD_SHOUTS_EN;
          this.crowdBubble = {
            text: pool[Math.floor(Math.random() * pool.length)],
            xPct: 22 + Math.random() * 56,
          };
          this.crowdTimer = 2.4;
        }
      }

      // Round countdown timer (disabled in training)
      if (this.fightConfig.mode !== 'training') {
        const prevSec = Math.ceil(this.roundTimer);
        this.roundTimer = Math.max(0, this.roundTimer - dt);
        const curSec = Math.ceil(this.roundTimer);
        if (curSec <= 10 && prevSec > 10) {
          audioEngine.setUrgent(true);
        }
        if (this.roundTimer <= 0) {
          this.resolveTimeOut();
        }
      } else {
        // Training mode auto-refills HP and Patience
        this.p1.patience = Math.min(100, this.p1.patience + dt * 22);
        if (this.p2.hp < this.p2.maxHp && this.p2.state === 'idle') {
          this.p2.hp = Math.min(this.p2.maxHp, this.p2.hp + dt * 35);
        }
      }

      // Inputs
      const p1In = this.readP1Input();
      const p2In =
        this.fightConfig.mode === 'versus_2p'
          ? this.readP2Input()
          : this.computeAiInput(this.p2, this.p1, dt);

      this.updateFighter(this.p1, this.p2, p1In, this.prevP1, dt);
      this.updateFighter(this.p2, this.p1, p2In, this.prevP2, dt);
      this.prevP1 = p1In;
      this.prevP2 = p2In;

      this.updateSpecialRules(dt);
      this.updateProjectiles(dt);
      this.resolveMeleeHits(this.p1, this.p2);
      this.resolveMeleeHits(this.p2, this.p1);
      this.resolveBodyPush();
      this.checkBreakables();
      this.checkRoundEnd();
    } else if (this.phase === 'round_over') {
      this.phaseTimer -= rawDt;
      if (this.phaseTimer <= 0) {
        if (this.p1.roundsWon >= 2 || this.p2.roundsWon >= 2) {
          this.phase = 'match_over';
          this.winnerSlot = this.p1.roundsWon >= 2 ? 1 : 2;
          this.reportMatchResult();
        } else {
          this.startRound(this.roundNumber + 1);
        }
      }
    }

    // Smooth camera tracking midpoint between fighters
    const midX = (this.p1.x + this.p2.x) * 0.5;
    const sep = Math.abs(this.p1.x - this.p2.x);
    const targetZoom = this.slowMoTimer > 0 ? 1.14 : Math.max(0.95, Math.min(1.06, 1.08 - sep * 0.012));
    this.camWorldX += (Math.max(-2.6, Math.min(2.6, midX * 0.65)) - this.camWorldX) * Math.min(1, rawDt * 7);
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, rawDt * 5);

    this.updateCameraShake(rawDt);
    this.updateParticlesAndBursts(rawDt);

    this.hudThrottle += rawDt;
    if (this.hudThrottle >= 0.05) {
      this.hudThrottle = 0;
      this.emitHudSnapshot();
    }
  }

  private updateCameraShake(dt: number) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
  }

  private updateParticlesAndBursts(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'splinter' || p.kind === 'paper' || p.kind === 'sweat') {
        p.vy += (p.kind === 'paper' ? 180 : 620) * dt;
      }
      p.rot += p.vrot * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      b.y -= 26 * dt;
      if (b.life <= 0) {
        this.bursts.splice(i, 1);
      }
    }
  }

  private updateFighter(
    f: FighterRuntime,
    opp: FighterRuntime,
    inp: InputSnapshot,
    prev: InputSnapshot,
    dt: number
  ) {
    // Tick timers & status effects
    if (f.speechTimer > 0) {
      f.speechTimer -= dt;
      if (f.speechTimer <= 0) f.speechBubble = null;
    }
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt * 5);
    if (f.tauntCooldown > 0) f.tauntCooldown = Math.max(0, f.tauntCooldown - dt);
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) f.combo = 0;
    }
    if (f.status.confused > 0) f.status.confused = Math.max(0, f.status.confused - dt);
    if (f.status.blind > 0) f.status.blind = Math.max(0, f.status.blind - dt);
    if (f.status.slowed > 0) f.status.slowed = Math.max(0, f.status.slowed - dt);
    if (f.status.sealed > 0) f.status.sealed = Math.max(0, f.status.sealed - dt);
    if (f.status.hasted > 0) f.status.hasted = Math.max(0, f.status.hasted - dt);

    // Recover spring animation smoothly
    f.scaleX += (1 - f.scaleX) * Math.min(1, dt * 14);
    f.scaleY += (1 - f.scaleY) * Math.min(1, dt * 14);
    f.tilt += (0 - f.tilt) * Math.min(1, dt * 14);
    f.lungeX += (0 - f.lungeX) * Math.min(1, dt * 14);

    // Offscreen (Double Parking Guy before 5 honks)
    if (f.offscreen) {
      f.x = 6.2;
      return;
    }

    // Madame Afaf 5-second Breakfast Break
    if (f.status.breakfastBreak) {
      f.state = 'idle';
      return;
    }

    // Auto-face opponent when grounded and neutral
    if (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'block') {
      f.facing = opp.x >= f.x ? 1 : -1;
    }

    const justPressed = (k: keyof InputSnapshot) => inp[k] && !prev[k];

    // Special: P1 HONK against offscreen Double Parking Guy
    if (
      f.slot === 1 &&
      opp.offscreen &&
      (justPressed('lp') || justPressed('hp') || justPressed('sp1') || justPressed('taunt'))
    ) {
      opp.honksNeeded = Math.max(0, opp.honksNeeded - 1);
      audioEngine.playCarHorn();
      this.spawnImpactBurst(
        this.lang === 'ar' ? `بييييب! (${5 - opp.honksNeeded}/5)` : `HONK! (${5 - opp.honksNeeded}/5)`,
        this.worldToScreenX(f.x),
        GROUND_Y - 210,
        '#facc15'
      );
      f.scaleX = 1.15;
      f.scaleY = 0.9;
      if (opp.honksNeeded <= 0) {
        opp.offscreen = false;
        opp.x = 4.2;
        opp.y = 3.2;
        opp.vy = -2;
        this.say(opp, this.lang === 'ar' ? 'نازل أهو يا عم في إيه!!' : "I'M COMING DOWN ALREADY!!", 2.6);
        this.specialBanner = null;
      }
      return;
    }

    // Hitstun / Knockdown handling
    if (f.state === 'hitstun' || f.state === 'knockdown') {
      f.stateFrame += dt * 60;
      f.x += f.vx * dt;
      f.vx *= Math.pow(0.06, dt);
      const maxFrames = f.state === 'knockdown' ? 38 : 16;
      if (f.stateFrame >= maxFrames && f.y <= 0.01) {
        f.state = 'idle';
        f.stateFrame = 0;
        f.scaleX = 1.14;
        f.scaleY = 0.88;
      }
      this.applyGravityAndBounds(f, dt);
      return;
    }

    // Taunt ("تريقة") — fills 5% of Patience!
    if (f.state === 'taunt') {
      f.stateFrame += dt * 60;
      f.tilt = Math.sin(f.stateFrame * 0.45) * 0.12 * f.facing;
      if (f.stateFrame >= 32) {
        f.state = 'idle';
        f.stateFrame = 0;
      }
      this.applyGravityAndBounds(f, dt);
      return;
    }

    // Active attack frame progression
    if (f.state === 'attack' && f.currentMove) {
      f.stateFrame += dt * 60;
      const m = f.currentMove;
      const total = m.startup + m.active + m.recovery;

      if (f.stateFrame >= m.startup && f.stateFrame <= m.startup + m.active) {
        f.lungeX = f.facing * (m.range > 2.2 ? 32 : 20);
        f.tilt = f.facing * 0.12;
        // Spawn projectile once at startup completion
        if (m.projectile && !f.moveHitConnected) {
          f.moveHitConnected = true;
          this.spawnProjectile(f, m);
        }
        // Madame Afaf teleport special ("روح الشباك اللي جنبه")
        if (m.effect === 'teleport_away' && !f.moveHitConnected) {
          f.moveHitConnected = true;
          this.spawnDustBurst(this.worldToScreenX(f.x), GROUND_Y - 80, '#fde68a', 10);
          f.x = opp.x > 0 ? -4.8 : 4.8;
          this.spawnDustBurst(this.worldToScreenX(f.x), GROUND_Y - 80, '#fde68a', 10);
          this.say(f, this.lang === 'ar' ? 'روح الشباك اللي جنبه!' : 'Go to the next window!', 2.0);
          audioEngine.playWhistle();
        }
      }

      if (f.stateFrame >= total) {
        f.state = 'idle';
        f.currentMove = null;
        f.stateFrame = 0;
        f.status.armor = false;
      }
      this.applyGravityAndBounds(f, dt);
      return;
    }

    // Trigger Super Move ("فاض بيا!")
    if (justPressed('superBtn') && f.patience >= 100 && f.status.sealed <= 0) {
      this.startAttack(f, f.def.superMove, true);
      return;
    }

    // Trigger Taunt ("تريقة" — Q for P1, Comma for P2, LB Gamepad)
    if (justPressed('taunt') && f.y <= 0.05 && f.tauntCooldown <= 0) {
      f.state = 'taunt';
      f.stateFrame = 0;
      f.tauntCooldown = 2.4;
      f.patience = Math.min(100, f.patience + 5);
      f.scaleX = 1.14;
      f.scaleY = 1.08;
      const lines = this.lang === 'ar' ? f.def.catchphrases.intro : f.def.catchphrases.introEn;
      const pick = lines[Math.floor(Math.random() * lines.length)];
      this.say(f, pick, 1.9);
      this.spawnImpactBurst(
        this.lang === 'ar' ? 'تريقة! +5% صبر' : 'TAUNT! +5% PATIENCE',
        this.worldToScreenX(f.x),
        GROUND_Y - 235,
        '#38bdf8'
      );
      this.spawnDustBurst(this.worldToScreenX(f.x), GROUND_Y - 120, '#facc15', 7);
      return;
    }

    // Trigger Specials
    if (f.status.sealed <= 0) {
      if (justPressed('sp1') && f.def.specials[0]) {
        this.startAttack(f, f.def.specials[0], false);
        return;
      }
      if (justPressed('sp2') && f.def.specials[1]) {
        this.startAttack(f, f.def.specials[1], false);
        return;
      }
      if (justPressed('sp3') && f.def.specials[2]) {
        this.startAttack(f, f.def.specials[2], false);
        return;
      }
    }

    // Trigger Normals
    if (justPressed('lp')) {
      this.startAttack(f, f.def.normals.lp, false);
      return;
    }
    if (justPressed('hp')) {
      this.startAttack(f, f.def.normals.hp, false);
      return;
    }
    if (justPressed('lk')) {
      this.startAttack(f, f.def.normals.lk, false);
      return;
    }
    if (justPressed('hk')) {
      this.startAttack(f, f.def.normals.hk, false);
      return;
    }

    // Block
    const holdingBack = (f.facing === 1 && inp.left) || (f.facing === -1 && inp.right);
    if (inp.block || (holdingBack && opp.state === 'attack' && Math.abs(f.x - opp.x) < 3.6)) {
      if (f.y <= 0.05) {
        f.state = 'block';
        f.vx = 0;
        this.applyGravityAndBounds(f, dt);
        return;
      }
    }

    // Horizontal Movement (reversed when confused by Sayes fake directions!)
    let moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (f.status.confused > 0) moveDir = -moveDir;

    const speedMult = (f.status.slowed > 0 ? 0.55 : 1) * (f.status.hasted > 0 ? 1.38 : 1);
    const moveSpeed = 5.4 * f.def.stats.speed * speedMult;

    if (inp.down && f.y <= 0.05) {
      f.state = 'crouch';
      f.vx = 0;
    } else if (moveDir !== 0) {
      f.vx = moveDir * moveSpeed;
      f.x += f.vx * dt;
      if (f.y <= 0.05) {
        f.state = 'walk';
        f.tilt = moveDir * 0.05;
      }
    } else {
      f.vx = 0;
      if (f.y <= 0.05) f.state = 'idle';
    }

    // Jump
    if (justPressed('up') && f.y <= 0.05) {
      f.vy = JUMP_VELOCITY;
      f.y = 0.06;
      f.state = 'jump';
      f.scaleX = 0.84;
      f.scaleY = 1.22;
      this.spawnDustBurst(this.worldToScreenX(f.x), GROUND_Y - 8, '#e7d5b8', 6);
    }

    this.applyGravityAndBounds(f, dt);
  }

  private applyGravityAndBounds(f: FighterRuntime, dt: number) {
    if (f.y > 0 || f.vy > 0) {
      f.vy -= GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y <= 0) {
        f.y = 0;
        f.vy = 0;
        f.scaleX = 1.18;
        f.scaleY = 0.82;
        this.spawnDustBurst(this.worldToScreenX(f.x), GROUND_Y - 6, '#e7d5b8', 6);
        if (f.state === 'jump') f.state = 'idle';
      }
    }

    const leftBound = this.stageDef?.bounds.left ?? -7.4;
    const rightBound = this.stageDef?.bounds.right ?? 7.4;
    if (f.x < leftBound) {
      // Wall bounce when launched hard!
      if (f.state === 'knockdown' && f.vx < -5) {
        f.vx = Math.abs(f.vx) * 0.55;
        this.shakeCamera(0.18, 12);
        this.spawnImpactBurst(this.lang === 'ar' ? 'خبطة الحيطة!' : 'WALL BOUNCE!', 110, GROUND_Y - 160, '#fb923c');
      }
      f.x = leftBound;
    }
    if (f.x > rightBound) {
      if (f.state === 'knockdown' && f.vx > 5) {
        f.vx = -Math.abs(f.vx) * 0.55;
        this.shakeCamera(0.18, 12);
        this.spawnImpactBurst(
          this.lang === 'ar' ? 'خبطة الحيطة!' : 'WALL BOUNCE!',
          VW - 110,
          GROUND_Y - 160,
          '#fb923c'
        );
      }
      f.x = rightBound;
    }
  }

  private startAttack(f: FighterRuntime, move: MoveDef, isSuper: boolean) {
    f.state = 'attack';
    f.stateFrame = 0;
    f.currentMove = move;
    f.moveHitConnected = false;
    f.scaleX = 1.14;
    f.scaleY = 0.92;

    if (move.effect === 'haste') {
      f.status.hasted = 5.5;
    }
    if (move.effect === 'armor' || (f.status.phase2 && (move.id === 'hp' || move.id === 'hk'))) {
      f.status.armor = true;
    }

    if (isSuper) {
      f.patience = 0;
      this.superFlash = {
        active: true,
        nameAr: move.nameAr,
        nameEn: move.nameEn,
        attacker: f.slot,
        attackerId: f.def.id,
      };
      this.superFlashTimer = 0.92;
      const line = this.lang === 'ar' ? f.def.catchphrases.super[0] : f.def.catchphrases.superEn[0];
      this.say(f, line, 2.5);
      audioEngine.playSuperActivate();
      this.shakeCamera(0.32, 16);
      // Forward surge on super
      f.x += f.facing * 0.65;
    } else {
      audioEngine.playVoiceBlip(f.def.voicePitch * 1.08);
    }
  }

  private spawnProjectile(f: FighterRuntime, move: MoveDef) {
    if (!move.projectile) return;
    const count = move.projectile.count ?? 1;
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? (i - (count - 1) / 2) * 1.4 : 0;
      this.projectiles.push({
        owner: f.slot,
        mesh: move.projectile.mesh,
        x: f.x + f.facing * 0.9,
        y: f.y + 1.35 + (count > 1 ? i * 0.25 : 0),
        vx: f.facing * move.projectile.speed * (0.92 + i * 0.08),
        vy: move.projectile.arc ? 5.2 + spread : spread * 0.5,
        arc: move.projectile.arc,
        damage: Math.max(4, Math.round((move.damage * f.def.stats.power) / Math.max(1, count * 0.72))),
        knockback: move.knockback,
        effect: move.effect,
        onomatopoeia: move.onomatopoeia ?? 'طاخ!',
        life: 2.3,
        rot: 0,
        color: move.projectile.color ?? f.def.palette.accent,
      });
    }
  }

  private updateProjectiles(dt: number) {
    if (!this.p1 || !this.p2) return;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.rot += dt * 11;
      if (pr.arc) {
        pr.vy -= 14.5 * dt;
        if (pr.y < 0.2) {
          pr.y = 0.2;
          pr.vy = Math.abs(pr.vy) * 0.45;
        }
      }

      const target = pr.owner === 1 ? this.p2 : this.p1;
      const attacker = pr.owner === 1 ? this.p1 : this.p2;
      if (!target.offscreen) {
        const projBox = this.getProjectileBox(pr);
        const hurtBox = this.getFighterHurtbox(target);
        if (rectsOverlap(projBox, hurtBox)) {
          this.applyHit(attacker, target, pr.damage, pr.knockback, pr.onomatopoeia, pr.effect, true);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (pr.life <= 0 || Math.abs(pr.x) > 10.5) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private getFighterHurtbox(f: FighterRuntime): Box2D {
    const cx = this.worldToScreenX(f.x);
    const footY = GROUND_Y - f.y * WORLD_Y_TO_PX;
    const h = (f.state === 'crouch' ? 148 : 225) * f.def.bodyScale.height;
    const w = 96 * f.def.bodyScale.width;
    return { x: cx - w * 0.5, y: footY - h, w, h };
  }

  private getActiveHitbox(f: FighterRuntime): Box2D | null {
    if (f.state !== 'attack' || !f.currentMove || f.currentMove.projectile) return null;
    const m = f.currentMove;
    if (f.stateFrame < m.startup || f.stateFrame > m.startup + m.active) return null;
    const cx = this.worldToScreenX(f.x);
    const footY = GROUND_Y - f.y * WORLD_Y_TO_PX;
    const reachPx = m.range * 78;
    const boxW = Math.max(70, reachPx);
    const boxH = 115;
    const x = f.facing === 1 ? cx + 12 : cx - 12 - boxW;
    return { x, y: footY - 175, w: boxW, h: boxH };
  }

  private getProjectileBox(pr: Projectile2D): Box2D {
    const px = this.worldToScreenX(pr.x);
    const py = GROUND_Y - pr.y * WORLD_Y_TO_PX;
    return { x: px - 26, y: py - 26, w: 52, h: 52 };
  }

  private resolveMeleeHits(attacker: FighterRuntime, defender: FighterRuntime) {
    if (defender.offscreen || attacker.moveHitConnected) return;
    const hitbox = this.getActiveHitbox(attacker);
    if (!hitbox) return;
    const hurtbox = this.getFighterHurtbox(defender);
    if (rectsOverlap(hitbox, hurtbox)) {
      attacker.moveHitConnected = true;
      const m = attacker.currentMove!;
      const dmg = Math.max(4, Math.round(m.damage * attacker.def.stats.power));
      this.applyHit(attacker, defender, dmg, m.knockback, m.onomatopoeia ?? 'طاخ!', m.effect, false);
    }
  }

  private applyHit(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    rawDamage: number,
    knockback: number,
    onomatopoeia: string,
    effect: MoveDef['effect'] | undefined,
    isProjectile: boolean
  ) {
    // 1. Training Mode Gas Cylinder Dummy
    if (this.fightConfig?.mode === 'training' && defender.slot === 2) {
      this.gasCylinderVel += attacker.facing * (7 + knockback * 4.5);
      this.p1DamageDealt += rawDamage;
      attacker.combo += 1;
      attacker.comboTimer = 2.0;
      if (attacker.combo > this.p1MaxCombo) this.p1MaxCombo = attacker.combo;
      audioEngine.playHit(rawDamage >= 12);
      this.hitStopTimer = 0.04;
      this.shakeCamera(0.12, 8);
      this.spawnImpactBurst(this.lang === 'ar' ? 'رِننن!!' : 'CLANG!!', this.worldToScreenX(defender.x), GROUND_Y - 190, '#22d3ee');
      this.spawnDustBurst(this.worldToScreenX(defender.x), GROUND_Y - 110, '#facc15', 9);
      return;
    }

    // 2. Non-Violent Mini-Game for Bawab's Kids ("ولاد البواب") — zero violence!
    if (defender.def.specialRules === 'non_violent_minigame') {
      if (attacker.slot === 1) {
        defender.kidsOnBench = Math.min(3, defender.kidsOnBench + 1);
        defender.x = defender.x > 0 ? -3.4 : 3.4;
        defender.scaleX = 1.2;
        defender.scaleY = 0.85;
        attacker.patience = Math.min(100, attacker.patience + 18);
        audioEngine.playWhistle();
        this.spawnImpactBurst(
          this.lang === 'ar' ? `أقعد على الدكة! (${defender.kidsOnBench}/3)` : `SEATED! (${defender.kidsOnBench}/3)`,
          this.worldToScreenX(defender.x),
          GROUND_Y - 190,
          '#34d399'
        );
        this.say(
          attacker,
          this.lang === 'ar' ? 'أقعد يا ابني بلاش شقاوة!' : 'Sit on the bench kiddo!',
          1.8
        );
        defender.hp = Math.max(1, Math.round(defender.maxHp * (1 - defender.kidsOnBench / 3)));
        if (defender.kidsOnBench >= 3) {
          defender.hp = 0;
        }
      }
      return;
    }

    // 3. Madame Afaf Breakfast Break ("الموظفة في الفطار" — completely immune!)
    if (defender.status.breakfastBreak) {
      audioEngine.playBlock();
      this.spawnImpactBurst(
        this.lang === 'ar' ? 'في الفطار!' : 'ON BREAK!',
        this.worldToScreenX(defender.x),
        GROUND_Y - 210,
        '#fde047'
      );
      return;
    }

    // 4. Madame Afaf 3-Hit Breakable Wooden Desk Shield
    if (defender.def.specialRules === 'desk_shield_breakfast_break' && defender.deskHp > 0 && !isProjectile) {
      defender.deskHp -= 1;
      audioEngine.playBlock();
      this.shakeCamera(0.14, 9);
      this.hitStopTimer = 0.045;
      this.spawnDustBurst(this.worldToScreenX(defender.x) - defender.facing * 50, GROUND_Y - 95, '#b45309', 10);
      if (defender.deskHp === 0) {
        this.spawnImpactBurst(
          this.lang === 'ar' ? 'المكتب اتكسر!!' : 'DESK BROKEN!!',
          this.worldToScreenX(defender.x),
          GROUND_Y - 200,
          '#f97316'
        );
        this.say(defender, this.lang === 'ar' ? 'يا نهار أسود الدوسيهات!!' : 'MY DOSSIERS!!', 2.2);
      } else {
        this.spawnImpactBurst(
          this.lang === 'ar' ? `درع المكتب (${defender.deskHp}/3)` : `DESK (${defender.deskHp}/3)`,
          this.worldToScreenX(defender.x),
          GROUND_Y - 195,
          '#fbbf24'
        );
      }
      return;
    }

    // Standard Block Check
    if (defender.state === 'block' && effect !== 'drain_meter') {
      const chip = Math.max(1, Math.round(rawDamage * 0.18));
      defender.hp = Math.max(1, defender.hp - chip);
      defender.vx = attacker.facing * knockback * 2.2;
      defender.patience = Math.min(100, defender.patience + 4);
      audioEngine.playBlock();
      this.hitStopTimer = 0.03;
      this.spawnImpactBurst(this.lang === 'ar' ? 'صد!' : 'BLOCK!', this.worldToScreenX(defender.x), GROUND_Y - 180, '#38bdf8');
      this.spawnDustBurst(this.worldToScreenX(defender.x), GROUND_Y - 130, '#38bdf8', 7);
      return;
    }

    // Apply damage
    const finalDmg = Math.max(3, Math.round(rawDamage / Math.max(0.75, defender.def.stats.defense)));
    let nextHp = Math.max(0, defender.hp - finalDmg);

    // Madame Afaf Signature Rule: Cannot be KO'd until her desk is broken ("لازم إمضاء المدير الأول")
    if (defender.def.specialRules === 'desk_shield_breakfast_break' && defender.deskHp > 0 && nextHp <= 0) {
      nextHp = 1;
      this.say(
        defender,
        this.lang === 'ar' ? 'لازم إمضاء المدير الأول! اكسر المكتب!' : 'Need Manager Signature! Break the desk!',
        2.3
      );
    }

    defender.hp = nextHp;
    defender.hitFlash = 1.0;

    // Patience gains ("الصبر")
    attacker.patience = Math.min(100, attacker.patience + (isProjectile ? 6 : 9));
    defender.patience = Math.min(100, defender.patience + 11);

    // Combos & stats
    attacker.combo += 1;
    attacker.comboTimer = 1.85;
    if (attacker.slot === 1) {
      this.p1DamageDealt += finalDmg;
      if (attacker.combo > this.p1MaxCombo) this.p1MaxCombo = attacker.combo;
    }

    // Status effects
    if (effect === 'swap_controls') defender.status.confused = 4.0;
    if (effect === 'blind') defender.status.blind = 2.1;
    if (effect === 'slow') defender.status.slowed = 3.5;
    if (effect === 'seal_specials') defender.status.sealed = 4.5;
    if (effect === 'drain_meter') defender.patience = Math.max(0, defender.patience - 38);

    // Amin El-Shorta Phase 2 trigger at 50% HP
    if (
      defender.def.specialRules === 'boss_two_phase' &&
      !defender.status.phase2 &&
      defender.hp > 0 &&
      defender.hp <= defender.maxHp * 0.5
    ) {
      defender.status.phase2 = true;
      defender.patience = Math.min(100, defender.patience + 45);
      this.shakeCamera(0.32, 16);
      this.say(
        defender,
        this.lang === 'ar' ? 'كده بقى هنقلع النضارة!!' : 'NOW THE SUNGLASSES COME OFF!!',
        2.8
      );
      this.spawnImpactBurst(
        this.lang === 'ar' ? 'المرحلة التانية!!' : 'BOSS PHASE 2!!',
        this.worldToScreenX(defender.x),
        GROUND_Y - 245,
        '#facc15'
      );
      audioEngine.playSuperActivate();
    }

    // Hit reactions (unless armored)
    const heavy = finalDmg >= 12 || effect === 'knockdown';
    if (!defender.status.armor || defender.hp <= 0) {
      defender.state = effect === 'knockdown' || defender.hp <= 0 ? 'knockdown' : 'hitstun';
      defender.stateFrame = 0;
      defender.currentMove = null;
      defender.vx = attacker.facing * (2.6 + knockback * 3.8);
      if (effect === 'knockdown' || defender.hp <= 0) {
        defender.vy = 5.6;
        defender.y = Math.max(defender.y, 0.15);
      }
      defender.scaleX = 0.84;
      defender.scaleY = 1.18;
      defender.tilt = attacker.facing * 0.24;
    }

    // Slapstick VFX & Audio (Zero blood — pure stars, dust, comic burst!)
    if (effect === 'seal_specials') {
      audioEngine.playStamp();
    } else if (onomatopoeia === 'طاخ!' && isProjectile) {
      audioEngine.playSlipperSlap();
    } else {
      audioEngine.playHit(heavy);
    }
    this.hitStopTimer = heavy ? 0.062 : 0.036;
    this.shakeCamera(heavy ? 0.2 : 0.1, heavy ? 13 : 6);

    const hitPxX = this.worldToScreenX((attacker.x + defender.x) * 0.5);
    const hitPxY = GROUND_Y - (defender.y * WORLD_Y_TO_PX + 145);
    this.spawnImpactBurst(onomatopoeia, hitPxX, hitPxY, heavy ? '#f97316' : '#facc15');
    this.spawnHitStars(hitPxX, hitPxY, heavy ? 9 : 5);
  }

  private updateSpecialRules(dt: number) {
    if (!this.p1 || !this.p2) return;
    let banner: string | null = null;

    // 1. Madame Afaf Breakfast Break timer
    if (this.p2.def.specialRules === 'desk_shield_breakfast_break') {
      if (this.p2.status.breakfastBreak) {
        this.p2.status.breakfastTimer -= dt;
        banner =
          this.lang === 'ar'
            ? `☕ الموظفة في الفطار (${Math.ceil(this.p2.status.breakfastTimer)}ث) — مش بتتأثر!`
            : `☕ BREAKFAST BREAK (${Math.ceil(this.p2.status.breakfastTimer)}s) — IMMUNE!`;
        if (this.p2.status.breakfastTimer <= 0) {
          this.p2.status.breakfastBreak = false;
          this.p2.status.nextBreakfastIn = 20;
        }
      } else {
        this.p2.status.nextBreakfastIn -= dt;
        if (this.p2.status.nextBreakfastIn <= 0 && this.p2.hp > 0) {
          this.p2.status.breakfastBreak = true;
          this.p2.status.breakfastTimer = 5.0;
          this.say(this.p2, this.lang === 'ar' ? 'استنى شوية بفطر فول وطعمية!' : 'Hold on, breakfast break!', 3.0);
        }
      }
    }

    // 2. Bawab's Kids non-violent mini-game banner
    if (this.p2.def.specialRules === 'non_violent_minigame') {
      banner =
        this.lang === 'ar'
          ? `⚽ لعبة بلا عنف: اقعد ولاد البواب على الدكة (${this.p2.kidsOnBench}/3)`
          : `⚽ NO-VIOLENCE MINI-GAME: Seat the Kids on the Bench (${this.p2.kidsOnBench}/3)`;
    }

    // 3. Double Parking Guy offscreen honk mechanic
    if (this.p2.offscreen && this.p2.honksNeeded > 0) {
      banner =
        this.lang === 'ar'
          ? `🚗 الراجل فوق في الشقة! اضرب كلاكس (J أو K) ${this.p2.honksNeeded} مرات عشان ينزل!`
          : `🚗 DOUBLE-PARKER IS UPSTAIRS! Press J/K to HONK ${this.p2.honksNeeded} more times!`;
      this.p2.offscreenThrowTimer -= dt;
      if (this.p2.offscreenThrowTimer <= 0) {
        this.p2.offscreenThrowTimer = 2.15;
        // Throws hot tea mug down from balcony!
        this.projectiles.push({
          owner: 2,
          mesh: 'tea',
          x: this.p1.x + (Math.random() - 0.5) * 1.4,
          y: 5.5,
          vx: (Math.random() - 0.5) * 1.2,
          vy: -2.2,
          arc: true,
          damage: 6,
          knockback: 0.4,
          effect: 'slow',
          onomatopoeia: 'شاي سخن!',
          life: 2.2,
          rot: 0,
          color: '#b45309',
        });
      }
    }

    this.specialBanner = banner;
  }

  private resolveBodyPush() {
    if (!this.p1 || !this.p2 || this.p2.offscreen) return;
    const minSep = 1.05;
    const dx = this.p2.x - this.p1.x;
    const dist = Math.abs(dx);
    if (dist < minSep && Math.abs(this.p1.y - this.p2.y) < 1.2) {
      const push = (minSep - dist) * 0.5;
      const sign = dx >= 0 ? 1 : -1;
      this.p1.x -= sign * push;
      this.p2.x += sign * push;
    }
  }

  private checkBreakables() {
    if (!this.p1 || !this.p2) return;
    for (const prop of this.breakables) {
      if (prop.broken) continue;
      const hitP1 = Math.abs(this.p1.x - prop.x) < 0.75 && (this.p1.state === 'knockdown' || this.p1.state === 'attack');
      const hitP2 =
        !this.p2.offscreen &&
        Math.abs(this.p2.x - prop.x) < 0.75 &&
        (this.p2.state === 'knockdown' || this.p2.state === 'attack');
      if (hitP1 || hitP2) {
        prop.broken = true;
        audioEngine.playCrateBreak();
        const px = this.worldToScreenX(prop.x);
        this.spawnDustBurst(px, GROUND_Y - 40, prop.kind === 'dossiers' ? '#d97706' : '#a16207', 12);
        this.spawnImpactBurst(this.lang === 'ar' ? 'ترااخ!' : 'SMASH!', px, GROUND_Y - 105, '#fb923c');
      }
    }
  }

  private resolveTimeOut() {
    if (!this.p1 || !this.p2) return;
    const p1Ratio = this.p1.hp / this.p1.maxHp;
    const p2Ratio = this.p2.hp / this.p2.maxHp;
    const roundWinner: 1 | 2 = p1Ratio >= p2Ratio ? 1 : 2;
    this.finishRound(roundWinner, true);
  }

  private checkRoundEnd() {
    if (!this.p1 || !this.p2 || !this.fightConfig) return;
    if (this.fightConfig.mode === 'training') return;

    if (this.p2.hp <= 0) {
      this.finishRound(1, false);
    } else if (this.p1.hp <= 0) {
      this.finishRound(2, false);
    }
  }

  private finishRound(winner: 1 | 2, timeOut: boolean) {
    if (!this.p1 || !this.p2 || this.phase !== 'fighting') return;
    this.phase = 'round_over';
    this.phaseTimer = 2.35;
    this.slowMoTimer = timeOut ? 0 : 0.85;
    audioEngine.setUrgent(false);

    const w = winner === 1 ? this.p1 : this.p2;
    const l = winner === 1 ? this.p2 : this.p1;
    w.roundsWon += 1;
    w.state = 'win';
    l.state = 'lose';

    const perfect = w.hp >= w.maxHp;
    const winLine = this.lang === 'ar' ? w.def.catchphrases.win[0] : w.def.catchphrases.winEn[0];
    this.say(w, winLine, 2.5);

    this.announcement = timeOut
      ? this.lang === 'ar'
        ? 'الوقت خلص!'
        : 'TIME OVER!'
      : perfect
        ? this.lang === 'ar'
          ? 'بالقاضية — بيرفكت!!'
          : 'PERFECT K.O.!!'
        : this.lang === 'ar'
          ? 'خلاص جاب آخره!'
          : 'K.O.!!';
    this.announcementSub =
      this.lang === 'ar' ? `الفائز: ${w.def.nameAr}` : `WINNER: ${w.def.nameEn}`;

    audioEngine.playKoBell();
    audioEngine.playCrowdCheer();
    this.emitHudSnapshot();
  }

  private reportMatchResult() {
    if (this.matchReported || !this.p1 || !this.p2 || !this.winnerSlot) return;
    this.matchReported = true;
    const result: MatchResult = {
      winner: this.winnerSlot,
      p1Id: this.p1.def.id,
      p2Id: this.p2.def.id,
      p1Rounds: this.p1.roundsWon,
      p2Rounds: this.p2.roundsWon,
      maxCombo: this.p1MaxCombo,
      damageDealt: this.p1DamageDealt,
      elapsedSec: Math.round(this.matchElapsed),
      perfect: this.winnerSlot === 1 && this.p1.hp >= this.p1.maxHp,
      timeOut: this.roundTimer <= 0,
      moneyDelta: this.winnerSlot === 1 ? 25 : -10,
    };
    this.onMatchComplete(result);
  }

  private shakeCamera(duration: number, intensity: number) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnDustBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        size: 6 + Math.random() * 10,
        color,
        alpha: 1,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        kind: i % 3 === 0 ? 'splinter' : 'dust',
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  private spawnHitStars(x: number, y: number, count: number) {
    const colors = ['#facc15', '#fb923c', '#ffffff', '#38bdf8'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 120 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 9 + Math.random() * 8,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        kind: i % 2 === 0 ? 'star' : 'sweat',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 14,
      });
    }
  }

  private spawnImpactBurst(text: string, x: number, y: number, color: string) {
    this.bursts.push({
      id: this.burstCounter++,
      text,
      x: Math.max(120, Math.min(VW - 120, x)),
      y: Math.max(130, Math.min(VH - 120, y)),
      color,
      life: 0.68,
      maxLife: 0.68,
      scale: 1,
    });
  }

  private worldToScreenX(worldX: number): number {
    return VW * 0.5 + (worldX - this.camWorldX) * WORLD_TO_PX;
  }

  private emitHudSnapshot() {
    if (!this.p1 || !this.p2) return;
    const toHud = (f: FighterRuntime) => ({
      id: f.def.id,
      nameAr: f.def.nameAr,
      nameEn: f.def.nameEn,
      hp: Math.ceil(f.hp),
      maxHp: f.maxHp,
      patience: Math.floor(f.patience),
      roundsWon: f.roundsWon,
      combo: f.combo,
      statusEffects: {
        confused: f.status.confused,
        blind: f.status.blind,
        slowed: f.status.slowed,
        sealed: f.status.sealed,
        hasted: f.status.hasted,
        armor: f.status.armor,
        breakfastBreak: f.status.breakfastBreak,
        phase2: f.status.phase2,
      },
      speechBubble: f.speechBubble,
      deskHp: f.def.specialRules === 'desk_shield_breakfast_break' ? f.deskHp : undefined,
      kidsOnBench: f.def.specialRules === 'non_violent_minigame' ? f.kidsOnBench : undefined,
      honksNeeded: f.def.specialRules === 'starts_offscreen' ? f.honksNeeded : undefined,
      offscreen: f.offscreen,
    });

    this.onHudUpdate({
      p1: toHud(this.p1),
      p2: toHud(this.p2),
      roundNumber: this.roundNumber,
      timer: Math.ceil(this.roundTimer),
      announcement: this.announcement,
      announcementSub: this.announcementSub,
      crowdBubble: this.crowdBubble,
      superFlash: this.superFlash,
      hitText: null,
      phase: this.phase,
      specialBanner: this.specialBanner,
      debugHitboxes: this.debugHitboxes,
      p1MaxCombo: this.p1MaxCombo,
      p1DamageDealt: this.p1DamageDealt,
      matchElapsedSec: Math.round(this.matchElapsed),
      winner: this.winnerSlot,
      perfect: this.winnerSlot === 1 && this.p1.hp >= this.p1.maxHp,
      timeOut: this.roundTimer <= 0,
    });
  }

  // =========================================================================
  // RENDERING PIPELINE (1280x720 Virtual Canvas Scaled Crisp to Viewport)
  // =========================================================================

  private render() {
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;

    ctx.save();
    ctx.fillStyle = '#120d0a';
    ctx.fillRect(0, 0, cw, ch);

    // Cover-scale virtual 1280x720 to fill entire screen cleanly with zero black bars
    const scale = Math.max(cw / VW, ch / VH);
    const ox = (cw - VW * scale) * 0.5;
    const oy = (ch - VH * scale) * 0.5;
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    if (this.engineMode === 'menu_rooftop') {
      this.renderMenuRooftop(ctx);
    } else if (this.engineMode === 'cairo_map') {
      this.renderCairoMap(ctx);
    } else if (this.engineMode === 'character_preview') {
      this.renderCharacterPreview(ctx);
    } else if (this.engineMode === 'fight') {
      this.renderFight(ctx);
    }

    // Subtle Editorial Newspaper Paper-Grain Overlay (Spec §5.3)
    if (this.grainPattern) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = this.grainPattern;
      ctx.fillRect(0, 0, VW, VH);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawCoverImage(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement | null,
    parallaxPx = 0,
    extraScale = 1.12
  ) {
    if (!img || !img.complete || img.naturalWidth === 0) {
      const grad = ctx.createLinearGradient(0, 0, 0, VH);
      grad.addColorStop(0, '#c2410c');
      grad.addColorStop(0.55, '#f59e0b');
      grad.addColorStop(1, '#292524');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VW, VH);
      return;
    }

    const baseScale = Math.max(VW / img.naturalWidth, VH / img.naturalHeight) * extraScale;
    const dw = img.naturalWidth * baseScale;
    const dh = img.naturalHeight * baseScale;
    const dx = (VW - dw) * 0.5 + parallaxPx;
    const dy = (VH - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  private renderMenuRooftop(ctx: CanvasRenderingContext2D) {
    const sway = Math.sin(this.elapsed * 0.45) * 18;
    this.drawCoverImage(ctx, getCachedBackground(MENU_ROOFTOP_BG_URL), sway, 1.12);

    // Golden Cairo Dawn Sunbeams
    ctx.save();
    const glow = ctx.createRadialGradient(VW * 0.72, VH * 0.22, 10, VW * 0.72, VH * 0.22, 460);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VW, VH);

    // Flying Cairo rooftop pigeons in the morning sky
    ctx.strokeStyle = '#291d14';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) {
      const bx = ((this.elapsed * (42 + i * 9) + i * 240) % (VW + 120)) - 60;
      const by = 110 + i * 26 + Math.sin(this.elapsed * 3.5 + i) * 12;
      const wing = Math.sin(this.elapsed * 11 + i * 1.4) * 7;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by - wing);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 12, by - wing);
      ctx.stroke();
    }
    ctx.restore();

    // Animated Rooftop Idle Face-Off: Al-Mowaten (left) vs Angry Neighbor (right)
    const bob1 = Math.sin(this.elapsed * 4.2) * 5;
    const bob2 = Math.sin(this.elapsed * 4.6 + 1.2) * 5;
    this.drawGroundShadow(ctx, VW * 0.32, 572, 140, 26);
    this.drawGroundShadow(ctx, VW * 0.68, 572, 150, 26);

    this.drawCharacterSprite(ctx, 'al_mowaten', VW * 0.32, 572 + bob1, 285, 1, 1 + Math.sin(this.elapsed * 4.2) * 0.02, 1 - Math.sin(this.elapsed * 4.2) * 0.025, 0, 0);
    this.drawCharacterSprite(ctx, 'angry_neighbor', VW * 0.68, 572 + bob2, 295, -1, 1 + Math.sin(this.elapsed * 4.6) * 0.025, 1 - Math.sin(this.elapsed * 4.6) * 0.025, 0, 0);

    // Subtle top/bottom framing gradient so UI logo & dock read crisply
    const vig = ctx.createLinearGradient(0, 0, 0, VH);
    vig.addColorStop(0, 'rgba(18, 13, 10, 0.38)');
    vig.addColorStop(0.28, 'rgba(18, 13, 10, 0)');
    vig.addColorStop(0.75, 'rgba(18, 13, 10, 0)');
    vig.addColorStop(1, 'rgba(18, 13, 10, 0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VW, VH);
  }

  private renderCairoMap(ctx: CanvasRenderingContext2D) {
    const img = getCachedBackground(CAIRO_MAP_BG_URL);

    ctx.save();
    // Smooth zoom & pan toward selected Cairo neighborhood
    const focusX = (0.5 - this.mapCamX) * 145;
    const focusY = (0.45 - this.mapCamY) * 90;
    ctx.translate(VW * 0.5 + focusX, VH * 0.45 + focusY);
    ctx.scale(this.mapZoom, this.mapZoom);
    ctx.translate(-VW * 0.5, -VH * 0.45);

    this.drawCoverImage(ctx, img, 0, 1.06);

    // Subtle Nile shimmer lines
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const sy = 150 + i * 72 + Math.sin(this.elapsed * 2 + i) * 4;
      const sx = VW * 0.48 + Math.sin(i * 1.3) * 42;
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy);
      ctx.lineTo(sx + 18, sy);
      ctx.stroke();
    }

    // Draw comic district pins for all 7 Cairo neighborhoods
    NEIGHBORHOODS.forEach((hood) => {
      const pos = CAIRO_MAP_PINS[hood.id];
      const px = pos.x * VW;
      const py = pos.y * VH;
      const isSelected = hood.id === this.selectedHood;
      const bounce = isSelected ? Math.abs(Math.sin(this.elapsed * 6.5)) * 12 : 0;

      // Pin shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(px, py + 4, isSelected ? 18 : 11, isSelected ? 7 : 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pin marker
      ctx.save();
      ctx.translate(px, py - bounce);
      ctx.fillStyle = isSelected ? '#facc15' : hood.buildingColor;
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -18, isSelected ? 16 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(8, -8);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // District Arabic/English Label pill
      const label = this.lang === 'ar' ? hood.nameAr : hood.nameEn;
      ctx.font = `900 ${isSelected ? 20 : 14}px Cairo, sans-serif`;
      const tw = ctx.measureText(label).width;
      const bw = tw + 18;
      const bh = isSelected ? 30 : 22;
      ctx.fillStyle = isSelected ? '#16100b' : 'rgba(22, 16, 11, 0.85)';
      ctx.strokeStyle = isSelected ? '#facc15' : '#e5c185';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, -42 - bh, bw, bh, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSelected ? '#facc15' : '#fef3c7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -42 - bh * 0.5 + 1);
      ctx.restore();
    });

    ctx.restore();
  }

  private renderCharacterPreview(ctx: CanvasRenderingContext2D) {
    this.drawCoverImage(ctx, getCachedBackground(CORNICHE_BG_URL), Math.sin(this.elapsed * 0.4) * 14, 1.1);

    // Warm comic backdrop glow behind hero fighter(s)
    ctx.save();
    ctx.fillStyle = 'rgba(18, 13, 10, 0.34)';
    ctx.fillRect(0, 0, VW, VH);

    const bob = Math.sin(this.elapsed * 4.5) * 6;
    const sqX = 1 + Math.sin(this.elapsed * 4.5) * 0.022;
    const sqY = 1 - Math.sin(this.elapsed * 4.5) * 0.025;

    if (this.previewP2Id) {
      this.drawGroundShadow(ctx, VW * 0.34, 470, 155, 26);
      this.drawGroundShadow(ctx, VW * 0.66, 470, 155, 26);
      this.drawCharacterSprite(ctx, this.previewP1Id, VW * 0.34, 470 + bob, 315, 1, sqX, sqY, 0, 0);
      this.drawCharacterSprite(ctx, this.previewP2Id, VW * 0.66, 470 - bob, 315, -1, sqX, sqY, 0, 0);
    } else {
      // Comic radial sunburst behind single fighter
      ctx.save();
      ctx.translate(VW * 0.5, 315);
      ctx.rotate(this.elapsed * 0.18);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 260, (i * Math.PI) / 6, (i * Math.PI) / 6 + 0.16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      this.drawGroundShadow(ctx, VW * 0.5, 475, 175, 28);
      this.drawCharacterSprite(ctx, this.previewP1Id, VW * 0.5, 475 + bob, 335, 1, sqX, sqY, 0, 0);
    }
    ctx.restore();
  }

  private renderFight(ctx: CanvasRenderingContext2D) {
    if (!this.p1 || !this.p2 || !this.stageDef || !this.fightConfig) return;

    ctx.save();
    // Apply decaying screen shake + dynamic camera zoom
    const sx = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const sy = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 1.6 : 0;
    ctx.translate(VW * 0.5 + sx, VH * 0.55 + sy);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-VW * 0.5, -VH * 0.55);

    // === LAYER 1: PARALLAX REALISTIC CARTOON CAIRO BACKGROUND ===
    const bgUrl = getStageBgUrl(this.stageDef.id);
    const parallaxOffset = -this.camWorldX * 48;
    this.drawCoverImage(ctx, getCachedBackground(bgUrl), parallaxOffset, 1.24);

    // Neighborhood & Time-of-Day atmospheric grading wash
    this.renderStageAtmosphere(ctx);

    // === LAYER 2: ANIMATED CAIRO MIDGROUND LIFE (Tuk-Tuks, Metro, Shop Signs, Balcony Crowd) ===
    this.renderStageMidgroundProps(ctx, parallaxOffset);

    // === LAYER 3: GROUND CONTACT PLANE, SPECIAL PROPS & BREAKABLES ===
    this.renderBreakables(ctx);
    this.renderSpecialStageProps(ctx);

    // Ground shadows
    this.drawGroundShadow(
      ctx,
      this.worldToScreenX(this.p1.x),
      GROUND_Y + 6,
      Math.max(70, 128 - this.p1.y * 14),
      20
    );
    if (!this.p2.offscreen) {
      this.drawGroundShadow(
        ctx,
        this.worldToScreenX(this.p2.x),
        GROUND_Y + 6,
        Math.max(70, 128 - this.p2.y * 14),
        20
      );
    }

    // === LAYER 4: 2D PUPPET-ANIMATED FIGHTERS ===
    // Draw attacker on top so active strikes pop cleanly
    if (this.p1.state === 'attack') {
      this.renderFighter(ctx, this.p2);
      this.renderFighter(ctx, this.p1);
    } else {
      this.renderFighter(ctx, this.p1);
      this.renderFighter(ctx, this.p2);
    }

    // === LAYER 5: PROJECTILES, PARTICLES & COMIC ONOMATOPOEIA BURSTS ===
    this.renderProjectiles(ctx);
    this.renderParticles(ctx);
    this.renderImpactBursts(ctx);

    // === OPTIONAL F1 DEBUG HITBOX / HURTBOX OVERLAY (Spec §6.5) ===
    if (this.debugHitboxes) {
      this.renderDebugHitboxes(ctx);
    }

    ctx.restore();

    // === SUPER ART DRAMATIC CUT-IN OVERLAY (Spec §5.2) ===
    if (this.superFlash?.active) {
      this.renderSuperCutIn(ctx);
    }
  }

  private renderStageAtmosphere(ctx: CanvasRenderingContext2D) {
    if (!this.stageDef || !this.fightConfig) return;
    const hood = NEIGHBORHOOD_MAP[this.fightConfig.neighborhood];
    const tod = this.stageDef.timeOfDay;

    ctx.save();
    if (tod === 'dawn') {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
      ctx.fillRect(0, 0, VW, VH);
    } else if (tod === 'golden') {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.11)';
      ctx.fillRect(0, 0, VW, VH);
    } else if (tod === 'night') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(0, 0, VW, VH);
      // Warm sodium streetlamp light cones
      const lampXs = [260, 640, 1020];
      lampXs.forEach((lx) => {
        const g = ctx.createRadialGradient(lx, 180, 12, lx, 360, 260);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.24)');
        g.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(lx - 260, 80, 520, 560);
      });
    }

    // Subtle ground horizon darkening so fighters pop with strong figure-ground contrast
    const groundGrad = ctx.createLinearGradient(0, GROUND_Y - 70, 0, VH);
    groundGrad.addColorStop(0, 'rgba(18, 13, 10, 0)');
    groundGrad.addColorStop(0.5, 'rgba(18, 13, 10, 0.22)');
    groundGrad.addColorStop(1, 'rgba(18, 13, 10, 0.52)');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, GROUND_Y - 70, VW, VH - GROUND_Y + 70);

    // Subtle neighborhood accent floor stripe
    if (this.stageDef.usesNeighborhood && hood) {
      ctx.fillStyle = hood.accentColor;
      ctx.globalAlpha = 0.14;
      ctx.fillRect(0, GROUND_Y + 14, VW, 4);
    }
    ctx.restore();
  }

  private renderStageMidgroundProps(ctx: CanvasRenderingContext2D, parallaxPx: number) {
    if (!this.stageDef || !this.fightConfig) return;
    const hood = NEIGHBORHOOD_MAP[this.fightConfig.neighborhood];

    ctx.save();
    // 1. Arabic Comic Shop Signboard hanging cleanly in upper background
    const signText = this.stageDef.shopSigns[0];
    if (signText) {
      const sx = VW * 0.5 + parallaxPx * 0.72;
      const sy = 152;
      ctx.font = '900 22px Lalezar, Cairo, sans-serif';
      const tw = ctx.measureText(signText).width;
      const bw = tw + 36;
      ctx.fillStyle = '#1f1610';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(sx - bw * 0.5, sy - 22, bw, 42, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(signText, sx, sy);
    }

    // 2. Elevated Cairo Metro passing by for Ezbet El-Nakhl / Kobri El-Qobba
    if (this.stageDef.usesNeighborhood && hood?.hasMetro) {
      const mx = this.metroX;
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 3;
      ctx.fillRect(mx, 118, 420, 44);
      ctx.strokeRect(mx, 118, 420, 44);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(mx, 142, 420, 8);
      ctx.fillStyle = '#bae6fd';
      for (let w = 0; w < 8; w++) {
        ctx.fillRect(mx + 18 + w * 48, 124, 34, 14);
      }
    }

    // 3. Passing Cairo Tuk-Tuk in street stages!
    const isStreet = ['street', 'main_road', 'narrow_alley', 'bulaq_alley', 'market_street', 'entrance'].includes(
      this.stageDef.arenaType
    );
    if (isStreet && (hood?.hasTukTuks || this.stageDef.arenaType === 'street')) {
      const tx = this.tukTukX;
      const ty = GROUND_Y - 76 + Math.sin(this.elapsed * 22) * 2;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.globalAlpha = 0.88;
      // Tuk-Tuk canopy
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-54, -46, 108, 52, [14, 24, 4, 4]);
      ctx.fill();
      ctx.stroke();
      // Yellow front hood
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(14, -22, 46, 30, 8);
      ctx.fill();
      ctx.stroke();
      // Windshield
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(24, -40, 22, 18);
      // Wheels
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(-34, 10, 14, 0, Math.PI * 2);
      ctx.arc(38, 10, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Telecom branch glowing queue counter ("دور رقم B-407")
    if (this.stageDef.arenaType === 'telecom_branch') {
      const qx = VW * 0.78 + parallaxPx * 0.65;
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.fillRect(qx - 76, 185, 152, 46);
      ctx.strokeRect(qx - 76, 185, 152, 46);
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('B-407', qx, 215);
    }

    // 5. Cheering & Filming Cairo Spectators in upper midground
    const specXs = [230, 1050];
    specXs.forEach((baseX, idx) => {
      const sx = baseX + parallaxPx * 0.55;
      const cheer = Math.sin(this.elapsed * 7 + idx * 2) * 5;
      ctx.save();
      ctx.translate(sx, 250 + cheer);
      ctx.fillStyle = '#261a12';
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 2.5;
      // Head & shoulders silhouette
      ctx.beginPath();
      ctx.arc(0, -18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-18, -6, 36, 26, 8);
      ctx.fill();
      // Glowing phone screen filming the fight
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(14, -24, 10, 16);
      ctx.restore();
    });
    ctx.restore();
  }

  private renderBreakables(ctx: CanvasRenderingContext2D) {
    for (const prop of this.breakables) {
      if (prop.broken) continue;
      const px = this.worldToScreenX(prop.x);
      const py = GROUND_Y;
      ctx.save();
      ctx.translate(px, py);
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 3;

      if (prop.kind === 'crate') {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-26, -48, 52, 48);
        ctx.strokeRect(-26, -48, 52, 48);
        ctx.beginPath();
        ctx.moveTo(-26, -48);
        ctx.lineTo(26, 0);
        ctx.moveTo(26, -48);
        ctx.lineTo(-26, 0);
        ctx.stroke();
      } else if (prop.kind === 'chair') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-18, -56, 36, 28);
        ctx.strokeRect(-18, -56, 36, 28);
        ctx.fillRect(-20, -28, 40, 8);
        ctx.strokeRect(-20, -28, 40, 8);
        ctx.fillRect(-18, -20, 6, 20);
        ctx.fillRect(12, -20, 6, 20);
      } else if (prop.kind === 'cone') {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(-6, -48);
        ctx.lineTo(6, -48);
        ctx.lineTo(18, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-10, -26, 20, 9);
      } else if (prop.kind === 'dossiers') {
        for (let s = 0; s < 4; s++) {
          ctx.fillStyle = s % 2 === 0 ? '#d97706' : '#fef3c7';
          ctx.fillRect(-24 + (s % 2) * 4, -14 - s * 11, 48, 11);
          ctx.strokeRect(-24 + (s % 2) * 4, -14 - s * 11, 48, 11);
        }
      } else {
        // Brass Cairo Shisha
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(0, -14, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.fillRect(-4, -52, 8, 30);
        ctx.strokeRect(-4, -52, 8, 30);
      }
      ctx.restore();
    }
  }

  private renderSpecialStageProps(ctx: CanvasRenderingContext2D) {
    if (!this.p2 || !this.fightConfig) return;

    // 1. Madame Afaf's 3-Hit Breakable Wooden Government Desk
    if (this.p2.def.specialRules === 'desk_shield_breakfast_break' && this.p2.deskHp > 0) {
      const dx = this.worldToScreenX(this.p2.x) + this.p2.facing * 78;
      ctx.save();
      ctx.translate(dx, GROUND_Y);
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 4;
      ctx.fillRect(-52, -96, 104, 96);
      ctx.strokeRect(-52, -96, 104, 96);
      // Desk top
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-58, -106, 116, 14);
      ctx.strokeRect(-58, -106, 116, 14);
      // Tied brown dossier stack + foul sandwich
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-44, -144, 42, 38);
      ctx.strokeRect(-44, -144, 42, 38);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(22, -114, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crack lines if damaged
      if (this.p2.deskHp < 3) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-10, -96);
        ctx.lineTo(8, -60);
        ctx.lineTo(-14, -22);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Bawab's Kids Wooden Bench ("دكة البواب") on right side showing seated kids
    if (this.p2.def.specialRules === 'non_violent_minigame') {
      const bx = this.worldToScreenX(5.6);
      ctx.save();
      ctx.translate(bx, GROUND_Y);
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 3.5;
      ctx.fillRect(-85, -56, 170, 18);
      ctx.strokeRect(-85, -56, 170, 18);
      ctx.fillRect(-75, -38, 14, 38);
      ctx.fillRect(61, -38, 14, 38);
      // Draw mini smiling seated icons for each caught kid
      for (let i = 0; i < this.p2.kidsOnBench; i++) {
        const kx = -52 + i * 52;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(kx, -78, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#16100b';
        ctx.font = '900 16px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('😄', kx, -72);
      }
      ctx.restore();
    }
  }

  private renderFighter(ctx: CanvasRenderingContext2D, f: FighterRuntime) {
    if (f.offscreen) return;

    const px = this.worldToScreenX(f.x) + f.lungeX;
    const footY = GROUND_Y - f.y * WORLD_Y_TO_PX;

    // Training Mode P2 = Wobbling Turquoise Egyptian Gas Cylinder ("أنبوبة بوتاجاز")!
    if (this.fightConfig?.mode === 'training' && f.slot === 2) {
      ctx.save();
      ctx.translate(px, footY);
      ctx.rotate(this.gasCylinderWobble * 0.28);
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 4.5;
      // Cylinder body
      ctx.fillStyle = '#0891b2';
      ctx.beginPath();
      ctx.roundRect(-48, -190, 96, 176, 36);
      ctx.fill();
      ctx.stroke();
      // White stripe + top valve collar
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-46, -124, 92, 26);
      ctx.strokeRect(-46, -124, 92, 26);
      ctx.fillStyle = '#155e75';
      ctx.fillRect(-26, -218, 52, 30);
      ctx.strokeRect(-26, -218, 52, 30);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, -222, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Label
      ctx.fillStyle = '#16100b';
      ctx.font = '900 18px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('بوتاجاز', 0, -105);
      ctx.restore();
      return;
    }

    // Dynamic puppet animation offsets
    let bobY = 0;
    let sx = f.scaleX;
    let sy = f.scaleY;
    let tilt = f.tilt;

    if (f.state === 'idle') {
      const breath = Math.sin(this.elapsed * 5.2 + f.slot * 2.1);
      bobY = breath * 3.5;
      sx *= 1 + breath * 0.024;
      sy *= 1 - breath * 0.026;
    } else if (f.state === 'walk') {
      const step = Math.sin(this.elapsed * 14);
      bobY = -Math.abs(step) * 10;
      tilt += step * 0.05;
    } else if (f.state === 'crouch') {
      sx *= 1.18;
      sy *= 0.72;
    } else if (f.state === 'knockdown' || f.state === 'lose') {
      tilt = -f.facing * 1.15;
      bobY = -12;
    } else if (f.state === 'win') {
      bobY = -Math.abs(Math.sin(this.elapsed * 9)) * 22;
    }

    const baseHeight = 258 * f.def.bodyScale.height;

    // Boss Phase 2 Golden Aura (Amin El-Shorta)
    if (f.status.phase2) {
      ctx.save();
      const aura = ctx.createRadialGradient(px, footY - 130, 18, px, footY - 130, 135);
      aura.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
      aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(px - 140, footY - 270, 280, 280);
      ctx.restore();
    }

    // Draw the realistic Egyptian caricature 2D sprite!
    this.drawCharacterSprite(ctx, f.def.id, px, footY + bobY, baseHeight, f.facing, sx, sy, tilt, f.hitFlash);

    // Extra mischievous kids darting around Bawab's Kids!
    if (f.def.specialRules === 'non_violent_minigame') {
      const remaining = Math.max(0, 2 - f.kidsOnBench);
      for (let i = 0; i < remaining; i++) {
        const ox = Math.sin(this.elapsed * (4.2 + i) + i * 2.2) * 85;
        const oy = -Math.abs(Math.cos(this.elapsed * 6 + i)) * 24;
        this.drawCharacterSprite(ctx, f.def.id, px + ox, footY + oy, 155, f.facing, 1, 1, 0, 0);
      }
    }

    // Comic Motion-Blur Smear Arc on active attacks!
    if (f.state === 'attack' && f.currentMove) {
      const m = f.currentMove;
      if (f.stateFrame >= m.startup && f.stateFrame <= m.startup + m.active + 2) {
        ctx.save();
        ctx.translate(px + f.facing * 52, footY - 135);
        ctx.scale(f.facing, 1);
        ctx.strokeStyle = m.id === f.def.superMove.id ? '#facc15' : '#fffbeb';
        ctx.lineWidth = m.damage >= 12 ? 18 : 11;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(-18, 0, m.range * 42, -0.85, 0.72);
        ctx.stroke();

        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-12, 0, m.range * 45, -0.75, 0.65);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Translucent Cyan Comic Guard Shield when blocking
    if (f.state === 'block') {
      ctx.save();
      ctx.translate(px + f.facing * 58, footY - 135);
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 74, -Math.PI * 0.45, Math.PI * 0.45, f.facing < 0);
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }

    // Spinning stars over head when confused / hitstun
    if (f.status.confused > 0 || f.state === 'knockdown') {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const ang = this.elapsed * 6 + (i * Math.PI * 2) / 3;
        const stX = px + Math.cos(ang) * 44;
        const stY = footY - baseHeight - 10 + Math.sin(ang) * 12;
        this.drawStar(ctx, stX, stY, 9, '#facc15');
      }
      ctx.restore();
    }
  }

  private drawCharacterSprite(
    ctx: CanvasRenderingContext2D,
    charId: string,
    footX: number,
    footY: number,
    targetHeight: number,
    facing: 1 | -1,
    scaleX: number,
    scaleY: number,
    tilt: number,
    hitFlash: number
  ) {
    const sprite = getCachedCharacterSprite(charId);

    ctx.save();
    ctx.translate(footX, footY);
    ctx.rotate(tilt);
    ctx.scale(facing * scaleX, scaleY);

    if (sprite) {
      const aspect = sprite.width / Math.max(1, sprite.height);
      const drawH = targetHeight;
      const drawW = drawH * aspect;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH, drawW, drawH);

      if (hitFlash > 0.1) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = hitFlash * 0.65;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH, drawW, drawH);
      }
    } else {
      // Crisp comic caricature fallback while sprite loads (<50ms)
      const ch = getCharacter(charId);
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 4;
      ctx.fillStyle = ch.palette.main;
      ctx.beginPath();
      ctx.roundRect(-38, -targetHeight * 0.72, 76, targetHeight * 0.45, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ch.palette.secondary;
      ctx.fillRect(-32, -targetHeight * 0.28, 24, targetHeight * 0.28);
      ctx.fillRect(8, -targetHeight * 0.28, 24, targetHeight * 0.28);
      ctx.fillStyle = ch.palette.skin;
      ctx.beginPath();
      ctx.arc(0, -targetHeight * 0.85, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawGroundShadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    ctx.save();
    ctx.fillStyle = 'rgba(12, 8, 5, 0.48)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    for (const pr of this.projectiles) {
      const px = this.worldToScreenX(pr.x);
      const py = GROUND_Y - pr.y * WORLD_Y_TO_PX;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(pr.rot);
      ctx.strokeStyle = '#16100b';
      ctx.lineWidth = 3;

      if (pr.mesh === 'slipper') {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef2f2';
        ctx.fillRect(-8, -9, 14, 18);
      } else if (pr.mesh === 'watermelon') {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 15, -1, 1);
        ctx.stroke();
      } else if (pr.mesh === 'tomato') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(-4, -18, 8, 6);
      } else if (pr.mesh === 'sound_wave') {
        ctx.rotate(-pr.rot);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 26, -0.9, 0.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-8, 0, 16, -0.9, 0.9);
        ctx.stroke();
      } else if (pr.mesh === 'bills' || pr.mesh === 'ticket' || pr.mesh === 'paper_fan') {
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(-18, -12, 36, 24);
        ctx.strokeRect(-18, -12, 36, 24);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-12, -4, 24, 4);
      } else if (pr.mesh === 'freska') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.mesh === 'ball') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#16100b';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.mesh === 'tea') {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-11, -14, 22, 26);
        ctx.strokeRect(-11, -14, 22, 26);
      } else {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'star') {
        this.drawStar(ctx, 0, 0, p.size, p.color);
      } else if (p.kind === 'dust') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#16100b';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        ctx.strokeRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      }
      ctx.restore();
    }
  }

  private drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#16100b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private renderImpactBursts(ctx: CanvasRenderingContext2D) {
    for (const b of this.bursts) {
      const progress = 1 - b.life / b.maxLife;
      const pop = progress < 0.2 ? 0.6 + progress * 2.6 : 1.12 - progress * 0.15;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, b.life * 3.5);

      // Spiky comic action starburst behind Arabic text
      this.drawStar(ctx, 0, 0, 56, b.color);

      ctx.font = '900 34px Lalezar, Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#16100b';
      ctx.strokeText(b.text, 0, 2);
      ctx.fillStyle = '#fffbeb';
      ctx.fillText(b.text, 0, 2);
      ctx.restore();
    }
  }

  private renderSuperCutIn(ctx: CanvasRenderingContext2D) {
    if (!this.superFlash) return;
    const progress = 1 - this.superFlashTimer / 0.92;
    const slide = Math.min(1, progress * 3.5);
    const fromLeft = this.superFlash.attacker === 1;

    ctx.save();
    // Dim screen dramatically
    ctx.fillStyle = 'rgba(12, 8, 5, 0.72)';
    ctx.fillRect(0, 0, VW, VH);

    // Diagonal comic speedlines band
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.fillRect(0, VH * 0.28, VW, VH * 0.36);
    ctx.strokeRect(-10, VH * 0.28, VW + 20, VH * 0.36);

    // Animated white speedlines
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const ly = VH * 0.3 + i * 18;
      const lx = ((this.elapsed * 1600 + i * 130) % (VW + 300)) - 150;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 210, ly);
      ctx.stroke();
    }

    // Giant Dramatic Character Cartoon Sprite Slide-In
    const charX = fromLeft ? -180 + slide * 440 : VW + 180 - slide * 440;
    this.drawCharacterSprite(
      ctx,
      this.superFlash.attackerId,
      charX,
      VH * 0.86,
      460,
      fromLeft ? 1 : -1,
      1,
      1,
      0,
      0
    );

    // Big Arabic/English Super Art Title
    const title = this.lang === 'ar' ? this.superFlash.nameAr : this.superFlash.nameEn;
    ctx.font = '900 68px Lalezar, Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#16100b';
    ctx.strokeText(`⚡ ${title} ⚡`, VW * 0.56, VH * 0.46);
    ctx.fillStyle = '#facc15';
    ctx.fillText(`⚡ ${title} ⚡`, VW * 0.56, VH * 0.46);
    ctx.restore();
  }

  private renderDebugHitboxes(ctx: CanvasRenderingContext2D) {
    if (!this.p1 || !this.p2) return;
    ctx.save();
    ctx.lineWidth = 3;

    const drawBox = (b: Box2D, stroke: string, fill: string) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    };

    // Green Hurtboxes
    drawBox(this.getFighterHurtbox(this.p1), '#22c55e', 'rgba(34, 197, 94, 0.22)');
    if (!this.p2.offscreen) {
      drawBox(this.getFighterHurtbox(this.p2), '#22c55e', 'rgba(34, 197, 94, 0.22)');
    }

    // Red Active Hitboxes
    const h1 = this.getActiveHitbox(this.p1);
    if (h1) drawBox(h1, '#ef4444', 'rgba(239, 68, 68, 0.35)');
    const h2 = this.getActiveHitbox(this.p2);
    if (h2) drawBox(h2, '#ef4444', 'rgba(239, 68, 68, 0.35)');

    // Cyan Projectile Hitboxes
    for (const pr of this.projectiles) {
      drawBox(this.getProjectileBox(pr), '#06b6d4', 'rgba(6, 182, 212, 0.32)');
    }

    // Compact F1 debug badge
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(16, VH - 94, 380, 28);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(
      `[F1 HITBOX] P1:${this.p1.state}(f${Math.floor(this.p1.stateFrame)}) | P2:${this.p2.state}(f${Math.floor(this.p2.stateFrame)})`,
      24,
      VH - 76
    );
    ctx.restore();
  }

  public dispose() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.container.innerHTML = '';
  }
}
