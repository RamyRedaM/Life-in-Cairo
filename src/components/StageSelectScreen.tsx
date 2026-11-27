import React from 'react';
import { ArrowLeft, ArrowRight, Sun, Sunset, Moon, Sunrise } from 'lucide-react';
import { NEIGHBORHOODS, STAGES } from '../data/stages';
import { useGameStore } from '../store/gameStore';
import { TimeOfDay } from '../types/game';
import { getStageBgUrl } from '../engine/SpriteChromaLoader';

const TimeIcon: React.FC<{ tod: TimeOfDay }> = ({ tod }) => {
  if (tod === 'dawn') return <Sunrise className="w-4 h-4 text-orange-300" />;
  if (tod === 'noon') return <Sun className="w-4 h-4 text-yellow-300" />;
  if (tod === 'golden') return <Sunset className="w-4 h-4 text-amber-400" />;
  return <Moon className="w-4 h-4 text-sky-300" />;
};

export const StageSelectScreen: React.FC = () => {
  const { lang, neighborhood, pickStage, setScreen } = useGameStore();
  const isAr = lang === 'ar';

  return (
    <div className="fixed inset-0 bg-[#120d0a]/94 z-30 flex flex-col p-4 sm:p-6 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setScreen('character_select')}
          className="comic-border-sm bg-[#1a120c] hover:bg-[#2a1d13] text-amber-100 px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 cursor-pointer"
        >
          {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{isAr ? 'رجوع' : 'Back'}</span>
        </button>

        <h2 className="font-display text-3xl sm:text-4xl text-amber-400 comic-text-shadow">
          {isAr ? 'اختار مكان الخناقة' : 'SELECT CAIRO ARENA'}
        </h2>

        <div className="w-20" />
      </div>

      {/* Neighborhood Picker Strip for street/building stages */}
      <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1">
        <span className="text-xs font-bold text-amber-300 shrink-0">
          {isAr ? 'الحي:' : 'District:'}
        </span>
        {NEIGHBORHOODS.map((n) => (
          <button
            key={n.id}
            onClick={() => useGameStore.setState({ neighborhood: n.id })}
            className={`px-3 py-1 rounded-md text-xs font-bold border-2 border-[#16100b] cursor-pointer shrink-0 ${
              neighborhood === n.id
                ? 'bg-amber-400 text-[#16100b]'
                : 'bg-[#241a13] text-amber-100 hover:bg-[#33241a]'
            }`}
          >
            {isAr ? n.nameAr : n.nameEn}
          </button>
        ))}
      </div>

      {/* Stage Grid with Realistic Cairo Cartoon Thumbnails */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 overflow-y-auto flex-1 pr-1">
        {STAGES.filter((s) => s.id !== 'training_yard').map((stage) => (
          <button
            key={stage.id}
            onClick={() => pickStage(stage.id)}
            className="comic-border relative overflow-hidden bg-[#1a120c] hover:brightness-110 p-3.5 rounded-xl text-start flex flex-col justify-between gap-2 min-h-[126px] cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-95 group"
          >
            <img
              src={getStageBgUrl(stage.id)}
              alt={stage.nameEn}
              className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:opacity-75 transition-opacity"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#120d0a] via-[#120d0a]/45 to-transparent" />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="bg-black/60 p-1 rounded">
                <TimeIcon tod={stage.timeOfDay} />
              </div>
              <span className="text-[10px] font-extrabold uppercase bg-black/70 text-amber-200 px-2 py-0.5 rounded">
                {stage.musicTrack === 'boss_night'
                  ? isAr
                    ? 'مهرجان زعيم'
                    : 'Boss Beat'
                  : stage.musicTrack === 'mahragan_rush'
                    ? isAr
                      ? 'مهرجان سريع'
                      : 'Fast Mahragan'
                    : isAr
                      ? 'شعبي'
                      : 'Shaabi'}
              </span>
            </div>
            <div className="relative z-10">
              <div className="font-display text-xl text-amber-100 comic-text-shadow leading-tight">
                {isAr ? stage.nameAr : stage.nameEn}
              </div>
              <div className="text-[11px] text-amber-200 font-semibold mt-0.5 truncate">
                {stage.shopSigns[0]}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
