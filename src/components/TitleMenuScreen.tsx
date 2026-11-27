import React, { useEffect } from 'react';
import { Volume2, VolumeX, Settings, Globe, Swords, Users, Dumbbell, Flame, Trophy } from 'lucide-react';
import { audioEngine } from '../audio/MahraganatAudioEngine';
import { useGameStore } from '../store/gameStore';
import { CairoLogoSvg } from './CairoLogoSvg';

export const TitleMenuScreen: React.FC = () => {
  const {
    screen,
    lang,
    settings,
    setScreen,
    toggleLang,
    toggleMute,
    openSettings,
    startStorySelect,
    startArcadeSelect,
    startVersusSelect,
    startTraining,
    storyCompletions,
    unlockedEndings,
  } = useGameStore();

  const isAr = lang === 'ar';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen === 'splash' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        audioEngine.unlock();
        audioEngine.playTrack('menu_oud');
        setScreen('menu');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, setScreen]);

  const enterMenu = () => {
    audioEngine.unlock();
    audioEngine.playTrack('menu_oud');
    setScreen('menu');
  };

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-4 sm:p-6 z-20">
      {/* Top Perimeter Utility Bar (Audio + Language + Settings) */}
      <div className="flex items-center justify-between w-full pointer-events-auto">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              audioEngine.unlock();
              toggleMute();
            }}
            className="comic-border-sm bg-[#1a120c] hover:bg-[#2a1d13] text-amber-300 px-3 py-2 rounded-lg flex items-center gap-1.5 font-bold text-sm cursor-pointer transition-transform active:scale-95"
            title={isAr ? 'الصوت' : 'Mute / Unmute'}
          >
            {settings.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isAr ? 'مهرجانات' : 'Audio'}</span>
          </button>

          <button
            onClick={toggleLang}
            className="comic-border-sm bg-[#1a120c] hover:bg-[#2a1d13] text-amber-100 px-3 py-2 rounded-lg flex items-center gap-1.5 font-bold text-sm cursor-pointer transition-transform active:scale-95"
          >
            <Globe className="w-4 h-4 text-amber-400" />
            <span>{isAr ? 'English' : 'عربي'}</span>
          </button>

          {screen === 'menu' && (
            <button
              onClick={openSettings}
              className="comic-border-sm bg-[#1a120c] hover:bg-[#2a1d13] text-amber-100 px-3 py-2 rounded-lg flex items-center gap-1.5 font-bold text-sm cursor-pointer transition-transform active:scale-95"
            >
              <Settings className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">{isAr ? 'الإعدادات' : 'Settings'}</span>
            </button>
          )}
        </div>

        {(storyCompletions > 0 || unlockedEndings.length > 0) && (
          <div className="comic-border-sm bg-[#1a120c] text-amber-300 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>
              {isAr
                ? `أيام مكتملة: ${storyCompletions} · شخصيات: ${unlockedEndings.length}/18`
                : `Days Cleared: ${storyCompletions} · Endings: ${unlockedEndings.length}/18`}
            </span>
          </div>
        )}
      </div>

      {/* Center-Top Title Lockup (leaves live 2D Cairo Rooftop fighters visible!) */}
      <div className="flex flex-col items-center text-center -mt-4 sm:-mt-8">
        <CairoLogoSvg compact={screen === 'menu'} />
        {screen === 'splash' && (
          <p className="mt-2 bg-[#16100b]/90 text-amber-200 comic-border-sm px-4 py-1.5 rounded-lg text-sm sm:text-base font-bold max-w-md">
            {isAr
              ? 'يوم واحد عادي في القاهرة... ١٨ شخصية، ٧ أحياء، ومهرجانات مولعة!'
              : 'One ordinary day in Cairo... 18 iconic characters, 7 neighborhoods & procedural Mahraganat!'}
          </p>
        )}
      </div>

      {/* Bottom Interactive Dock */}
      <div className="flex flex-col items-center gap-3 pointer-events-auto pb-1">
        {screen === 'splash' ? (
          <>
            <button
              onClick={enterMenu}
              className="comic-border bg-gradient-to-b from-amber-400 to-orange-600 hover:from-amber-300 hover:to-orange-500 text-[#16100b] font-display text-3xl sm:text-4xl px-12 py-3 rounded-xl cursor-pointer transition-transform hover:scale-105 active:scale-95"
            >
              {isAr ? 'اتكل على الله — ابدأ!' : 'PRESS START!'}
            </button>
            <div className="bg-[#16100b]/85 text-amber-100/90 px-4 py-1.5 rounded-md text-xs sm:text-sm font-semibold tracking-wide">
              {isAr
                ? 'WASD حركة · J/K/U/I ضرب · 1/2/3 حركات خاصة · Space فاض بيا · Esc إيقاف'
                : 'WASD Move · J/K/U/I Attacks · 1/2/3 Specials · Space Super · Esc Pause'}
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 w-full max-w-4xl">
              <button
                onClick={startStorySelect}
                className="col-span-2 sm:col-span-2 comic-border bg-gradient-to-b from-amber-400 to-orange-600 hover:from-amber-300 hover:to-orange-500 text-[#16100b] p-3.5 rounded-xl flex items-center justify-center gap-2.5 cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                <Flame className="w-6 h-6 shrink-0" />
                <div className="text-start">
                  <div className="font-display text-2xl leading-none">{isAr ? 'يوم جديد (القصة)' : 'NEW DAY (STORY)'}</div>
                  <div className="text-xs font-extrabold opacity-85">
                    {isAr ? '٦ الصبح لـ ١٢ بالليل' : '6:00 AM to Midnight'}
                  </div>
                </div>
              </button>

              <button
                onClick={startArcadeSelect}
                className="comic-border bg-[#dc2626] hover:bg-[#ef4444] text-white p-3 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                <Swords className="w-5 h-5 text-amber-200" />
                <span className="font-display text-xl leading-none">{isAr ? 'الكل ضد الكل' : 'ARCADE'}</span>
                <span className="text-[11px] font-bold text-amber-100/90">{isAr ? '١٨ شخصية' : '18 Fighters'}</span>
              </button>

              <button
                onClick={() => startVersusSelect(false)}
                className="comic-border bg-[#1e3a8a] hover:bg-[#2563eb] text-white p-3 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                <Users className="w-5 h-5 text-amber-300" />
                <span className="font-display text-xl leading-none">{isAr ? 'خناقة ودية' : 'VERSUS'}</span>
                <span className="text-[11px] font-bold text-sky-100">{isAr ? 'ضد الكمبيوتر' : 'vs CPU'}</span>
              </button>

              <div className="grid grid-cols-2 sm:grid-cols-1 gap-2">
                <button
                  onClick={() => startVersusSelect(true)}
                  className="comic-border-sm bg-[#0f766e] hover:bg-[#14b8a6] text-white px-2.5 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>{isAr ? 'لاعبين (2P)' : '2P Local'}</span>
                </button>
                <button
                  onClick={startTraining}
                  className="comic-border-sm bg-[#334155] hover:bg-[#475569] text-amber-100 px-2.5 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Dumbbell className="w-4 h-4 text-amber-300" />
                  <span>{isAr ? 'الإحماء' : 'Training'}</span>
                </button>
              </div>
            </div>

            <div className="bg-[#16100b]/85 text-amber-100/85 px-4 py-1 rounded-md text-xs font-semibold">
              {isAr
                ? 'WASD حركة · J/K/U/I ضرب · L صد · Q تريقة (+5% صبر) · 1/2/3 خاص · Space فاض بيا · F1 Hitboxes'
                : 'WASD Move · J/K/U/I Attacks · L Block · Q Taunt (+5% Patience) · 1/2/3 Specials · Space Super · F1 Hitboxes'}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
