export type Lang = 'ar' | 'en';

export type GameMode = 'story' | 'arcade' | 'versus_cpu' | 'versus_2p' | 'training';

export type ScreenState =
  | 'splash'
  | 'menu'
  | 'neighborhood_select'
  | 'character_select'
  | 'stage_select'
  | 'cutscene'
  | 'choice'
  | 'vs'
  | 'fight'
  | 'results'
  | 'ending'
  | 'settings';

export type TimeOfDay = 'dawn' | 'noon' | 'golden' | 'night';

export type Difficulty = 'easy' | 'normal' | 'cairene';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type NeighborhoodId =
  | 'imbaba'
  | 'ataba'
  | 'kobri_el_qobba'
  | 'ezbet_el_nakhl'
  | 'nasr_city'
  | 'bulaq'
  | 'al_warraq';

export type SpecialRule =
  | 'non_violent_minigame'
  | 'starts_offscreen'
  | 'boss_two_phase'
  | 'desk_shield_breakfast_break';

export type MoveEffect =
  | 'stun'
  | 'slow'
  | 'blind'
  | 'knockdown'
  | 'projectile'
  | 'swap_controls'
  | 'drain_meter'
  | 'armor'
  | 'teleport_away'
  | 'seal_specials'
  | 'drain_money'
  | 'haste'
  | 'wall_block';

export interface MoveDef {
  id: string;
  nameAr: string;
  nameEn: string;
  input: string;
  shortcut: string;
  startup: number; // frames at 60fps
  active: number;
  recovery: number;
  damage: number;
  range: number;
  knockback: number;
  effect?: MoveEffect;
  onomatopoeia?: string;
  projectile?: {
    mesh:
      | 'bills'
      | 'slipper'
      | 'sound_wave'
      | 'candy'
      | 'tomato'
      | 'onion'
      | 'paper_fan'
      | 'watermelon'
      | 'chair'
      | 'freska'
      | 'junk'
      | 'tea'
      | 'cone'
      | 'ball'
      | 'ticket';
    speed: number;
    arc: boolean;
    color?: string;
    count?: number;
  };
}

export interface CharacterDef {
  id: string;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  styleAr: string;
  styleEn: string;
  palette: {
    skin: string;
    main: string;
    accent: string;
    secondary: string;
    hair: string;
  };
  bodyScale: {
    height: number;
    width: number;
    head: number;
    belly?: number;
  };
  outfit:
    | 'office'
    | 'vest'
    | 'uniform'
    | 'polo'
    | 'tanktop'
    | 'apron'
    | 'galabeya'
    | 'galabeya_female'
    | 'kids_swarm'
    | 'casual_polo'
    | 'sleeveless'
    | 'pajama'
    | 'scarf_driver'
    | 'freska'
    | 'roba'
    | 'market'
    | 'police'
    | 'cardigan';
  props: string[];
  stats: {
    health: number;
    speed: number;
    power: number;
    defense: number;
  };
  normals: {
    lp: MoveDef;
    hp: MoveDef;
    lk: MoveDef;
    hk: MoveDef;
  };
  specials: MoveDef[];
  superMove: MoveDef;
  catchphrases: {
    intro: string[];
    super: string[];
    win: string[];
    introEn: string[];
    superEn: string[];
    winEn: string[];
  };
  aiProfile: {
    aggression: number; // 0..1
    zoning: number; // 0..1
    randomness: number; // 0..1
  };
  homeStageId: string;
  specialRules?: SpecialRule;
  voicePitch: number; // Hz base for gibberish voice
}

export interface NeighborhoodDef {
  id: NeighborhoodId;
  nameAr: string;
  nameEn: string;
  vibeAr: string;
  vibeEn: string;
  buildingColor: string;
  accentColor: string;
  roadColor: string;
  hasMetro?: boolean;
  hasRiver?: boolean;
  hasPalms?: boolean;
  hasArches?: boolean;
  hasTukTuks?: boolean;
  denseCables?: boolean;
  mapPos: [number, number]; // x, z on stylized Cairo 2D map
}

