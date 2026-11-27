import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { CHARACTERS, getCharacter } from '../data/characters';
import { useGameStore } from '../store/gameStore';
import { audioEngine } from '../audio/MahraganatAudioEngine';
import { useCharacterPortrait } from '../engine/SpriteChromaLoader';
import { CharacterDef } from '../types/game';

interface Props {
  onPreviewChange: (p1Id: string, p2Id?: string) => void;
}

const PortraitChip: React.FC<{ ch: CharacterDef; size?: string }> = ({ ch, size = 'w-10 h-10' }) => {
  const portrait = useCharacterPortrait(ch.id);
  return (
    <div
      className={`${size} rounded-md border-2 border-[#16100b] shrink-0 overflow-hidden flex items-center justify-center relative`}
      style={{
        background: `linear-gradient(145deg, ${ch.palette.main}, ${ch.palette.accent})`,
      }}
    >
      {portrait ? (
        <img
          src={portrait}
          alt={ch.nameEn}
          className="w-full h-full object-cover object-top scale-110"
          draggable={false}
        />
      ) : (
        <div className="w-full h-full flex flex-col">
          <div className="h-1/2 w-full" style={{ backgroundColor: ch.palette.skin }} />
          <div className="h-1/2 w-full" style={{ backgroundColor: ch.palette.main }} />
        </div>
      )}
    </div>
  );
};

