import React from 'react';
import { Pause, Volume2, VolumeX, Coins, Clock, Shield, Zap } from 'lucide-react';
import { STORY_STAGES } from '../data/stages';
import { useGameStore } from '../store/gameStore';
import { ShibshibIcon } from './CairoLogoSvg';
import { TouchButton } from '../engine/Game2DEngine';
import { useCharacterPortrait } from '../engine/SpriteChromaLoader';

interface Props {
  onTouchInput: (btn: TouchButton, pressed: boolean) => void;
}

function getComboLabel(combo: number, isAr: boolean): string {
  if (combo >= 12) return isAr ? 'أسطورة الحتة!!' : 'NEIGHBORHOOD LEGEND!!';
  if (combo >= 8) return isAr ? 'إيه ده يا عم!!' : 'WHAT IS THIS?!';
  if (combo >= 5) return isAr ? 'يا جامد!' : 'BEAST MODE!';
  if (combo >= 3) return isAr ? 'حلوة!' : 'NICE!';
  return isAr ? 'ضربات' : 'HITS';
}

export const FightHud: React.FC<Props> = ({ onTouchInput }) => {
  const {
    hud,
    lang,
    mode,
    money,
    storyStageIndex,
    settings,
    setPaused,
    toggleMute,
  } = useGameStore();

  const p1Portrait = useCharacterPortrait(hud?.p1.id ?? 'al_mowaten');
  const p2Portrait = useCharacterPortrait(hud?.p2.id ?? 'angry_neighbor');

  const isAr = lang === 'ar';
  if (!hud) return null;

  const p1Pct = Math.max(0, Math.min(100, (hud.p1.hp / hud.p1.maxHp) * 100));
  const p2Pct = Math.max(0, Math.min(100, (hud.p2.hp / hud.p2.maxHp) * 100));
  const p1Ready = hud.p1.patience >= 100;
  const p2Ready = hud.p2.patience >= 100;

  const isTouchDevice =
    settings.showTouchControls === 'on' ||
    (settings.showTouchControls === 'auto' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0));

  const storyStage = mode === 'story' ? STORY_STAGES[storyStageIndex] : null;

  const bindTouch = (btn: TouchButton) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onTouchInput(btn, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onTouchInput(btn, false);
    },
    onPointerLeave: () => onTouchInput(btn, false),
    onPointerCancel: () => onTouchInput(btn, false),
  });

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-2.5 sm:p-4" dir="ltr">
      {/* === TOP PERIMETER HEALTH & WALL CLOCK BAR === */}
      <div className="w-full max-w-6xl mx-auto flex flex-col gap-1.5">
        <div className="flex items-start gap-2 sm:gap-3 w-full">
          {/* P1 Cartoon Portrait */}
          <div className="hidden sm:flex w-14 h-14 rounded-xl comic-border-sm bg-gradient-to-br from-amber-500 to-orange-700 overflow-hidden shrink-0 items-center justify-center">
            {p1Portrait && (
              <img src={p1Portrait} alt={hud.p1.nameEn} className="w-full h-full object-cover object-top scale-110" />
            )}
          </div>

          {/* P1 Health ("الأعصاب") */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs sm:text-sm font-black mb-0.5 px-1">
              <span className="text-amber-300 comic-text-shadow truncate">
                {isAr ? hud.p1.nameAr : hud.p1.nameEn}
              </span>
              <span className="text-amber-100/90 text-[11px] bg-[#16100b]/85 px-1.5 rounded">
                {isAr ? 'الأعصاب' : 'NERVES'}
              </span>
            </div>
            <div className="h-5 sm:h-6 bg-[#1b1410] comic-border-sm rounded-md overflow-hidden relative">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${p1Pct}%`,
                  background: p1Pct > 30 ? 'linear-gradient(90deg, #ea580c, #facc15)' : '#dc2626',
                }}
              />
              <span className="absolute inset-0 flex items-center justify-end px-2 text-[11px] font-black text-white comic-text-shadow tabular-nums">
                {hud.p1.hp}
              </span>
            </div>
            {/* Round Win Shibshib Icons + Status Tags */}
            <div className="flex items-center justify-between mt-1 px-0.5">
              <div className="flex items-center gap-1">
                <ShibshibIcon active={hud.p1.roundsWon >= 1} />
                <ShibshibIcon active={hud.p1.roundsWon >= 2} />
              </div>
              <div className="flex items-center gap-1 text-[10px] font-black">
                {hud.p1.statusEffects.confused > 0 && (
                  <span className="bg-purple-600 text-white px-1.5 py-0.5 rounded">
                    {isAr ? 'ملخبط!' : 'CONFUSED'}
                  </span>
                )}
                {hud.p1.statusEffects.sealed > 0 && (
                  <span className="bg-red-700 text-white px-1.5 py-0.5 rounded">
                    {isAr ? 'مرفوض!' : 'STAMPED'}
                  </span>
                )}
                {hud.p1.statusEffects.slowed > 0 && (
                  <span className="bg-amber-700 text-white px-1.5 py-0.5 rounded">
                    {isAr ? 'بطيء' : 'SLOW'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center Cheap Cairo Wall Clock Timer */}
          <div className="flex flex-col items-center shrink-0">
            <div
              className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full comic-border flex flex-col items-center justify-center tabular-nums ${
                hud.timer <= 10 ? 'bg-red-600 text-amber-200' : 'bg-[#fffbeb] text-[#16100b]'
              }`}
            >
              <span className="font-display text-2xl sm:text-3xl leading-none">{hud.timer}</span>
              <span className="text-[8px] font-black uppercase tracking-tight">
                {isAr ? `ج${hud.roundNumber}` : `R${hud.roundNumber}`}
              </span>
            </div>

            {storyStage && (
              <div className="mt-1 flex items-center gap-1.5 bg-[#16100b]/90 comic-border-sm px-2 py-0.5 rounded text-[10px] font-black text-amber-300 tabular-nums">
                <Clock className="w-3 h-3" />
                <span>{storyStage.timeLabel}</span>
                <span className="text-emerald-400 flex items-center gap-0.5">
                  <Coins className="w-3 h-3" />
                  {money}
                </span>
              </div>
            )}
          </div>

          {/* P2 Health ("الأعصاب") */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs sm:text-sm font-black mb-0.5 px-1">
              <span className="text-amber-100/90 text-[11px] bg-[#16100b]/85 px-1.5 rounded">
                {isAr ? 'الأعصاب' : 'NERVES'}
              </span>
              <span className="text-amber-300 comic-text-shadow truncate">
                {isAr ? hud.p2.nameAr : hud.p2.nameEn}
              </span>
            </div>
            <div className="h-5 sm:h-6 bg-[#1b1410] comic-border-sm rounded-md overflow-hidden relative">
              <div
                className="h-full ml-auto transition-all duration-100"
                style={{
                  width: `${p2Pct}%`,
                  background: p2Pct > 30 ? 'linear-gradient(270deg, #dc2626, #f59e0b)' : '#991b1b',
                }}
              />
              <span className="absolute inset-0 flex items-center justify-start px-2 text-[11px] font-black text-white comic-text-shadow tabular-nums">
                {hud.p2.hp}
              </span>
            </div>
            <div className="flex items-center justify-between mt-1 px-0.5">
              <div className="flex items-center gap-1 text-[10px] font-black">
                {hud.p2.deskHp !== undefined && hud.p2.deskHp > 0 && (
                  <span className="bg-amber-700 text-amber-100 px-1.5 py-0.5 rounded flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    {isAr ? `درع المكتب: ${hud.p2.deskHp}/3` : `DESK: ${hud.p2.deskHp}/3`}
                  </span>
                )}
                {hud.p2.statusEffects.phase2 && (
                  <span className="bg-yellow-500 text-[#16100b] px-1.5 py-0.5 rounded">
                    {isAr ? 'مرحلة ٢!' : 'PHASE 2!'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <ShibshibIcon active={hud.p2.roundsWon >= 2} />
                <ShibshibIcon active={hud.p2.roundsWon >= 1} />
              </div>
            </div>
          </div>

          {/* P2 Cartoon Portrait (mirrored to face center) */}
          <div className="hidden sm:flex w-14 h-14 rounded-xl comic-border-sm bg-gradient-to-br from-red-600 to-rose-900 overflow-hidden shrink-0 items-center justify-center">
            {p2Portrait && (
              <img
                src={p2Portrait}
                alt={hud.p2.nameEn}
                className="w-full h-full object-cover object-top scale-110 -scale-x-110"
              />
            )}
          </div>

          {/* Pause & Mute Utility Icons */}
          <div className="flex flex-col gap-1 pointer-events-auto shrink-0">
            <button
              onClick={() => setPaused(true)}
              className="comic-border-sm bg-[#1a120c] hover:bg-[#2a1d13] text-amber-200 p-1.5 rounded-lg cursor-pointer"
              title={isAr ? 'إيقاف (Esc)' : 'Pause (Esc)'}
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              onClick={toggleMute}
              className="comic-border-sm bg-[#1a120c] hover:bg-[#2a1d13] text-amber-200 p-1.5 rounded-lg cursor-pointer"
              title={isAr ? 'كتم الصوت' : 'Mute'}
            >
              {settings.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Special Rules Banner (Madame Afaf Breakfast Break / Kids Mini-Game / Honk Counter) */}
        {hud.specialBanner && (
          <div className="mx-auto comic-border-sm bg-amber-400 text-[#16100b] font-black text-xs sm:text-sm px-4 py-1 rounded-lg text-center">
            {hud.specialBanner}
          </div>
        )}
      </div>

      {/* === MID-SCREEN OVERLAYS (Zero occlusion during neutral play) === */}
      <div className="relative flex-1 w-full">
        {/* Blind Status Flash (from Ticket / Hazard Lights!) */}
        {hud.p1.statusEffects.blind > 0 && (
          <div className="absolute inset-0 bg-amber-200/70 flex items-center justify-center">
            <div className="comic-border bg-white text-[#16100b] font-display text-3xl px-6 py-3 rounded-xl rotate-[-5deg]">
              {isAr ? 'إيصال / فلاشر في وشك!' : 'BLINDED!'}
            </div>
          </div>
        )}

        {/* Fighter Speech Bubbles */}
        {hud.p1.speechBubble && (
          <div className="absolute top-4 left-4 max-w-[230px] comic-border-sm bg-[#fffbeb] text-[#16100b] font-extrabold text-xs sm:text-sm px-3 py-2 rounded-2xl animate-pop-in">
            “{hud.p1.speechBubble}”
          </div>
        )}
        {hud.p2.speechBubble && (
          <div className="absolute top-4 right-4 max-w-[230px] comic-border-sm bg-[#fffbeb] text-[#16100b] font-extrabold text-xs sm:text-sm px-3 py-2 rounded-2xl animate-pop-in">
            “{hud.p2.speechBubble}”
          </div>
        )}

        {/* Balcony Crowd Shout Bubble */}
        {hud.crowdBubble && (
          <div
            className="absolute top-12 -translate-x-1/2 bg-[#16100b]/90 text-amber-300 border-2 border-amber-400 font-black text-xs px-3 py-1 rounded-full animate-pop-in"
            style={{ left: `${hud.crowdBubble.xPct}%` }}
          >
            📣 {hud.crowdBubble.text}
          </div>
        )}

        {/* Egyptian Slang Combo Counter */}
        {hud.p1.combo >= 2 && (
          <div className="absolute top-1/3 left-4 animate-pop-in">
            <div className="font-display text-5xl text-amber-400 comic-text-shadow leading-none tabular-nums">
              {hud.p1.combo}x
            </div>
            <div className="comic-border-sm bg-red-600 text-amber-200 font-black text-xs px-2 py-0.5 rounded inline-block">
              {getComboLabel(hud.p1.combo, isAr)}
            </div>
          </div>
        )}
        {hud.p2.combo >= 2 && (
          <div className="absolute top-1/3 right-4 text-right animate-pop-in">
            <div className="font-display text-5xl text-red-400 comic-text-shadow leading-none tabular-nums">
              {hud.p2.combo}x
            </div>
            <div className="comic-border-sm bg-[#16100b] text-amber-300 font-black text-xs px-2 py-0.5 rounded inline-block">
              {getComboLabel(hud.p2.combo, isAr)}
            </div>
          </div>
        )}

        {/* Super Move Cut-in is rendered full-screen on the 2D cartoon canvas! */}

        {/* Round Start / KO / Perfect Announcement */}
        {hud.announcement && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <div className="comic-border bg-gradient-to-b from-amber-400 to-orange-600 text-[#16100b] font-display text-4xl sm:text-6xl px-8 py-3 rounded-2xl animate-pop-in">
              {hud.announcement}
            </div>
            {hud.announcementSub && (
              <div className="mt-2 bg-[#16100b] text-amber-300 font-black text-lg px-4 py-1 rounded-lg comic-border-sm">
                {hud.announcementSub}
              </div>
            )}
          </div>
        )}
      </div>

      {/* === BOTTOM SUPER METERS ("الصبر" -> "فاض بيا!") + OPTIONAL MOBILE TOUCH CONTROLS === */}
      <div className="w-full max-w-6xl mx-auto flex flex-col gap-2">
        {isTouchDevice && (
          <div
            className="flex items-end justify-between w-full pointer-events-auto pb-1"
            style={{ transform: `scale(${settings.touchScale})`, transformOrigin: 'bottom center' }}
          >
            {/* Left Virtual D-Pad */}
            <div className="grid grid-cols-3 gap-1.5 w-36">
              <div />
              <button
                {...bindTouch('up')}
                className="comic-border-sm bg-[#1a120c]/85 active:bg-amber-400 text-amber-200 h-11 rounded-lg font-black text-lg"
              >
                ▲
              </button>
              <div />
              <button
                {...bindTouch('left')}
                className="comic-border-sm bg-[#1a120c]/85 active:bg-amber-400 text-amber-200 h-11 rounded-lg font-black text-lg"
              >
                ◀
              </button>
              <button
                {...bindTouch('down')}
                className="comic-border-sm bg-[#1a120c]/85 active:bg-amber-400 text-amber-200 h-11 rounded-lg font-black text-lg"
              >
                ▼
              </button>
              <button
                {...bindTouch('right')}
                className="comic-border-sm bg-[#1a120c]/85 active:bg-amber-400 text-amber-200 h-11 rounded-lg font-black text-lg"
              >
                ▶
              </button>
            </div>

            {/* Right Attack + Special + Super Pad */}
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex gap-1.5">
                <button
                  {...bindTouch('taunt')}
                  className="comic-border-sm bg-emerald-700/90 active:bg-emerald-400 text-white px-2.5 h-10 rounded-lg font-black text-xs"
                >
                  {isAr ? 'تريقة' : 'TAUNT'}
                </button>
                <button
                  {...bindTouch('sp1')}
                  className="comic-border-sm bg-sky-700/90 active:bg-sky-400 text-white px-2.5 h-10 rounded-lg font-black text-xs"
                >
                  SP1
                </button>
                <button
                  {...bindTouch('sp2')}
                  className="comic-border-sm bg-purple-700/90 active:bg-purple-400 text-white px-2.5 h-10 rounded-lg font-black text-xs"
                >
                  SP2
                </button>
                <button
                  {...bindTouch('superBtn')}
                  disabled={!p1Ready}
                  className={`comic-border-sm px-3 h-10 rounded-lg font-display text-base ${
                    p1Ready ? 'bg-amber-400 text-[#16100b]' : 'bg-zinc-800/80 text-zinc-500'
                  }`}
                >
                  {isAr ? 'فاض بيا!' : 'SUPER'}
                </button>
              </div>
              <div className="flex gap-1.5">
                <button
                  {...bindTouch('block')}
                  className="comic-border-sm bg-slate-700/90 active:bg-slate-400 text-white w-12 h-12 rounded-xl font-black text-xs"
                >
                  {isAr ? 'صد' : 'BLK'}
                </button>
                <button
                  {...bindTouch('lp')}
                  className="comic-border-sm bg-amber-600/90 active:bg-amber-300 text-white w-12 h-12 rounded-xl font-black text-sm"
                >
                  LP
                </button>
                <button
                  {...bindTouch('hp')}
                  className="comic-border-sm bg-red-600/90 active:bg-red-400 text-white w-12 h-12 rounded-xl font-black text-sm"
                >
                  HP
                </button>
                <button
                  {...bindTouch('hk')}
                  className="comic-border-sm bg-orange-600/90 active:bg-orange-400 text-white w-12 h-12 rounded-xl font-black text-sm"
                >
                  HK
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Patience / Super Meters */}
        <div className="flex items-center gap-4 w-full">
          {/* P1 Patience ("الصبر") */}
          <div className="flex-1">
            <div className="flex items-center justify-between text-[11px] font-black mb-0.5 px-1">
              <span className={p1Ready ? 'text-amber-300 comic-text-shadow flex items-center gap-1' : 'text-sky-200 comic-text-shadow'}>
                {p1Ready && <Zap className="w-3.5 h-3.5 fill-current" />}
                {p1Ready
                  ? isAr
                    ? 'فاض بيا! (اضغط Space أو J+K)'
                    : "I'VE HAD IT! (Press Space / J+K)"
                  : isAr
                    ? 'الصبر'
                    : 'PATIENCE'}
              </span>
              <span className="text-amber-100 tabular-nums">{hud.p1.patience}%</span>
            </div>
            <div className="h-3.5 bg-[#16100b] comic-border-sm rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${hud.p1.patience}%`,
                  background: p1Ready
                    ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                    : 'linear-gradient(90deg, #0284c7, #38bdf8)',
                }}
              />
            </div>
          </div>

          <div className="hidden md:block text-[11px] font-bold bg-[#16100b]/85 text-amber-200/85 px-3 py-1 rounded-md shrink-0">
            {isAr
              ? 'J/K/U/I ضرب · L صد · Q تريقة · 1/2/3 خاص · Space فاض بيا · F1 Hitbox'
              : 'J/K/U/I Hit · L Block · Q Taunt · 1/2/3 Special · Space Super · F1 Hitbox'}
          </div>

          {/* P2 Patience ("الصبر") */}
          <div className="flex-1">
            <div className="flex items-center justify-between text-[11px] font-black mb-0.5 px-1">
              <span className="text-amber-100 tabular-nums">{hud.p2.patience}%</span>
              <span className={p2Ready ? 'text-amber-300 comic-text-shadow' : 'text-sky-200 comic-text-shadow'}>
                {p2Ready ? (isAr ? 'فاض بيه!' : 'SUPER READY!') : isAr ? 'الصبر' : 'PATIENCE'}
              </span>
            </div>
            <div className="h-3.5 bg-[#16100b] comic-border-sm rounded-full overflow-hidden">
              <div
                className="h-full ml-auto transition-all duration-100"
                style={{
                  width: `${hud.p2.patience}%`,
                  background: p2Ready
                    ? 'linear-gradient(270deg, #f59e0b, #ef4444)'
                    : 'linear-gradient(270deg, #0284c7, #38bdf8)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
