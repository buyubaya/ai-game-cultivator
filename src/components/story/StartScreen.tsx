import React from 'react';
import { Compass, Swords, UserPlus } from 'lucide-react';
import { GameMode, RoguelikeMetaStats } from '../../types/story';
import { CULTIVATION_REALMS_11 } from '../../data/worldData';

interface StartScreenProps {
  onSelectMode: (mode: GameMode) => void;
  onStartNewJourney: () => void;
  hasExistingSave: boolean;
  onContinueJourney?: () => void;
  metaStats?: RoguelikeMetaStats;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  onSelectMode,
  onStartNewJourney,
  hasExistingSave,
  onContinueJourney,
  metaStats,
}) => {
  const highestRealmName =
    CULTIVATION_REALMS_11[metaStats?.highestRealm ?? 0]?.name ?? CULTIVATION_REALMS_11[0].name;

  return (
    <div className="min-h-dvh bg-[#EFE4CC] text-ink-950 flex flex-col items-center px-4 sm:px-8 pt-0 pb-6 sm:pb-9 relative overflow-hidden">
      {/* Full-bleed cleaned sunset-mountain wallpaper (Chinese text and human figure removed) */}
      <img
        src="/assets/tieudaotu_wallpaper.jpg?v=2"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />
      {/* Soft top sky wash for title legibility while leaving the coral sun & silhouette crisp */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-paper-card/72 via-paper-canvas/16 to-ink-950/45 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(250,245,233,0.68)_0%,rgba(241,230,206,0.14)_46%,rgba(36,38,34,0.18)_100%)] pointer-events-none"
      />

      {/* Subtle mounted-scroll hairline frame */}
      <div
        aria-hidden="true"
        className="absolute inset-3 sm:inset-5 border border-paper-card/55 ring-1 ring-gold/20 pointer-events-none rounded-[2px]"
      />

      {/* Upper Sky Zone: Title branding centered between top of screen and action buttons */}
      <div className="flex-1 w-full max-w-4xl mx-auto z-10 flex flex-col items-center justify-center text-center">
        <h1 className="font-calligraphy whitespace-nowrap text-[clamp(2.75rem,11vw,6.25rem)] font-normal tracking-wide leading-[1.08] text-[#9E322B] drop-shadow-[0_2px_12px_rgba(250,245,233,0.94)]">
          Phàm Nhân Lộ
        </h1>
      </div>

      {/* Lower Zone: Meta stats & floating parchment action buttons over the stone battlement */}
      <div className="w-full max-w-md mx-auto z-10 flex flex-col items-center space-y-3 pb-2 sm:pb-4">
        {metaStats && metaStats.totalRuns > 0 && (
          <div className="w-full grid grid-cols-3 gap-2 bg-paper-card/92 backdrop-blur-[3px] border border-paper-line rounded-[4px] p-2.5 text-center shadow-[0_6px_22px_rgba(28,30,26,0.22)]">
            <div>
              <div className="font-mono-tab text-base font-bold text-ink-950">
                {metaStats.totalRuns}
              </div>
              <div className="text-[10px] text-ink-800">Số lượt</div>
            </div>
            <div className="border-x border-paper-line/80 px-1">
              <div className="text-xs font-semibold text-gold truncate pt-0.5">
                {highestRealmName}
              </div>
              <div className="text-[10px] text-ink-800">Cảnh giới cao nhất</div>
            </div>
            <div>
              <div className="font-mono-tab text-base font-bold text-jade">
                {metaStats.victories}
              </div>
              <div className="text-[10px] text-ink-800">Trảm Tà Thần</div>
            </div>
          </div>
        )}

        <div className="w-full space-y-2.5">
          {hasExistingSave && onContinueJourney && (
            <button
              type="button"
              onClick={onContinueJourney}
              className="w-full h-13 bg-paper-card/94 hover:bg-[#F3E9D2] backdrop-blur-[3px] border border-crimson/55 text-ink-950 font-medium rounded-[4px] transition-all flex items-center justify-center gap-3 cursor-pointer shadow-[0_6px_18px_rgba(24,26,22,0.24)] active:scale-[0.99]"
            >
              <Compass className="w-5 h-5 text-[#9E322B]" />
              <span className="text-base font-semibold">Tiếp tục hành trình</span>
            </button>
          )}

          <button
            type="button"
            onClick={onStartNewJourney}
            className="w-full h-13 bg-crimson hover:bg-crimson-hover text-paper-card border border-[#7E251F]/60 font-semibold rounded-[4px] transition-all flex items-center justify-center gap-3 cursor-pointer shadow-[0_8px_24px_rgba(24,26,22,0.34)] active:scale-[0.99]"
          >
            <UserPlus className="w-5 h-5" />
            <span className="text-base font-bold">Bước vào tiên lộ (Lượt mới)</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('balance-workbench')}
            className="w-full h-12 bg-paper-card/90 hover:bg-paper-muted backdrop-blur-[3px] border border-paper-line text-ink-950 font-medium rounded-[4px] transition-all flex items-center justify-center gap-3 cursor-pointer shadow-[0_4px_14px_rgba(24,26,22,0.2)] active:scale-[0.99]"
          >
            <Swords className="w-4 h-4 text-steel" />
            <span className="text-sm sm:text-base">Mộng Đạo (Cân bằng võ kỹ & đấu trường)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