export const CharacterSelectScreen: React.FC<Props> = ({ onPreviewChange }) => {
  const { lang, mode, selectingSlot, p1CharId, pickCharacter, returnToMenu } = useGameStore();
  const [hoveredId, setHoveredId] = useState<string>(p1CharId);
  const isAr = lang === 'ar';

  const activeChar = getCharacter(hoveredId);

  useEffect(() => {
    if (mode === 'versus_cpu' || mode === 'versus_2p') {
      if (selectingSlot === 2) {
        onPreviewChange(p1CharId, hoveredId);
      } else {
        onPreviewChange(hoveredId);
      }
    } else {
      onPreviewChange(hoveredId);
    }
  }, [hoveredId, selectingSlot, p1CharId, mode, onPreviewChange]);

  const titleText =
    mode === 'arcade'
      ? isAr
        ? 'الكل ضد الكل — اختار بطلك'
        : 'ARCADE — PICK YOUR FIGHTER'
      : mode === 'training'
        ? isAr
          ? 'الإحماء — اختار شخصية للتدريب'
          : 'TRAINING — PICK A FIGHTER'
        : selectingSlot === 1
          ? isAr
            ? 'اختار اللاعب الأول (P1)'
            : 'SELECT PLAYER 1'
          : mode === 'versus_2p'
            ? isAr
              ? 'اختار اللاعب التاني (P2)'
              : 'SELECT PLAYER 2'
            : isAr
              ? 'اختار الخصم (CPU)'
              : 'SELECT OPPONENT (CPU)';

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-5 z-20">
      {/* Top Header */}
      <div className="flex items-center justify-between pointer-events-auto">
        <button
          onClick={returnToMenu}
          className="comic-border-sm bg-[#1a120c] hover:bg-[#2a1d13] text-amber-100 px-3.5 py-2 rounded-lg font-bold text-sm flex items-center gap-1.5 cursor-pointer"
        >
          {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{isAr ? 'القائمة' : 'Menu'}</span>
        </button>

        <div className="comic-border bg-[#1a120c] px-5 py-1.5 rounded-xl text-center">
          <div className="font-display text-xl sm:text-3xl text-amber-400 leading-none">{titleText}</div>
        </div>

        <div className="w-20" />
      </div>

      {/* Bottom Consolidated Character Info + 6x3 Grid (center viewport clear for live 2D fighter!) */}
      <div className="pointer-events-auto w-full max-w-6xl mx-auto flex flex-col gap-2.5">
        {/* Compact Active Character Banner */}
        <div className="comic-border bg-[#1a120c]/95 p-3 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <PortraitChip ch={activeChar} size="w-16 h-16" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-2xl sm:text-3xl text-amber-400 leading-none">
                  {isAr ? activeChar.nameAr : activeChar.nameEn}
                </span>
                <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-red-600/80 text-white border border-[#16100b]">
                  {isAr ? activeChar.styleAr : activeChar.styleEn}
                </span>
                {activeChar.specialRules && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-400 text-[#16100b] flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {isAr ? 'قواعد خاصة' : 'Special Rules'}
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs sm:text-sm text-amber-100/95 font-bold">
                “{isAr ? activeChar.catchphrases.intro[0] : activeChar.catchphrases.introEn[0]}”
              </div>
              <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-amber-200/80 font-semibold">
                {activeChar.specials.map((sp) => (
                  <span key={sp.id} className="bg-black/40 px-2 py-0.5 rounded border border-amber-500/30">
                    [{sp.shortcut}] {isAr ? sp.nameAr : sp.nameEn}
                  </span>
                ))}
                <span className="bg-orange-600/40 text-amber-200 px-2 py-0.5 rounded border border-orange-400/50">
                  [Space] {isAr ? activeChar.superMove.nameAr : activeChar.superMove.nameEn}
                </span>
              </div>
            </div>
          </div>

          {/* Compact Stats + Confirm CTA */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
              <div className="bg-black/40 px-2.5 py-1 rounded border border-amber-500/20">
                <div className="text-amber-300/80">{isAr ? 'أعصاب' : 'HP'}</div>
                <div className="text-sm text-white tabular-nums">{activeChar.stats.health}</div>
              </div>
              <div className="bg-black/40 px-2.5 py-1 rounded border border-amber-500/20">
                <div className="text-amber-300/80">{isAr ? 'سرعة' : 'SPD'}</div>
                <div className="text-sm text-white tabular-nums">{Math.round(activeChar.stats.speed * 10)}</div>
              </div>
              <div className="bg-black/40 px-2.5 py-1 rounded border border-amber-500/20">
                <div className="text-amber-300/80">{isAr ? 'قوة' : 'PWR'}</div>
                <div className="text-sm text-white tabular-nums">{Math.round(activeChar.stats.power * 10)}</div>
              </div>
            </div>

            <button
              onClick={() => pickCharacter(hoveredId)}
              className="comic-border bg-gradient-to-b from-amber-400 to-orange-600 hover:from-amber-300 hover:to-orange-500 text-[#16100b] font-display text-2xl px-6 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-105 active:scale-95 shrink-0"
            >
              <Check className="w-5 h-5 stroke-[3]" />
              <span>{isAr ? 'اختار!' : 'PICK!'}</span>
            </button>
          </div>
        </div>

        {/* 6 x 3 Roster Grid (All 18 Realistic Cairo Caricatures!) */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 max-h-[34vh] overflow-y-auto p-0.5">
          {CHARACTERS.map((ch) => {
            const isSel = ch.id === hoveredId;
            return (
              <button
                key={ch.id}
                onMouseEnter={() => {
                  setHoveredId(ch.id);
                  audioEngine.playUiClick();
                }}
                onClick={() => {
                  if (hoveredId === ch.id) {
                    pickCharacter(ch.id);
                  } else {
                    setHoveredId(ch.id);
                    audioEngine.playUiClick();
                  }
                }}
                className={`comic-border-sm p-1.5 rounded-lg flex items-center gap-2 text-start cursor-pointer transition-transform ${
                  isSel
                    ? 'bg-amber-400 text-[#16100b] scale-[1.02]'
                    : 'bg-[#1a120c]/95 text-amber-100 hover:bg-[#2c1f14]'
                }`}
              >
                <PortraitChip ch={ch} size="w-10 h-10" />
                <div className="min-w-0">
                  <div className="font-bold text-[11px] sm:text-xs leading-tight truncate">
                    {isAr ? ch.nameAr : ch.nameEn}
                  </div>
                  <div className={`text-[10px] truncate ${isSel ? 'text-[#16100b]/80 font-bold' : 'text-amber-300/70'}`}>
                    {isAr ? ch.titleAr : ch.titleEn}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
