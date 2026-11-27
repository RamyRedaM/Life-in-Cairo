import { create } from 'zustand';
import { CHARACTERS } from '../data/characters';
import { STORY_STAGES } from '../data/stages';
import {
  EndingType,
  FightHudSnapshot,
  GameMode,
  Lang,
  MatchResult,
  NeighborhoodId,
  ScreenState,
  SettingsState,
} from '../types/game';
import { audioEngine } from '../audio/MahraganatAudioEngine';

const STORAGE_KEY = 'cairo_daily_brawl_save_v1';

interface SavedState {
  lang: Lang;
  settings: SettingsState;
  unlockedEndings: string[];
  storyCompletions: number;
  bestMaxCombo: number;
}

const DEFAULT_SETTINGS: SettingsState = {
  musicVolume: 0.6,
  sfxVolume: 0.8,
  muted: false,
  quality: 'high',
  touchScale: 1.0,
  difficulty: 'normal',
  showTouchControls: 'auto',
};

function loadSaved(): Partial<SavedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<SavedState>;
  } catch {
    return {};
  }
}

function persistSaved(data: SavedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota / private mode
  }
}

const initialSaved = loadSaved();

interface GameStore {
  lang: Lang;
  screen: ScreenState;
  previousScreen: ScreenState;
  mode: GameMode;
  paused: boolean;

  // Story state
  neighborhood: NeighborhoodId;
  storyStageIndex: number;
  money: number; // starts at 200 EGP
  lateMinutes: number; // accumulates on losses or waiting in queue
  skipCaption: string | null;

  // Arcade state
  arcadeLadder: string[];
  arcadeIndex: number;

  // Match setup
  p1CharId: string;
  p2CharId: string;
  stageId: string;
  selectingSlot: 1 | 2;
  matchId: number;

  // Live HUD snapshot pushed from FightEngine
  hud: FightHudSnapshot | null;
  lastResult: MatchResult | null;
  endingType: EndingType | null;

  // Settings & persistence
  settings: SettingsState;
  unlockedEndings: string[];
  storyCompletions: number;
  bestMaxCombo: number;

  // Actions
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  setScreen: (screen: ScreenState) => void;
  openSettings: () => void;
  closeSettings: () => void;
  setPaused: (paused: boolean) => void;
  updateSettings: (patch: Partial<SettingsState>) => void;
  toggleMute: () => void;

  // Mode starters
  startStorySelect: () => void;
  confirmNeighborhood: (id: NeighborhoodId) => void;
  startArcadeSelect: () => void;
  startVersusSelect: (twoPlayer: boolean) => void;
  startTraining: () => void;

  // Selection actions
  pickCharacter: (charId: string) => void;
  pickStage: (stageId: string) => void;

  // Story progression
  proceedFromCutscene: () => void;
  choosePayOrWait: () => void;
  chooseFight: () => void;
  dismissSkipCaption: () => void;
  startMatchFromVs: () => void;

  // Fight callbacks
  setHud: (hud: FightHudSnapshot) => void;
  finishMatch: (result: MatchResult) => void;
  continueAfterResults: () => void;
  rematch: () => void;
  returnToMenu: () => void;
}

function buildArcadeLadder(playerId: string): string[] {
  const others = CHARACTERS.filter((c) => c.id !== playerId && c.id !== 'amin_el_shorta').map((c) => c.id);
  // Shuffle
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  // Pick 6 varied opponents + Amin El-Shorta as final boss (or all remaining if player wants, 7-fight classic arcade ladder feels snappy & fun!)
  const ladder = others.slice(0, 6);
  if (playerId !== 'amin_el_shorta') {
    ladder.push('amin_el_shorta');
  } else {
    ladder.push('madame_afaf');
  }
  return ladder;
}

