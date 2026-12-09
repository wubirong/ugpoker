import React from 'react';
import { motion } from 'motion/react';
import { Play, RefreshCw, SkipForward, Skull } from 'lucide-react';
import { formatScore, SKIP_TAGS } from '../data/economy';
import { BlindDef } from '../types/game';

interface BlindSelectStageProps {
  ante: number;
  blindIndex: number;
  blinds: BlindDef[];
  canRerollBoss: boolean;
  bossRerollUsed: boolean;
  money: number;
  onSelectPlay: () => void;
  onSkipBlind: () => void;
  onRerollBoss: () => void;
}

export const BlindSelectStage: React.FC<BlindSelectStageProps> = ({
  ante,
  blindIndex,
  blinds,
  canRerollBoss,
  bossRerollUsed,
  money,
  onSelectPlay,
  onSkipBlind,
  onRerollBoss,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="w-full max-w-4xl mx-auto my-auto flex flex-col gap-5"
    >
      <div className="text-center">
        <div className="text-xs font-medium text-cyan-300 mb-1">第 {ante} 底注 · 选择挑战目标</div>
        <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
          准备迎接下一个盲注
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {blinds.map((blind, idx) => {
          const isCurrent = idx === blindIndex;
          const isCleared = idx < blindIndex;
          const isBoss = blind.type === 'boss';
          const skipTag = !isBoss ? SKIP_TAGS[(ante * 3 + idx) % SKIP_TAGS.length] : null;

          return (
            <div
              key={blind.type}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                isCurrent
                  ? isBoss
                    ? 'bg-[#1D1218] border-rose-500/70 shadow-[0_0_28px_rgba(244,63,94,0.22)]'
                    : 'bg-[#122026] border-amber-400/75 shadow-[0_0_28px_rgba(251,191,36,0.18)]'
                  : isCleared
                    ? 'bg-[#0B1215]/70 border-white/5 opacity-55'
                    : 'bg-[#0E171B]/90 border-white/10 opacity-80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className={isBoss ? 'text-rose-400 font-bold' : 'text-slate-400 font-medium'}>
                    {isBoss ? '首领盲注' : idx === 0 ? '第一关' : '第二关'}
                  </span>
                  <span className="font-mono-num text-amber-300 font-bold">赏金 ${blind.reward}</span>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  {isBoss && <Skull className="w-5 h-5 text-rose-400 shrink-0" />}
                  <h3 className="font-display text-xl font-extrabold text-white truncate">
                    {blind.name}
                  </h3>
                </div>

                <div className="rounded-xl bg-black/35 border border-white/10 p-3 mb-3">
                  <div className="text-xs text-slate-400 mb-0.5">目标分数</div>
                  <div className="text-2xl font-black font-mono-num text-rose-400">
                    {formatScore(blind.targetScore)}
                  </div>
                </div>

                {blind.bossDescription && (
                  <p className="text-xs text-rose-200 bg-rose-950/45 border border-rose-500/30 rounded-lg p-2.5 mb-3 leading-relaxed">
                    {blind.bossDescription}
                  </p>
                )}

                {skipTag && (
                  <div className="text-xs text-slate-300 bg-slate-900/70 border border-white/10 rounded-lg p-2.5 mb-3">
                    <div className="font-bold text-cyan-300 mb-0.5">跳过奖励：{skipTag.name}</div>
                    <div className="text-slate-400 leading-snug">{skipTag.description}</div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 mt-2">
                {isCleared ? (
                  <div className="py-2.5 text-center text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                    已击败
                  </div>
                ) : isCurrent ? (
                  <>
                    <button
                      type="button"
                      onClick={onSelectPlay}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>挑战盲注</span>
                    </button>
                    {!isBoss && (
                      <button
                        type="button"
                        onClick={onSkipBlind}
                        className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <SkipForward className="w-3.5 h-3.5 text-cyan-300" />
                        <span>跳过盲注</span>
                      </button>
                    )}
                    {isBoss && canRerollBoss && (
                      <button
                        type="button"
                        disabled={bossRerollUsed || money < 10}
                        onClick={onRerollBoss}
                        className="w-full py-2 px-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 disabled:opacity-40 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>重抽 Boss ($10)</span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="py-2.5 text-center text-xs font-medium text-slate-500 bg-slate-900/40 border border-white/5 rounded-xl">
                    待解锁
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
