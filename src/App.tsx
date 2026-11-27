import { useCallback, useEffect, useRef } from 'react';
import { audioEngine } from './audio/MahraganatAudioEngine';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { FightHud } from './components/FightHud';
import { EndingScreen, PauseModal, ResultsScreen, SettingsModal } from './components/ModalsAndEndings';
import { NeighborhoodSelect } from './components/NeighborhoodSelect';
import { StageSelectScreen } from './components/StageSelectScreen';
import { ChoiceScreen, ComicCutsceneScreen, VsScreen } from './components/StoryScreens';
import { TitleMenuScreen } from './components/TitleMenuScreen';
import { Game2DEngine, TouchButton } from './engine/Game2DEngine';
import { useGameStore } from './store/gameStore';
import { NeighborhoodId } from './types/game';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Game2DEngine | null>(null);

  const screen = useGameStore((s) => s.screen);
  const lang = useGameStore((s) => s.lang);
  const paused = useGameStore((s) => s.paused);
  const neighborhood = useGameStore((s) => s.neighborhood);
  const settings = useGameStore((s) => s.settings);

  // Sync HTML dir/lang & initial audio volumes
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    engineRef.current?.setLanguage(lang);
  }, [lang]);

  useEffect(() => {
    audioEngine.setVolumes(settings.musicVolume, settings.sfxVolume, settings.muted);
    engineRef.current?.setQuality(settings.quality);
  }, [settings.musicVolume, settings.sfxVolume, settings.muted, settings.quality]);

  // Mount isolated 2D Canvas Fighting Engine ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new Game2DEngine(
      mount,
      (snap) => {
        useGameStore.getState().setHud(snap);
      },
      (result) => {
        useGameStore.getState().finishMatch(result);
      }
    );
    engineRef.current = engine;

    const s = useGameStore.getState();
    engine.setLanguage(s.lang);
    engine.setQuality(s.settings.quality);

    return () => {
      audioEngine.stopMusic();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const matchId = useGameStore((s) => s.matchId);
  const startedMatchIdRef = useRef<number>(-1);

  // Sync 2D viewport scene mode whenever React screen changes
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    if (screen === 'splash' || screen === 'menu') {
      engine.showMenuRooftop();
    } else if (screen === 'neighborhood_select') {
      engine.showCairoMap(neighborhood);
    } else if (screen === 'fight' && startedMatchIdRef.current !== matchId) {
      startedMatchIdRef.current = matchId;
      const st = useGameStore.getState();
      engine.startFight({
        mode: st.mode,
        p1CharId: st.p1CharId,
        p2CharId: st.p2CharId,
        stageId: st.stageId,
        neighborhood: st.neighborhood,
        difficulty: st.settings.difficulty,
        quality: st.settings.quality,
        lang: st.lang,
      });
    }
  }, [screen, matchId, neighborhood]);

  // Sync Pause state to engine + Escape key handler
  useEffect(() => {
    engineRef.current?.setPaused(paused || screen === 'settings');
  }, [paused, screen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && useGameStore.getState().screen === 'fight') {
        e.preventDefault();
        const cur = useGameStore.getState().paused;
        useGameStore.getState().setPaused(!cur);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleHoverNeighborhood = useCallback((id: NeighborhoodId) => {
    engineRef.current?.updateCairoMapSelection(id);
  }, []);

  const handlePreviewChange = useCallback((p1: string, p2?: string) => {
    engineRef.current?.showCharacterPreview(p1, p2);
  }, []);

  const handleTouchInput = useCallback((btn: TouchButton, pressed: boolean) => {
    engineRef.current?.setTouchButton(btn, pressed);
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#120d0a]">
      {/* Isolated Full-Viewport 2D Cartoon Fighting Canvas Mount */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full z-0" />

      {/* Game Shell Overlays */}
      {(screen === 'splash' || screen === 'menu') && <TitleMenuScreen />}
      {screen === 'neighborhood_select' && (
        <NeighborhoodSelect onHoverNeighborhood={handleHoverNeighborhood} />
      )}
      {screen === 'character_select' && (
        <CharacterSelectScreen onPreviewChange={handlePreviewChange} />
      )}
      {screen === 'stage_select' && <StageSelectScreen />}
      {screen === 'cutscene' && <ComicCutsceneScreen />}
      {screen === 'choice' && <ChoiceScreen />}
      {screen === 'vs' && <VsScreen />}
      {screen === 'fight' && <FightHud onTouchInput={handleTouchInput} />}
      {screen === 'fight' && paused && <PauseModal />}
      {screen === 'results' && <ResultsScreen />}
      {screen === 'ending' && <EndingScreen />}
      {screen === 'settings' && <SettingsModal />}
    </div>
  );
}