export const useGameStore = create<GameStore>((set, get) => ({
  lang: initialSaved.lang ?? 'ar',
  screen: 'splash',
  previousScreen: 'menu',
  mode: 'story',
  paused: false,

  neighborhood: 'imbaba',
  storyStageIndex: 0,
  money: 200,
  lateMinutes: 0,
  skipCaption: null,

  arcadeLadder: [],
  arcadeIndex: 0,

  p1CharId: 'al_mowaten',
  p2CharId: 'angry_neighbor',
  stageId: 'stairwell',
  selectingSlot: 1,
  matchId: 0,

  hud: null,
  lastResult: null,
  endingType: null,

  settings: { ...DEFAULT_SETTINGS, ...(initialSaved.settings ?? {}) },
  unlockedEndings: initialSaved.unlockedEndings ?? [],
  storyCompletions: initialSaved.storyCompletions ?? 0,
  bestMaxCombo: initialSaved.bestMaxCombo ?? 0,

  setLang: (lang) => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    set({ lang });
    const s = get();
    persistSaved({
      lang,
      settings: s.settings,
      unlockedEndings: s.unlockedEndings,
      storyCompletions: s.storyCompletions,
      bestMaxCombo: s.bestMaxCombo,
    });
  },

  toggleLang: () => {
    const next = get().lang === 'ar' ? 'en' : 'ar';
    get().setLang(next);
  },

  setScreen: (screen) => {
    audioEngine.playUiClick();
    set({ screen, paused: false });
  },

  openSettings: () => {
    audioEngine.playUiClick();
    set((s) => ({ previousScreen: s.screen === 'settings' ? s.previousScreen : s.screen, screen: 'settings' }));
  },

  closeSettings: () => {
    audioEngine.playUiClick();
    set((s) => ({ screen: s.previousScreen }));
  },

  setPaused: (paused) => set({ paused }),

  updateSettings: (patch) => {
    const next = { ...get().settings, ...patch };
    audioEngine.setVolumes(next.musicVolume, next.sfxVolume, next.muted);
    set({ settings: next });
    const s = get();
    persistSaved({
      lang: s.lang,
      settings: next,
      unlockedEndings: s.unlockedEndings,
      storyCompletions: s.storyCompletions,
      bestMaxCombo: s.bestMaxCombo,
    });
  },

  toggleMute: () => {
    const cur = get().settings;
    get().updateSettings({ muted: !cur.muted });
  },

  startStorySelect: () => {
    audioEngine.playUiClick();
    audioEngine.playTrack('menu_oud');
    set({
      mode: 'story',
      p1CharId: 'al_mowaten',
      storyStageIndex: 0,
      money: 200,
      lateMinutes: 0,
      skipCaption: null,
      screen: 'neighborhood_select',
    });
  },

  confirmNeighborhood: (id) => {
    audioEngine.playUiClick();
    const firstStage = STORY_STAGES[0];
    set({
      neighborhood: id,
      storyStageIndex: 0,
      p1CharId: 'al_mowaten',
      p2CharId: firstStage.opponentId,
      stageId: firstStage.stageId,
      money: 200,
      lateMinutes: 0,
      screen: 'cutscene',
    });
  },

  startArcadeSelect: () => {
    audioEngine.playUiClick();
    audioEngine.playTrack('menu_oud');
    set({
      mode: 'arcade',
      selectingSlot: 1,
      screen: 'character_select',
    });
  },

  startVersusSelect: (twoPlayer) => {
    audioEngine.playUiClick();
    audioEngine.playTrack('menu_oud');
    set({
      mode: twoPlayer ? 'versus_2p' : 'versus_cpu',
      selectingSlot: 1,
      screen: 'character_select',
    });
  },

  startTraining: () => {
    audioEngine.playUiClick();
    audioEngine.playTrack('menu_oud');
    set({
      mode: 'training',
      selectingSlot: 1,
      stageId: 'training_yard',
      screen: 'character_select',
    });
  },

  pickCharacter: (charId) => {
    audioEngine.playUiClick();
    const s = get();
    if (s.mode === 'arcade') {
      const ladder = buildArcadeLadder(charId);
      const firstOpp = ladder[0];
      const oppChar = CHARACTERS.find((c) => c.id === firstOpp);
      set({
        p1CharId: charId,
        arcadeLadder: ladder,
        arcadeIndex: 0,
        p2CharId: firstOpp,
        stageId: oppChar?.homeStageId ?? 'neighborhood_street',
        screen: 'vs',
      });
      return;
    }

    if (s.mode === 'training') {
      set({
        p1CharId: charId,
        p2CharId: 'angry_neighbor',
        stageId: 'training_yard',
        matchId: s.matchId + 1,
        screen: 'fight',
      });
      return;
    }

    // Versus mode (CPU or 2P)
    if (s.selectingSlot === 1) {
      set({ p1CharId: charId, selectingSlot: 2 });
    } else {
      set({ p2CharId: charId, selectingSlot: 1, screen: 'stage_select' });
    }
  },

  pickStage: (stageId) => {
    audioEngine.playUiClick();
    set({ stageId, screen: 'vs' });
  },

  proceedFromCutscene: () => {
    audioEngine.playUiClick();
    const s = get();
    const stage = STORY_STAGES[s.storyStageIndex];
    if (stage?.choice) {
      set({ screen: 'choice', skipCaption: null });
    } else {
      set({ screen: 'vs' });
    }
  },

  choosePayOrWait: () => {
    const s = get();
    const stage = STORY_STAGES[s.storyStageIndex];
    if (!stage?.choice) return;

    if (stage.choice.type === 'pay') {
      const cost = stage.choice.costMoney ?? 20;
      const nextMoney = Math.max(0, s.money - cost);
      audioEngine.playCoin();
      set({
        money: nextMoney,
        skipCaption: s.lang === 'ar' ? stage.choice.skipCaptionAr : stage.choice.skipCaptionEn,
      });
    } else {
      const mins = stage.choice.costMinutes ?? 180;
      audioEngine.playStamp();
      set({
        lateMinutes: s.lateMinutes + mins,
        skipCaption: s.lang === 'ar' ? stage.choice.skipCaptionAr : stage.choice.skipCaptionEn,
      });
    }
  },

  dismissSkipCaption: () => {
    audioEngine.playUiClick();
    const s = get();
    if (s.money <= 0) {
      set({ skipCaption: null, endingType: 'broke', screen: 'ending' });
      return;
    }
    if (s.lateMinutes >= 240) {
      set({ skipCaption: null, endingType: 'late', screen: 'ending' });
      return;
    }
    const nextIdx = s.storyStageIndex + 1;
    if (nextIdx >= STORY_STAGES.length) {
      set({ skipCaption: null, endingType: 'true', screen: 'ending' });
      return;
    }
    const nextStage = STORY_STAGES[nextIdx];
    set({
      skipCaption: null,
      storyStageIndex: nextIdx,
      p2CharId: nextStage.opponentId,
      stageId: nextStage.stageId,
      screen: 'cutscene',
    });
  },

  chooseFight: () => {
    audioEngine.playUiClick();
    set({ screen: 'vs', skipCaption: null });
  },

  startMatchFromVs: () => {
    set((s) => ({ screen: 'fight', paused: false, lastResult: null, matchId: s.matchId + 1 }));
  },

  setHud: (hud) => set({ hud }),

  finishMatch: (result) => {
    const s = get();
    const nextMoney = Math.max(0, s.money + result.moneyDelta);
    const nextBestCombo = Math.max(s.bestMaxCombo, result.maxCombo);
    const lateAdd = s.mode === 'story' && result.winner === 2 ? 75 : 0;

    set({
      lastResult: result,
      money: nextMoney,
      lateMinutes: s.lateMinutes + lateAdd,
      bestMaxCombo: nextBestCombo,
      screen: 'results',
    });

    persistSaved({
      lang: s.lang,
      settings: s.settings,
      unlockedEndings: s.unlockedEndings,
      storyCompletions: s.storyCompletions,
      bestMaxCombo: nextBestCombo,
    });
  },

  continueAfterResults: () => {
    audioEngine.playUiClick();
    const s = get();
    const res = s.lastResult;

    if (s.mode === 'story') {
      if (s.money <= 0) {
        set({ endingType: 'broke', screen: 'ending' });
        return;
      }
      if (s.lateMinutes >= 240) {
        set({ endingType: 'late', screen: 'ending' });
        return;
      }
      if (res && res.winner === 2) {
        // Retry current stage after losing time
        set({ screen: 'vs' });
        return;
      }
      const nextIdx = s.storyStageIndex + 1;
      if (nextIdx >= STORY_STAGES.length) {
        const nextComp = s.storyCompletions + 1;
        set({
          endingType: 'true',
          storyCompletions: nextComp,
          screen: 'ending',
        });
        persistSaved({
          lang: s.lang,
          settings: s.settings,
          unlockedEndings: s.unlockedEndings,
          storyCompletions: nextComp,
          bestMaxCombo: s.bestMaxCombo,
        });
        return;
      }
      const nextStage = STORY_STAGES[nextIdx];
      set({
        storyStageIndex: nextIdx,
        p2CharId: nextStage.opponentId,
        stageId: nextStage.stageId,
        screen: 'cutscene',
      });
      return;
    }

    if (s.mode === 'arcade') {
      if (res && res.winner === 2) {
        set({ screen: 'vs' });
        return;
      }
      const nextIdx = s.arcadeIndex + 1;
      if (nextIdx >= s.arcadeLadder.length) {
        const nextUnlocked = s.unlockedEndings.includes(s.p1CharId)
          ? s.unlockedEndings
          : [...s.unlockedEndings, s.p1CharId];
        set({
          endingType: 'arcade_clear',
          unlockedEndings: nextUnlocked,
          screen: 'ending',
        });
        persistSaved({
          lang: s.lang,
          settings: s.settings,
          unlockedEndings: nextUnlocked,
          storyCompletions: s.storyCompletions,
          bestMaxCombo: s.bestMaxCombo,
        });
        return;
      }
      const nextOpp = s.arcadeLadder[nextIdx];
      const oppChar = CHARACTERS.find((c) => c.id === nextOpp);
      set({
        arcadeIndex: nextIdx,
        p2CharId: nextOpp,
        stageId: oppChar?.homeStageId ?? 'neighborhood_street',
        screen: 'vs',
      });
      return;
    }

    // Versus / Training
    set({ screen: 'character_select', selectingSlot: 1 });
  },

  rematch: () => {
    audioEngine.playUiClick();
    set((s) => ({ screen: 'fight', lastResult: null, paused: false, matchId: s.matchId + 1 }));
  },

  returnToMenu: () => {
    audioEngine.playUiClick();
    audioEngine.playTrack('menu_oud');
    set({ screen: 'menu', paused: false, lastResult: null });
  },
}));
