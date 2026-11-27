import React, { useState } from 'react';
import { Play, RotateCcw, Home, Settings, BookOpen, Trophy, Clock, Coins, Droplets, X } from 'lucide-react';
import { getCharacter } from '../data/characters';
import { useGameStore } from '../store/gameStore';
import { Difficulty, GraphicsQuality } from '../types/game';
import { useCharacterPortrait } from '../engine/SpriteChromaLoader';

export const PauseModal: React.FC = () => {
  const { lang, p1CharId, setPaused, openSettings, rematch, returnToMenu } = useGameStore();
  const [showMoves, setShowMoves] = useState(false);
  const isAr = lang === 'ar';
  const char = getCharacter(p1CharId);

  return (
    <div className="fixed inset-0 bg-[#120d0a]/88 z-40 flex items-center justify-center p-4">
      <div className="comic-border bg-[#1f1610] max-w-lg w-full rounded-2xl p-6 animate-pop-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-4xl text-amber-400">
            {isAr ? 'استراحة محارب' : 'PAUSED'}
          </h2>
          <button
            onClick={() => setPaused(false)}
            className="comic-border-sm bg-[#2d2017] text-amber-200 p-2 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {showMoves ? (
          <div className="space-y-2 mb-5 max-h-[55vh] overflow-y-auto">
            <div className="font-bold text-amber-300 text-sm mb-2">
              {isAr ? `حركات ${char.nameAr}:` : `${char.nameEn} Move List:`}
            </div>
            {[char.normals.lp, char.normals.hp, char.normals.lk, char.normals.hk, ...char.specials, char.superMove].map(
              (m) => (
                <div
                  key={m.id}
                  className="bg-black/40 border border-amber-500/25 rounded-lg p-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-amber-100 text-sm">{isAr ? m.nameAr : m.nameEn}</div>
                    <div className="text-[11px] text-amber-300/80">
                      {isAr ? `ضرر: ${m.damage}` : `Damage: ${m.damage}`}
                    </div>
                  </div>
                  <span className="bg-amber-400 text-[#16100b] font-black text-xs px-2.5 py-1 rounded">
                    {m.input}
                  </span>
                </div>
              )
            )}
            <div className="bg-black/40 border border-emerald-500/35 rounded-lg p-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-emerald-300 text-sm">{isAr ? 'تريقة (+٥٪ صبر)' : 'Taunt (+5% Patience)'}</div>
                <div className="text-[11px] text-amber-300/80">
                  {isAr ? 'تستفز الخصم وتملى عداد الصبر' : 'Build +5% Patience meter'}
                </div>
              </div>
              <span className="bg-emerald-400 text-[#16100b] font-black text-xs px-2.5 py-1 rounded">Q / LB</span>
            </div>
            <button
              onClick={() => setShowMoves(false)}
              className="w-full comic-border-sm bg-[#2d2017] text-amber-200 font-bold py-2 rounded-lg mt-2 cursor-pointer"
            >
              {isAr ? 'رجوع للقائمة' : 'Back'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => setPaused(false)}
              className="comic-border bg-amber-400 hover:bg-amber-300 text-[#16100b] font-display text-2xl py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{isAr ? 'كمّل الخناقة' : 'RESUME'}</span>
            </button>

            <button
              onClick={() => setShowMoves(true)}
              className="comic-border-sm bg-[#2d2017] hover:bg-[#3e2d21] text-amber-100 font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-5 h-5 text-amber-400" />
              <span>{isAr ? 'قائمة الحركات' : 'Move List'}</span>
            </button>

            <button
              onClick={rematch}
              className="comic-border-sm bg-[#2d2017] hover:bg-[#3e2d21] text-amber-100 font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5 text-amber-400" />
              <span>{isAr ? 'عيد الجولة' : 'Restart Match'}</span>
            </button>

            <button
              onClick={() => {
                setPaused(false);
                openSettings();
              }}
              className="comic-border-sm bg-[#2d2017] hover:bg-[#3e2d21] text-amber-100 font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Settings className="w-5 h-5 text-amber-400" />
              <span>{isAr ? 'الإعدادات' : 'Settings'}</span>
            </button>

            <button
              onClick={returnToMenu}
              className="comic-border-sm bg-red-900/80 hover:bg-red-800 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-5 h-5" />
              <span>{isAr ? 'القائمة الرئيسية' : 'Main Menu'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const ResultsScreen: React.FC = () => {
  const { lang, mode, lastResult, continueAfterResults, rematch, returnToMenu } = useGameStore();
  const winnerId = lastResult ? (lastResult.winner === 1 ? lastResult.p1Id : lastResult.p2Id) : 'al_mowaten';
  const winnerPortrait = useCharacterPortrait(winnerId);
  const isAr = lang === 'ar';
  if (!lastResult) return null;

  const winnerChar = getCharacter(winnerId);
  const p1Won = lastResult.winner === 1;

  return (
    <div className="fixed inset-0 bg-[#120d0a]/90 z-30 flex items-center justify-center p-4">
      <div className="comic-border bg-[#1f1610] max-w-xl w-full rounded-2xl p-6 text-center animate-pop-in">
        <div className="inline-flex items-center gap-2 bg-amber-400 text-[#16100b] font-black text-xs px-3 py-1 rounded-md mb-2">
          <Trophy className="w-4 h-4" />
          {lastResult.perfect
            ? isAr
              ? 'ولا لمسك!'
              : 'PERFECT!'
            : p1Won
              ? isAr
                ? 'انتصار ساحق!'
                : 'VICTORY!'
              : isAr
                ? 'اتأخرت على الشغل!'
                : 'DEFEATED!'}
        </div>

        {winnerPortrait && (
          <div className="w-28 h-28 mx-auto my-2 rounded-2xl comic-border-sm bg-gradient-to-br from-amber-300 to-orange-600 overflow-hidden">
            <img src={winnerPortrait} alt={winnerChar.nameEn} className="w-full h-full object-cover object-top scale-110" />
          </div>
        )}

        <h2 className="font-display text-4xl sm:text-5xl text-amber-400 mb-2">
          {isAr ? `الفائز: ${winnerChar.nameAr}` : `WINNER: ${winnerChar.nameEn}`}
        </h2>

        <p className="bg-[#fffbeb] text-[#16100b] comic-border-sm rounded-xl p-3 font-extrabold text-sm sm:text-base mb-5">
          “{isAr ? winnerChar.catchphrases.win[0] : winnerChar.catchphrases.winEn[0]}”
        </p>

        {/* Match Stats */}
        <div className="grid grid-cols-3 gap-2.5 mb-6">
          <div className="bg-black/40 border border-amber-500/25 rounded-xl p-3">
            <div className="text-[11px] font-bold text-amber-300/80">{isAr ? 'أعلى كومبو' : 'Max Combo'}</div>
            <div className="font-display text-3xl text-white tabular-nums">{lastResult.maxCombo}x</div>
          </div>
          <div className="bg-black/40 border border-amber-500/25 rounded-xl p-3">
            <div className="text-[11px] font-bold text-amber-300/80">{isAr ? 'الضرر' : 'Damage'}</div>
            <div className="font-display text-3xl text-white tabular-nums">{lastResult.damageDealt}</div>
          </div>
          <div className="bg-black/40 border border-amber-500/25 rounded-xl p-3">
            <div className="text-[11px] font-bold text-amber-300/80">{isAr ? 'الوقت' : 'Time'}</div>
            <div className="font-display text-3xl text-white tabular-nums">{lastResult.elapsedSec}s</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={continueAfterResults}
            className="comic-border bg-gradient-to-b from-amber-400 to-orange-600 hover:from-amber-300 hover:to-orange-500 text-[#16100b] font-display text-2xl px-8 py-2.5 rounded-xl cursor-pointer"
          >
            {mode === 'story' && !p1Won
              ? isAr
                ? 'حاول تاني (+٧٥ دقيقة تأخير)'
                : 'Retry (+75m Late)'
              : isAr
                ? 'كمّل!'
                : 'CONTINUE!'}
          </button>

          <button
            onClick={rematch}
            className="comic-border-sm bg-[#2d2017] hover:bg-[#3f2e22] text-amber-100 font-bold px-5 py-3 rounded-xl cursor-pointer"
          >
            {isAr ? 'تاني' : 'Rematch'}
          </button>

          <button
            onClick={returnToMenu}
            className="comic-border-sm bg-[#2d2017] hover:bg-[#3f2e22] text-amber-100 font-bold px-5 py-3 rounded-xl cursor-pointer"
          >
            {isAr ? 'القائمة' : 'Menu'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EndingScreen: React.FC = () => {
  const { lang, endingType, p1CharId, money, returnToMenu } = useGameStore();
  const isAr = lang === 'ar';
  const char = getCharacter(p1CharId);

  const content =
    endingType === 'late'
      ? {
          icon: <Clock className="w-12 h-12 text-red-400 mx-auto mb-2" />,
          titleAr: 'اتخصم منك يوم!',
          titleEn: 'DOCKED A FULL DAY OF PAY!',
          bodyAr:
            'المدير زعقلك قدام المكتب كله عشان اتأخرت أكتر من ٤ ساعات بين الطوابير والخناقات... بس على الأقل عملت كومبو حلو!',
          bodyEn:
            'Your boss yelled in front of the whole office after 4+ hours of Cairo delays... at least your combos were legendary!',
          tagAr: 'نهاية التأخير',
          tagEn: 'LATE FOR WORK ENDING',
        }
      : endingType === 'broke'
        ? {
            icon: <Coins className="w-12 h-12 text-amber-400 mx-auto mb-2" />,
            titleAr: 'الـ ٢٠٠ جنيه خلصوا!',
            titleEn: 'BROKE ENDING — 0 EGP LEFT!',
            bodyAr:
              'دفعت للسايس والبواب والكمين لحد ما المحفظة فضيت... روّحت البيت مشي على رجليك عشان مفيش أجرة الميكروباص!',
            bodyEn:
              'You paid the Sayes, the Doorman, and the Checkpoint until your wallet hit zero... walked all the way home!',
            tagAr: 'نهاية التفليس',
            tagEn: 'BROKE ENDING',
          }
        : endingType === 'arcade_clear'
          ? {
              icon: <Trophy className="w-12 h-12 text-amber-400 mx-auto mb-2" />,
              titleAr: `أسطورة القاهرة: ${char.nameAr}!`,
              titleEn: `CAIRO CHAMPION: ${char.nameEn}!`,
              bodyAr: `غلبت كل شخصيات القاهرة بما فيهم أمين الشرطة! تم فتح بطاقة النهاية الخاصة بـ ${char.nameAr}.`,
              bodyEn: `You cleared the entire Cairo Arcade ladder including Officer Amin! Unlocked ending card for ${char.nameEn}.`,
              tagAr: 'بطل الأركيد',
              tagEn: 'ARCADE CLEAR',
            }
          : {
              icon: <Droplets className="w-12 h-12 text-sky-400 mx-auto mb-2" />,
              titleAr: 'بكرة نفس اليوم...',
              titleEn: 'TOMORROW, SAME DAY...',
              bodyAr: `الساعة ١٢:٣٠ بالليل. وصلت البيت أخيراً، فتحت الحنفية... مفيش مية! ابتسمت بهدوء، نمت على السرير، ومعاك ${money} جنيه في جيبك. بكرة نفس اليوم من ٦ الصبح!`,
              bodyEn: `12:30 AM. Finally home. You turn on the tap... no water! You smile peacefully, fall asleep with ${money} EGP left. Tomorrow at 6:00 AM, it all begins again!`,
              tagAr: 'النهاية الحقيقية',
              tagEn: 'TRUE ENDING',
            };

  return (
    <div className="fixed inset-0 bg-[#0d0907]/96 z-40 flex items-center justify-center p-4">
      <div className="comic-border bg-[#1c140e] max-w-2xl w-full rounded-2xl p-8 text-center animate-pop-in">
        {content.icon}
        <div className="inline-block bg-amber-400/20 text-amber-300 border border-amber-400/50 text-xs font-black px-3 py-1 rounded mb-3">
          {isAr ? content.tagAr : content.tagEn}
        </div>
        <h1 className="font-display text-5xl sm:text-6xl text-amber-400 comic-text-shadow mb-4">
          {isAr ? content.titleAr : content.titleEn}
        </h1>
        <p className="bg-[#fffbeb] text-[#16100b] comic-border-sm rounded-xl p-5 font-extrabold text-base sm:text-lg leading-relaxed mb-6">
          {isAr ? content.bodyAr : content.bodyEn}
        </p>
        <button
          onClick={returnToMenu}
          className="comic-border bg-gradient-to-b from-amber-400 to-orange-600 hover:from-amber-300 hover:to-orange-500 text-[#16100b] font-display text-3xl px-10 py-3 rounded-xl cursor-pointer"
        >
          {isAr ? 'العودة للقائمة الرئيسية' : 'BACK TO MAIN MENU'}
        </button>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC = () => {
  const { lang, settings, updateSettings, toggleLang, closeSettings } = useGameStore();
  const isAr = lang === 'ar';

  return (
    <div className="fixed inset-0 bg-[#120d0a]/92 z-40 flex items-center justify-center p-4">
      <div className="comic-border bg-[#1f1610] max-w-lg w-full rounded-2xl p-6 animate-pop-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-4xl text-amber-400">
            {isAr ? 'الإعدادات' : 'SETTINGS'}
          </h2>
          <button
            onClick={closeSettings}
            className="comic-border-sm bg-[#2d2017] text-amber-200 p-2 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Music Volume */}
          <div>
            <div className="flex justify-between text-sm font-bold text-amber-100 mb-1">
              <span>{isAr ? 'صوت المهرجانات والموسيقى' : 'Mahraganat Music Volume'}</span>
              <span className="tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => updateSettings({ musicVolume: parseFloat(e.target.value), muted: false })}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          {/* SFX Volume */}
          <div>
            <div className="flex justify-between text-sm font-bold text-amber-100 mb-1">
              <span>{isAr ? 'صوت المؤثرات والكلاكس' : 'SFX & Comic Sounds'}</span>
              <span className="tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => updateSettings({ sfxVolume: parseFloat(e.target.value), muted: false })}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          {/* Difficulty */}
          <div>
            <div className="text-sm font-bold text-amber-100 mb-1.5">{isAr ? 'مستوى الصعوبة' : 'Difficulty'}</div>
            <div className="grid grid-cols-3 gap-2">
              {(['easy', 'normal', 'cairene'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => updateSettings({ difficulty: d })}
                  className={`comic-border-sm py-2 rounded-lg font-bold text-sm cursor-pointer ${
                    settings.difficulty === d ? 'bg-amber-400 text-[#16100b]' : 'bg-[#2b1e15] text-amber-100'
                  }`}
                >
                  {d === 'easy'
                    ? isAr
                      ? 'سهل'
                      : 'Easy'
                    : d === 'normal'
                      ? isAr
                        ? 'عادي'
                        : 'Normal'
                      : isAr
                        ? 'قاهري!'
                        : 'Cairene!'}
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality */}
          <div>
            <div className="text-sm font-bold text-amber-100 mb-1.5">{isAr ? 'جودة الجرافيك' : 'Graphics Quality'}</div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => updateSettings({ quality: q })}
                  className={`comic-border-sm py-2 rounded-lg font-bold text-sm cursor-pointer ${
                    settings.quality === q ? 'bg-amber-400 text-[#16100b]' : 'bg-[#2b1e15] text-amber-100'
                  }`}
                >
                  {q === 'low'
                    ? isAr
                      ? 'خفيف'
                      : 'Low'
                    : q === 'medium'
                      ? isAr
                        ? 'متوسط'
                        : 'Medium'
                      : isAr
                        ? 'عالي'
                        : 'High'}
                </button>
              ))}
            </div>
          </div>

          {/* Touch Controls */}
          <div>
            <div className="text-sm font-bold text-amber-100 mb-1.5">
              {isAr ? 'أزرار اللمس على الشاشة' : 'On-Screen Touch Controls'}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'on', 'off'] as const).map((modeOpt) => (
                <button
                  key={modeOpt}
                  onClick={() => updateSettings({ showTouchControls: modeOpt })}
                  className={`comic-border-sm py-2 rounded-lg font-bold text-xs cursor-pointer ${
                    settings.showTouchControls === modeOpt ? 'bg-amber-400 text-[#16100b]' : 'bg-[#2b1e15] text-amber-100'
                  }`}
                >
                  {modeOpt === 'auto'
                    ? isAr
                      ? 'تلقائي'
                      : 'Auto'
                    : modeOpt === 'on'
                      ? isAr
                        ? 'تشغيل دائماً'
                        : 'Always On'
                      : isAr
                        ? 'إخفاء'
                        : 'Off'}
                </button>
              ))}
            </div>
          </div>

          {/* Language Toggle */}
          <button
            onClick={toggleLang}
            className="w-full comic-border-sm bg-[#2b1e15] hover:bg-[#3c2a1d] text-amber-200 font-bold py-2.5 rounded-xl cursor-pointer"
          >
            {isAr ? 'تبديل اللغة إلى English' : 'Switch Language to العربية (RTL)'}
          </button>

          <button
            onClick={closeSettings}
            className="w-full comic-border bg-amber-400 hover:bg-amber-300 text-[#16100b] font-display text-2xl py-2.5 rounded-xl cursor-pointer"
          >
            {isAr ? 'حفظ وإغلاق' : 'SAVE & CLOSE'}
          </button>
        </div>
      </div>
    </div>
  );
};
