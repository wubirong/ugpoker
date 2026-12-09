import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Layers, Monitor, RotateCcw, Volume2, VolumeX, Zap } from 'lucide-react';
import { formatScore } from '../data/economy';
import { BlindDef, GamePhase } from '../types/game';

interface LeftHudSidebarProps {
  phase: GamePhase;
  ante: number;
  endlessMode: boolean;
  currentBlind: BlindDef;
  currentBlindScore: number;
  money: number;
  handsLeft: number;
  discardsLeft: number;
  drawPileCount: number;
  totalDeckCount: number;
  previewHandName: string | null;
  previewHandLevel: number | null;
  displayChips: number;
  displayMult: number;
  displayHandScore: number | null;
  animSpeed: 1 | 2;
  muted: boolean;
  crtEnabled: boolean;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onToggleCrt: () => void;
  onOpenHandsModal: () => void;
  onOpenDeckModal: () => void;
  onRestartRun: () => void;
}

export const LeftHudSidebar: React.FC<LeftHudSidebarProps> = ({
  phase,
  ante,
  endlessMode,
  currentBlind,
  currentBlindScore,
  money,
  handsLeft,
  discardsLeft,
  drawPileCount,
  totalDeckCount,
  previewHandName,
  previewHandLevel,
  displayChips,
  displayMult,
  displayHandScore,
  animSpeed,
  muted,
  crtEnabled,
  onToggleSpeed,
  onToggleMute,
  onToggleCrt,
  onOpenHandsModal,
  onOpenDeckModal,
  onRestartRun,
}) => {
  const progressPct = Math.min(100, Math.round((currentBlindScore / Math.max(1, currentBlind.targetScore)) * 100));
  const isScoring = phase === 'SCORING';

  return (
    <aside className="w-full lg:w-80 shrink-0 bg-[#11181C]/95 border-b lg:border-b-0 lg:border-r border-white/10 p-4 flex flex-col gap-4 z-20">
      {/* Blind Target Card */}
      <div className="rounded-xl bg-[#0B1114] border border-white/10 p-3.5">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
          <span>{endlessMode ? `无尽底注 ${ante}` : `底注 ${ante} / 8`}</span>
          <span>赏金 ${currentBlind.reward}</span>
        </div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <h2 className="font-display text-lg font-extrabold text-white truncate">
            {currentBlind.name}
          </h2>
          {currentBlind.type === 'boss' && (
            <span className="text-xs font-bold text-rose-400 shrink-0">首领</span>
          )}
        </div>

        {currentBlind.bossDescription && (
          <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/25 rounded-lg px-2.5 py-1.5 mb-2.5 leading-snug">
            {currentBlind.bossDescription}
          </p>
        )}

        <div className="flex items-baseline justify-between mb-1.5">
          <span className="text-xs text-slate-400">目标分数</span>
          <span className="text-xl font-extrabold font-mono-num text-rose-400">
            {formatScore(currentBlind.targetScore)}
          </span>
        </div>

        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs text-slate-400">当前得分</span>
          <span className="text-xl font-extrabold font-mono-num text-amber-300">
            {formatScore(currentBlindScore)}
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-400"
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', stiffness: 180, damping: 24 }}
          />
        </div>
      </div>

      {/* Live Chips × Mult Scoring Counter */}
      <div className="rounded-xl bg-[#0B1114] border border-white/10 p-3.5">
        <div className="flex items-center justify-between min-h-[24px] mb-2.5">
          {previewHandName ? (
            <>
              <span className="font-display text-base font-bold text-white truncate">
                {previewHandName}
              </span>
              <span className="text-xs font-mono-num text-cyan-300 shrink-0">
                等级 {previewHandLevel}
              </span>
            </>
          ) : (
            <span className="text-xs text-slate-400">选择手牌以预览牌型与倍率</span>
          )}
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {/* Chips */}
          <motion.div
            key={`chips_${displayChips}`}
            initial={isScoring ? { scale: 1.14 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.16 }}
            className="rounded-lg bg-[#0077B6]/35 border border-[#00B4FF]/60 px-2.5 py-2 text-right"
          >
            <div className="text-[10px] text-sky-300 font-medium text-left">筹码</div>
            <div className="text-xl font-extrabold font-mono-num text-[#38BDF8] truncate">
              {formatScore(displayChips)}
            </div>
          </motion.div>

          <span className="text-xl font-black text-rose-400 font-mono-num">×</span>

          {/* Mult */}
          <motion.div
            key={`mult_${displayMult}`}
            initial={isScoring ? { scale: 1.18 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.16 }}
            className="rounded-lg bg-[#9F1239]/40 border border-[#FF3355]/65 px-2.5 py-2 text-left"
          >
            <div className="text-[10px] text-rose-300 font-medium">倍率</div>
            <div className="text-xl font-extrabold font-mono-num text-[#FB7185] truncate">
              {displayMult % 1 === 0 ? displayMult : displayMult.toFixed(1)}
            </div>
          </motion.div>
        </div>

        {displayHandScore !== null && (
          <motion.div
            initial={{ opacity: 0, scale: 0.75, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="mt-2.5 rounded-lg bg-amber-500/20 border border-amber-400/50 py-1.5 px-3 flex items-center justify-between"
          >
            <span className="text-xs font-bold text-amber-200">本手爆分</span>
            <span className="text-lg font-black font-mono-num text-amber-300">
              +{formatScore(displayHandScore)}
            </span>
          </motion.div>
        )}
      </div>

      {/* Hands / Discards / Money / Deck */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[#0B1114] border border-white/10 p-3">
          <div className="text-xs text-slate-400 mb-0.5">出牌次数</div>
          <div className="text-2xl font-extrabold font-mono-num text-sky-400">{handsLeft}</div>
        </div>
        <div className="rounded-xl bg-[#0B1114] border border-white/10 p-3">
          <div className="text-xs text-slate-400 mb-0.5">弃牌次数</div>
          <div className="text-2xl font-extrabold font-mono-num text-rose-400">{discardsLeft}</div>
        </div>
        <div className="rounded-xl bg-[#0B1114] border border-white/10 p-3">
          <div className="text-xs text-slate-400 mb-0.5">持有资金</div>
          <div className="text-2xl font-extrabold font-mono-num text-amber-400">${money}</div>
        </div>
        <div className="rounded-xl bg-[#0B1114] border border-white/10 p-3">
          <div className="text-xs text-slate-400 mb-0.5">抽牌堆</div>
          <div className="text-xl font-extrabold font-mono-num text-slate-200">
            {drawPileCount}
            <span className="text-xs text-slate-500 font-normal"> / {totalDeckCount}</span>
          </div>
        </div>
      </div>

      {/* Utility Controls */}
      <div className="mt-auto flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenHandsModal}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-xs font-bold text-slate-100 whitespace-nowrap cursor-pointer transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
            <span>牌型等级</span>
          </button>
          <button
            type="button"
            onClick={onOpenDeckModal}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-xs font-bold text-slate-100 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-amber-300" />
            <span>查看牌库</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onToggleSpeed}
            className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              animSpeed === 2
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                : 'bg-slate-800/70 border-white/10 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{animSpeed}x 速度</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-white/10 text-xs font-bold text-slate-300 whitespace-nowrap cursor-pointer transition-colors"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            <span>{muted ? '静音' : '音效'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCrt}
            className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              crtEnabled
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                : 'bg-slate-800/70 border-white/10 text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>扫线</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onRestartRun}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/30 text-xs font-bold text-rose-200 whitespace-nowrap cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>重新开局</span>
        </button>
      </div>
    </aside>
  );
};
