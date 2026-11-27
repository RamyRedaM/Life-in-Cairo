import React, { useState } from 'react';
import { MapPin, ArrowRight, ArrowLeft, Play } from 'lucide-react';
import { NEIGHBORHOODS } from '../data/stages';
import { useGameStore } from '../store/gameStore';
import { NeighborhoodId } from '../types/game';
import { audioEngine } from '../audio/MahraganatAudioEngine';

interface Props {
  onHoverNeighborhood: (id: NeighborhoodId) => void;
}

export const NeighborhoodSelect: React.FC<Props> = ({ onHoverNeighborhood }) => {
  const { lang, neighborhood, confirmNeighborhood, returnToMenu } = useGameStore();
  const [selected, setSelected] = useState<NeighborhoodId>(neighborhood);
  const isAr = lang === 'ar';

  const currentHood = NEIGHBORHOODS.find((n) => n.id === selected) ?? NEIGHBORHOODS[0];

  const handleSelect = (id: NeighborhoodId) => {
    audioEngine.playUiClick();
    setSelected(id);
    onHoverNeighborhood(id);
  };

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-4 sm:p-6 z-20">
      {/* Top Header */}
      <div className="flex items-center justify-between pointer-events-auto">
        <button
          onClick={returnToMenu}
          className="comic-border-sm bg-[#1a120c] hover:bg-[#2a1d13] text-amber-100 px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 cursor-pointer"
        >
          {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{isAr ? 'رجوع' : 'Back'}</span>
        </button>

        <div className="comic-border bg-[#1a120c] px-5 py-2 rounded-xl text-center">
          <div className="font-display text-2xl sm:text-3xl text-amber-400 leading-none">
            {isAr ? 'ساكن فين في القاهرة؟' : 'PICK YOUR CAIRO NEIGHBORHOOD'}
          </div>
          <div className="text-xs text-amber-100/80 font-semibold mt-0.5">
            {isAr
              ? 'الحي بيغيّر شكل العمارات، التوك توك، المترو والنيل في مراحل الصبح والليل'
              : 'Changes building styles, tuk-tuks, metro & Nile visuals in morning & night stages'}
          </div>
        </div>

        <div className="w-20" />
      </div>

      {/* Bottom Consolidated Dock (keeps 2D Cairo Map unobstructed in the center!) */}
      <div className="pointer-events-auto w-full max-w-5xl mx-auto flex flex-col gap-3">
        {/* Selected District Preview Banner */}
        <div className="comic-border bg-[#1a120c]/95 p-3.5 sm:p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-lg comic-border-sm flex items-center justify-center shrink-0"
              style={{ backgroundColor: currentHood.buildingColor }}
            >
              <MapPin className="w-6 h-6 text-amber-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl sm:text-3xl text-amber-400">
                  {isAr ? currentHood.nameAr : currentHood.nameEn}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {isAr ? 'بداية اليوم 06:00 AM · 200 ج.م' : 'Start 06:00 AM · 200 EGP'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-amber-100/90 font-semibold">
                {isAr ? currentHood.vibeAr : currentHood.vibeEn}
              </p>
            </div>
          </div>

          <button
            onClick={() => confirmNeighborhood(selected)}
            className="w-full sm:w-auto comic-border bg-gradient-to-b from-amber-400 to-orange-600 hover:from-amber-300 hover:to-orange-500 text-[#16100b] font-display text-2xl px-7 py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-transform hover:scale-105 active:scale-95 shrink-0"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{isAr ? 'ابدأ اليوم!' : 'START DAY!'}</span>
          </button>
        </div>

        {/* 7 Neighborhood Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {NEIGHBORHOODS.map((h) => {
            const active = h.id === selected;
            return (
              <button
                key={h.id}
                onClick={() => handleSelect(h.id)}
                onMouseEnter={() => {
                  setSelected(h.id);
                  onHoverNeighborhood(h.id);
                }}
                className={`comic-border-sm p-2.5 rounded-lg text-center cursor-pointer transition-transform ${
                  active
                    ? 'bg-amber-400 text-[#16100b] -translate-y-1 font-black'
                    : 'bg-[#1a120c]/95 text-amber-100 hover:bg-[#2a1d13] font-bold'
                }`}
              >
                <div
                  className="w-full h-2 rounded-sm mb-1.5 border border-[#16100b]"
                  style={{ backgroundColor: h.buildingColor }}
                />
                <div className="text-sm sm:text-base leading-tight font-display">
                  {isAr ? h.nameAr : h.nameEn}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
