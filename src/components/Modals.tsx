import React from 'react';
import { motion } from 'motion/react';
import { Award, CheckCircle2, RotateCcw, Skull, Sparkles, X } from 'lucide-react';
import { formatScore } from '../data/economy';
import { ENHANCEMENTS, RANK_LABELS, SUIT_INFO } from '../data/modifiers';
import { getHandLevelStats, POKER_HAND_LIST } from '../data/pokerHands';
import {
  CardInstance,
  PokerHandId,
  PokerHandProgress,
  RoundSettlementBreakdown,
  RunStats,
} from '../types/game';

export const PokerHandsModal: React.FC<{
  handStats: Record<PokerHandId, PokerHandProgress>;
  onClose: () => void;
}> = ({ handStats, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-3xl max-h-[85vh] rounded-2xl bg-[#11181C] border border-white/15 flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h3 className="font-display text-lg font-extrabold text-white">扑克牌型与星球升级表</h3>
            <p className="text-xs text-slate-400">隐藏牌型在首次打出或升级后解锁显示</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-xs text-slate-400 border-b border-white/10">
                <th className="py-2 px-3">牌型名称</th>
                <th className="py-2 px-3">等级</th>
                <th className="py-2 px-3">基础筹码 × 倍率</th>
                <th className="py-2 px-3">对应星球</th>
                <th className="py-2 px-3 text-right">打出次数</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {POKER_HAND_LIST.map((hand) => {
                const prog = handStats[hand.id];
                const hiddenLocked = hand.isSecret && prog.playedCount === 0 && prog.level === 1;
                const stats = getHandLevelStats(hand.id, prog.level);

                return (
                  <tr key={hand.id} className={hiddenLocked ? 'opacity-45' : 'hover:bg-white/[0.03]'}>
                    <td className="py-2.5 px-3 font-bold text-white">
                      {hiddenLocked ? '？？？ (隐藏牌型)' : hand.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-cyan-300 font-bold">
                      Lv.{prog.level}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num">
                      <span className="text-sky-400 font-bold">{stats.chips}</span>
                      <span className="text-slate-500 mx-1.5">×</span>
                      <span className="text-rose-400 font-bold">{stats.mult}</span>
                      <span className="text-[11px] text-slate-500 ml-2">
                        (每级 +{hand.levelChips}/+{hand.levelMult})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-300">{hand.planetName}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-300">
                      {prog.playedCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
};

export const DeckViewerModal: React.FC<{
  fullDeck: CardInstance[];
  drawPileUids: Set<string>;
  onClose: () => void;
}> = ({ fullDeck, drawPileUids, onClose }) => {
  const suitsOrder: CardInstance['suit'][] = ['spades', 'hearts', 'clubs', 'diamonds'];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-4xl max-h-[85vh] rounded-2xl bg-[#11181C] border border-white/15 flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h3 className="font-display text-lg font-extrabold text-white">
              完整牌组清单（共 {fullDeck.length} 张）
            </h3>
            <p className="text-xs text-slate-400">按花色与点数排列 · 暗淡表示已进入手牌/弃牌堆</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex flex-col gap-4">
          {suitsOrder.map((suitKey) => {
            const suitInfo = SUIT_INFO[suitKey];
            const cards = fullDeck
              .filter((c) => c.suit === suitKey)
              .sort((a, b) => b.rank - a.rank);

            return (
              <div key={suitKey} className="rounded-xl bg-black/25 border border-white/10 p-3">
                <div className="text-xs font-bold text-slate-300 mb-2">
                  {suitInfo.symbol} {suitInfo.name}（{cards.length} 张）
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cards.map((c) => {
                    const inDraw = drawPileUids.size === 0 || drawPileUids.has(c.uid);
                    const enh = ENHANCEMENTS[c.enhancement];
                    return (
                      <div
                        key={c.uid}
                        className={`px-2 py-1.5 rounded-lg border text-xs font-mono-num flex items-center gap-1 ${
                          inDraw
                            ? 'bg-slate-100 text-slate-900 border-slate-300'
                            : 'bg-slate-800/60 text-slate-400 border-white/10 opacity-60'
                        }`}
                      >
                        <span className="font-bold">
                          {c.enhancement === 'stone' ? '石' : `${suitInfo.symbol}${RANK_LABELS[c.rank]}`}
                        </span>
                        {c.enhancement !== 'none' && (
                          <span className="text-[10px] text-indigo-600 font-bold">·{enh.name}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};

export const RoundClearModal: React.FC<{
  settlement: RoundSettlementBreakdown;
  onCollect: () => void;
}> = ({ settlement, onCollect }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="w-full max-w-md mx-auto my-auto rounded-2xl bg-[#11181C]/95 border-2 border-amber-400/60 p-6 shadow-[0_0_45px_rgba(251,191,36,0.2)]"
    >
      <div className="flex items-center gap-2.5 mb-4">
        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
        <div>
          <div className="text-xs text-emerald-300 font-bold">盲注击破</div>
          <h2 className="font-display text-2xl font-black text-white">{settlement.blindName} 通关</h2>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 text-sm border-y border-white/10 py-4 mb-5">
        <div className="flex justify-between">
          <span className="text-slate-300">盲注基础赏金</span>
          <span className="font-mono-num font-bold text-amber-300">+${settlement.blindReward}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-300">剩余出牌次数 ({settlement.handsRemaining} 次 × $1)</span>
          <span className="font-mono-num font-bold text-amber-300">+${settlement.handsBonus}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-300">资金利息（每 $5 给 $1）</span>
          <span className="font-mono-num font-bold text-amber-300">+${settlement.interest}</span>
        </div>
        {settlement.jokerMoney > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-300">小丑牌回合收益</span>
            <span className="font-mono-num font-bold text-amber-300">+${settlement.jokerMoney}</span>
          </div>
        )}
        {settlement.goldCardsMoney > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-300">黄金手牌留存奖励</span>
            <span className="font-mono-num font-bold text-amber-300">+${settlement.goldCardsMoney}</span>
          </div>
        )}
        {settlement.blueSealPlanets.length > 0 && (
          <div className="flex justify-between">
            <span className="text-cyan-300">蓝色蜡封生成星球</span>
            <span className="font-bold text-cyan-200">{settlement.blueSealPlanets.join('、')}</span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onCollect}
        className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base font-mono-num cursor-pointer transition-colors"
      >
        领取 ${settlement.totalEarned} 并前往商店
      </button>
    </motion.div>
  );
};

export const EndRunModal: React.FC<{
  isVictory: boolean;
  ante: number;
  blindName: string;
  currentScore: number;
  targetScore: number;
  runStats: RunStats;
  onContinueEndless?: () => void;
  onRestart: () => void;
}> = ({
  isVictory,
  ante,
  blindName,
  currentScore,
  targetScore,
  runStats,
  onContinueEndless,
  onRestart,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`w-full max-w-md rounded-2xl bg-[#11181C] border-2 p-6 shadow-2xl ${
          isVictory ? 'border-amber-400' : 'border-rose-500/75'
        }`}
      >
        <div className="flex flex-col items-center text-center mb-5">
          {isVictory ? (
            <Award className="w-12 h-12 text-amber-400 mb-2" />
          ) : (
            <Skull className="w-12 h-12 text-rose-400 mb-2" />
          )}
          <h2 className="font-display text-3xl font-black text-white">
            {isVictory ? '恭喜通关第 8 底注！' : '本局挑战失败'}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {isVictory
              ? '你已击败全部 8 个底注，可选择继续挑战无尽模式冲刺更高倍率！'
              : `止步于第 ${ante} 底注 · ${blindName}（${formatScore(currentScore)} / ${formatScore(targetScore)}）`}
          </p>
        </div>

        <div className="rounded-xl bg-black/35 border border-white/10 p-4 flex flex-col gap-2 text-sm mb-5">
          <div className="flex justify-between">
            <span className="text-slate-400">历史单手最高分</span>
            <span className="font-mono-num font-bold text-amber-300">
              {formatScore(runStats.bestHandScore)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">累计到达最高底注</span>
            <span className="font-mono-num font-bold text-cyan-300">底注 {runStats.highestAnte}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">累计出牌手数</span>
            <span className="font-mono-num font-bold text-slate-200">{runStats.handsPlayed}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {isVictory && onContinueEndless && (
            <button
              type="button"
              onClick={onContinueEndless}
              className="w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>继续无尽模式</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>开启新对局</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
