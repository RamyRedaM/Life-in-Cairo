import React, { useEffect } from 'react';
import { Clock, Coins, Swords, FastForward, Wallet, Hourglass } from 'lucide-react';
import { getCharacter } from '../data/characters';
import { getStage, NEIGHBORHOOD_MAP, STORY_STAGES } from '../data/stages';
import { useGameStore } from '../store/gameStore';
import { audioEngine } from '../audio/MahraganatAudioEngine';
import { getStageBgUrl, useCharacterPortrait } from '../engine/SpriteChromaLoader';

function formatStoryClock(baseMinutes: number, lateMinutes: number): string {
  const total = (baseMinutes + lateMinutes) % (24 * 60);
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
}

export const ComicCutsceneScreen: React.FC = () => {
  const { lang, storyStageIndex, money, lateMinutes, neighborhood, proceedFromCutscene } = useGameStore();
  const isAr = lang === 'ar';
  const story = STORY_STAGES[storyStageIndex];
  const hood = NEIGHBORHOOD_MAP[neighborhood];
  const p1Portrait = useCharacterPortrait('al_mowaten');
  const oppPortrait = useCharacterPortrait(story?.opponentId ?? 'angry_neighbor');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        proceedFromCutscene();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [proceedFromCutscene]);

  if (!story) return null;
  const stageBg = getStageBgUrl(story.stageId);

  return (
    <div className="fixed inset-0 bg-[#140e0a] z-30 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto">
      {/* Subtle Illustrated Stage Backdrop */}
      <img
        src={stageBg}
        alt=""
        className="fixed inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
      />

      {/* Top Story Timeline Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-2">
          <span className="comic-border-sm bg-amber-400 text-[#16100b] px-3 py-1 rounded-lg font-black text-sm flex items-center gap-1.5 tabular-nums">
            <Clock className="w-4 h-4" />
            {formatStoryClock(story.minutesFromMidnight, lateMinutes)}
          </span>
          <span className="comic-border-sm bg-[#1f1610] text-amber-200 px-3 py-1 rounded-lg font-bold text-sm">
            {isAr ? hood.nameAr : hood.nameEn}
          </span>
          <span className="comic-border-sm bg-[#1f1610] text-emerald-300 px-3 py-1 rounded-lg font-black text-sm flex items-center gap-1 tabular-nums">
            <Coins className="w-4 h-4" />
            {money} {isAr ? 'ج.م' : 'EGP'}
          </span>
        </div>

        <div className="font-display text-2xl sm:text-3xl text-amber-400 comic-text-shadow">
          {isAr
            ? `الفصل ${storyStageIndex + 1}/${STORY_STAGES.length}: ${story.titleAr}`
            : `Stage ${storyStageIndex + 1}/${STORY_STAGES.length}: ${story.titleEn}`}
        </div>
      </div>

      {/* Comic Book Halftone Panels with Real Cairo Caricatures */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl w-full mx-auto my-4 flex-1 items-stretch">
        {story.cutscene.map((panel, idx) => {
          const panelPortrait = panel.speakerSide === 'left' ? p1Portrait : oppPortrait;
          return (
            <div
              key={idx}
              className="comic-border comic-halftone rounded-xl p-4 flex flex-col justify-between relative overflow-hidden min-h-[250px] animate-pop-in"
              style={{ backgroundColor: panel.bgTint }}
            >
              <img
                src={stageBg}
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity pointer-events-none"
              />

              <div className="relative z-10 flex items-center justify-between">
                <span className="bg-[#16100b] text-amber-300 font-black text-xs px-2.5 py-1 rounded">
                  #{idx + 1} · {isAr ? panel.speakerAr : panel.speakerEn}
                </span>
                <span className="text-xs font-black uppercase bg-black/50 text-amber-200 px-2 py-0.5 rounded">
                  {panel.mood === 'shock'
                    ? '!!'
                    : panel.mood === 'annoyed'
                      ? '?!'
                      : panel.mood === 'ready'
                        ? 'FIGHT!'
                        : '...'}
                </span>
              </div>

              {/* Character Caricature Portrait + Comic Speech Bubble */}
              <div className="relative z-10 my-auto py-3 flex flex-col items-center gap-2.5">
                {panelPortrait && (
                  <div className="w-24 h-24 rounded-full comic-border-sm bg-amber-100/90 overflow-hidden shrink-0">
                    <img
                      src={panelPortrait}
                      alt=""
                      className={`w-full h-full object-cover object-top scale-110 ${
                        panel.speakerSide === 'right' ? '-scale-x-110' : ''
                      }`}
                    />
                  </div>
                )}
                <div className="bg-[#fffbeb] text-[#16100b] comic-border-sm rounded-2xl p-3.5 font-extrabold text-sm sm:text-base leading-relaxed w-full text-center">
                  “{isAr ? panel.textAr : panel.textEn}”
                </div>
              </div>

              <div className="relative z-10 text-[11px] font-bold text-amber-100/90 text-end">
                {story.timeLabel}
              </div>
            </div>
          );
        })}
      </div>

      {/* Continue Button */}
      <div className="relative z-10 flex justify-center">
        <button
          onClick={proceedFromCutscene}
          className="comic-border bg-gradient-to-b from-amber-400 to-orange-600 hover:from-amber-300 hover:to-orange-500 text-[#16100b] font-display text-3xl px-10 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer transition-transform hover:scale-105 active:scale-95"
        >
          <FastForward className="w-6 h-6" />
          <span>{isAr ? 'كمّل!' : 'CONTINUE!'}</span>
        </button>
      </div>
    </div>
  );
};