export interface StageDef {
  id: string;
  nameAr: string;
  nameEn: string;
  timeOfDay: TimeOfDay;
  arenaType:
    | 'stairwell'
    | 'entrance'
    | 'rooftop'
    | 'street'
    | 'main_road'
    | 'narrow_alley'
    | 'office_parking'
    | 'gov_floor3'
    | 'telecom_branch'
    | 'driving_lot'
    | 'market_street'
    | 'bulaq_alley'
    | 'corniche'
    | 'supermarket'
    | 'checkpoint'
    | 'training';
  usesNeighborhood?: boolean;
  props: string[];
  breakables: string[];
  bounds: { left: number; right: number };
  ambientSound: 'morning_cairo' | 'traffic' | 'office_hum' | 'market' | 'corniche' | 'night_cairo';
  musicTrack: 'shaabi_day' | 'mahragan_rush' | 'boss_night';
  shopSigns: string[];
}

export interface ComicPanel {
  speakerAr: string;
  speakerEn: string;
  textAr: string;
  textEn: string;
  bgTint: string;
  mood: 'shock' | 'annoyed' | 'ready' | 'smug' | 'tired';
  speakerSide: 'left' | 'right' | 'center';
}

export interface ChoiceConfig {
  type: 'pay' | 'wait';
  costMoney?: number;
  costMinutes?: number;
  promptAr: string;
  promptEn: string;
  skipLabelAr: string;
  skipLabelEn: string;
  skipCaptionAr: string;
  skipCaptionEn: string;
}

export interface StoryStageDef {
  index: number;
  timeLabel: string;
  minutesFromMidnight: number;
  titleAr: string;
  titleEn: string;
  opponentId: string;
  stageId: string;
  optionalBonus?: boolean;
  choice?: ChoiceConfig;
  cutscene: ComicPanel[];
}

export interface SettingsState {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  quality: GraphicsQuality;
  touchScale: number; // 0.8..1.3
  difficulty: Difficulty;
  showTouchControls: 'auto' | 'on' | 'off';
}

export interface FighterHudState {
  id: string;
  nameAr: string;
  nameEn: string;
  hp: number;
  maxHp: number;
  patience: number; // 0..100
  roundsWon: number;
  combo: number;
  statusEffects: {
    confused: number;
    blind: number;
    slowed: number;
    sealed: number;
    hasted: number;
    armor: boolean;
    breakfastBreak: boolean;
    phase2: boolean;
  };
  speechBubble: string | null;
  deskHp?: number; // for Madame Afaf (0..3)
  kidsOnBench?: number; // for Bawab's Kids (0..3)
  honksNeeded?: number; // for Double Parking Guy (0..5)
  offscreen?: boolean;
}

export interface FightHudSnapshot {
  p1: FighterHudState;
  p2: FighterHudState;
  roundNumber: number;
  timer: number;
  announcement: string | null;
  announcementSub: string | null;
  crowdBubble: { text: string; xPct: number } | null;
  superFlash: { active: boolean; nameAr: string; nameEn: string; attacker: 1 | 2; attackerId: string } | null;
  hitText: { id: number; text: string; xPct: number; yPct: number; color: string } | null;
  phase: 'intro' | 'fighting' | 'round_over' | 'match_over';
  specialBanner: string | null;
  debugHitboxes?: boolean;
  p1MaxCombo: number;
  p1DamageDealt: number;
  matchElapsedSec: number;
  winner: 1 | 2 | null;
  perfect: boolean;
  timeOut: boolean;
}

export interface MatchResult {
  winner: 1 | 2;
  p1Id: string;
  p2Id: string;
  p1Rounds: number;
  p2Rounds: number;
  maxCombo: number;
  damageDealt: number;
  elapsedSec: number;
  perfect: boolean;
  timeOut: boolean;
  moneyDelta: number;
}

export type EndingType = 'true' | 'late' | 'broke' | 'arcade_clear';