export const ChoiceScreen: React.FC = () => {
  const {
    lang,
    storyStageIndex,
    money,
    skipCaption,
    choosePayOrWait,
    chooseFight,
    dismissSkipCaption,
  } = useGameStore();
  const isAr = lang === 'ar';
  const story = STORY_STAGES[storyStageIndex];
  const choice = story?.choice;

  if (!story || !choice) return null;

  const canAfford = choice.type !== 'pay' || money >= (choice.costMoney ?? 0);

  return (
    <div className="fixed inset-0 bg-[#120d0a]/94 z-30 flex items-center justify-center p-4">
      <div className="comic-border bg-[#1f1610] max-w-xl w-full rounded-2xl p-6 text-center animate-pop-in">
        {skipCaption ? (
          <>
            <div className="font-display text-4xl text-amber-400 mb-3">
              {isAr ? 'اختيار مواطن مسالم...' : 'Peaceful Citizen Choice...'}
            </div>
            <p className="bg-[#fffbeb] text-[#16100b] comic-border-sm rounded-xl p-4 text-lg font-extrabold mb-6">
              “{skipCaption}”
            </p>
            <button
              onClick={dismissSkipCaption}
              className="comic-border bg-amber-400 hover:bg-amber-300 text-[#16100b] font-display text-2xl px-8 py-2.5 rounded-xl cursor-pointer"
            >
              {isAr ? 'كمّل يومك' : 'Continue Day'}
            </button>
          </>
        ) : (
          <>
            <div className="inline-flex items-center gap-2 bg-amber-400/20 border border-amber-400/50 text-amber-300 px-3 py-1 rounded-lg text-xs font-black mb-3">
              <Coins className="w-4 h-4" />
              {isAr ? `معاك حالياً: ${money} جنيه` : `Current Wallet: ${money} EGP`}
            </div>

            <h2 className="font-display text-4xl text-amber-400 mb-3">
              {choice.type === 'pay'
                ? isAr
                  ? 'ادفع ولا اتخانق؟'
                  : 'PAY OR FIGHT?'
                : isAr
                  ? 'استنى في الطابور ولا اتخانق؟'
                  : 'WAIT IN QUEUE OR FIGHT?'}
            </h2>

            <p className="text-amber-100 text-base sm:text-lg font-bold mb-6">
              {isAr ? choice.promptAr : choice.promptEn}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={chooseFight}
                className="comic-border bg-gradient-to-b from-red-500 to-red-700 hover:from-red-400 hover:to-red-600 text-white p-4 rounded-xl flex flex-col items-center gap-1 cursor-pointer transition-transform hover:scale-105"
              >
                <Swords className="w-7 h-7 text-amber-300" />
                <span className="font-display text-3xl">{isAr ? 'اتخانق!' : 'FIGHT!'}</span>
                <span className="text-xs font-bold text-amber-100">
                  {isAr ? 'وفر فلوسك وكرامتك' : 'Keep your money & pride'}
                </span>
              </button>

              <button
                onClick={choosePayOrWait}
                disabled={!canAfford}
                className={`comic-border p-4 rounded-xl flex flex-col items-center gap-1 transition-transform ${
                  canAfford
                    ? 'bg-[#2e231b] hover:bg-[#3f3025] text-amber-200 cursor-pointer hover:scale-105'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-60'
                }`}
              >
                {choice.type === 'pay' ? (
                  <Wallet className="w-7 h-7 text-emerald-400" />
                ) : (
                  <Hourglass className="w-7 h-7 text-amber-400" />
                )}
                <span className="font-display text-2xl">
                  {isAr ? choice.skipLabelAr : choice.skipLabelEn}
                </span>
                <span className="text-xs font-bold opacity-80">
                  {choice.type === 'pay'
                    ? isAr
                      ? 'عدّي الخناقة (خطر التفليس)'
                      : 'Skip fight (Broke risk)'
                    : isAr
                      ? 'عدّي الخناقة (خطر التأخير)'
                      : 'Skip fight (Late risk)'}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const VsScreen: React.FC = () => {
  const { lang, p1CharId, p2CharId, stageId, mode, arcadeIndex, arcadeLadder, startMatchFromVs } = useGameStore();
  const isAr = lang === 'ar';
  const c1 = getCharacter(p1CharId);
  const c2 = getCharacter(p2CharId);
  const stage = getStage(stageId);
  const stageBg = getStageBgUrl(stageId);
  const p1Port = useCharacterPortrait(p1CharId);
  const p2Port = useCharacterPortrait(p2CharId);

  useEffect(() => {
    audioEngine.playSuperActivate();
    const timer = window.setTimeout(() => {
      startMatchFromVs();
    }, 2600);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        clearTimeout(timer);
        startMatchFromVs();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [startMatchFromVs]);

  return (
    <div
      onClick={startMatchFromVs}
      className="fixed inset-0 bg-[#120d0a] z-30 flex flex-col justify-between p-6 cursor-pointer overflow-hidden"
    >
      <img
        src={stageBg}
        alt=""
        className="fixed inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
      />

      {/* Top Arena Banner */}
      <div className="relative z-10 text-center">
        {mode === 'arcade' && (
          <div className="text-xs font-black text-amber-300 mb-1">
            {isAr
              ? `معركة الأركيد ${arcadeIndex + 1} / ${arcadeLadder.length}`
              : `ARCADE MATCH ${arcadeIndex + 1} / ${arcadeLadder.length}`}
          </div>
        )}
        <div className="inline-block comic-border-sm bg-amber-400 text-[#16100b] font-display text-2xl sm:text-3xl px-6 py-1 rounded-lg">
          {isAr ? stage.nameAr : stage.nameEn}
        </div>
      </div>

      {/* Split VS Card with Real Egyptian Cartoon Portraits */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 items-center gap-4 max-w-5xl w-full mx-auto">
        {/* P1 Card */}
        <div
          className="comic-border rounded-2xl p-4 text-center animate-pop-in flex flex-col items-center"
          style={{ backgroundColor: c1.palette.main }}
        >
          {p1Port && (
            <div className="w-36 h-36 rounded-2xl comic-border-sm bg-[#fffbeb]/90 overflow-hidden mb-3">
              <img src={p1Port} alt={c1.nameEn} className="w-full h-full object-cover object-top scale-110" />
            </div>
          )}
          <div className="bg-[#16100b] text-amber-300 font-display text-3xl px-4 py-1 rounded-lg w-full">
            {isAr ? c1.nameAr : c1.nameEn}
          </div>
          <div className="mt-2.5 bg-[#fffbeb] text-[#16100b] comic-border-sm rounded-xl p-2.5 font-extrabold text-sm w-full">
            “{isAr ? c1.catchphrases.intro[0] : c1.catchphrases.introEn[0]}”
          </div>
        </div>

        {/* Giant Comic "ضد" / VS Emblem */}
        <div className="flex flex-col items-center justify-center">
          <div className="comic-border bg-red-600 text-amber-300 font-display text-6xl sm:text-7xl w-28 h-28 rounded-full flex items-center justify-center rotate-[-6deg]">
            {isAr ? 'ضد' : 'VS'}
          </div>
        </div>

        {/* P2 Card */}
        <div
          className="comic-border rounded-2xl p-4 text-center animate-pop-in flex flex-col items-center"
          style={{ backgroundColor: c2.palette.main }}
        >
          {p2Port && (
            <div className="w-36 h-36 rounded-2xl comic-border-sm bg-[#fffbeb]/90 overflow-hidden mb-3">
              <img
                src={p2Port}
                alt={c2.nameEn}
                className="w-full h-full object-cover object-top scale-110 -scale-x-110"
              />
            </div>
          )}
          <div className="bg-[#16100b] text-amber-300 font-display text-3xl px-4 py-1 rounded-lg w-full">
            {isAr ? c2.nameAr : c2.nameEn}
          </div>
          <div className="mt-2.5 bg-[#fffbeb] text-[#16100b] comic-border-sm rounded-xl p-2.5 font-extrabold text-sm w-full">
            “{isAr ? c2.catchphrases.intro[0] : c2.catchphrases.introEn[0]}”
          </div>
        </div>
      </div>

      <div className="relative z-10 text-center text-amber-200/90 text-sm font-bold">
        {isAr ? 'اضغط في أي مكان أو Space للبدء فوراً...' : 'Click anywhere or press Space to jump in...'}
      </div>
    </div>
  );
};
