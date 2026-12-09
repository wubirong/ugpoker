import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Coins, Layers, Repeat, ShieldAlert, Sparkles, Zap } from 'lucide-react';
import { JOKER_CATEGORY_LABELS, JOKER_RARITY_LABELS, JOKER_REGISTRY } from '../data/jokers';
import { EDITIONS } from '../data/modifiers';
import { FloatingPopup } from '../hooks/useGameEngine';
import { JokerCategory, JokerInstance, VfxEffectType } from '../types/game';
import { VfxBurstOverlay } from './VfxBurstOverlay';

interface JokerCardProps {
  joker: JokerInstance;
  index: number;
  total: number;
  isActiveTarget?: boolean;
  isSecondaryTarget?: boolean;
  activeVfxType?: VfxEffectType | null;
  vfxSeqKey?: number;
  popups?: FloatingPopup[];
  canReorder?: boolean;
  canSell?: boolean;
  onMove?: (from: number, to: number) => void;
  onSell?: (uid: string) => void;
}

function getCategoryIcon(category: JokerCategory) {
  switch (category) {
    case 'chips':
      return <Layers className="w-6 h-6 text-sky-300" />;
    case 'mult':
      return <Zap className="w-6 h-6 text-rose-300" />;
    case 'xmult':
      return <Sparkles className="w-6 h-6 text-amber-300" />;
    case 'retrigger':
      return <Repeat className="w-6 h-6 text-cyan-300" />;
    case 'economy':
      return <Coins className="w-6 h-6 text-yellow-300" />;
    case 'rule':
      return <ShieldAlert className="w-6 h-6 text-emerald-300" />;
  }
}

function getJokerShortEffect(joker: JokerInstance): string {
  switch (joker.defId) {
    case 'sly_joker':
      return '含对子 +50筹';
    case 'banner':
      return '剩弃牌 +30筹';
    case 'hiker':
      return '计分牌 +5筹';
    case 'bull':
      return '每$1 +2筹';
    case 'joker':
      return '+4 倍率';
    case 'greedy_joker':
      return '♦ +3 倍率';
    case 'lusty_joker':
      return '♥ +3 倍率';
    case 'half_joker':
      return '≤3张 +20倍';
    case 'mystic_summit':
      return '0弃牌 +15倍';
    case 'green_joker':
      return `当前 +${joker.state.multBonus ?? 0}倍`;
    case 'steel_joker':
      return '钢铁×0.2倍';
    case 'blackboard':
      return '全黑牌 ×3倍';
    case 'constellation':
      return `当前 ×${Number((1 + (joker.state.xMultBonus ?? 0)).toFixed(2))}`;
    case 'baron':
      return '手牌K ×1.5';
    case 'the_duo':
      return '含对子 ×2倍';
    case 'triboulet':
      return 'K/Q ×2倍率';
    case 'hanging_chad':
      return '首张重触发×2';
    case 'sock_and_buskin':
      return '人头牌重触发';
    case 'mime':
      return '手牌重触发';
    case 'golden_joker':
      return '回合 +$4';
    case 'rocket':
      return `回合 +$${1 + (joker.state.moneyBonus ?? 0)}`;
    case 'mr_bones':
      return '25%免死';
    case 'four_fingers':
      return '4张同花/顺';
    case 'shortcut':
      return '顺子可隔1点';
    case 'splash':
      return '全牌参与计分';
    default:
      return JOKER_CATEGORY_LABELS[JOKER_REGISTRY[joker.defId]?.category ?? 'mult'];
  }
}

function getJokerVfxAnimate(vfx: VfxEffectType | null | undefined, index: number) {
  switch (vfx) {
    case 'chips_pulse':
    case 'foil_flash':
      return { y: [0, -12, 4], scale: [1, 1.16, 1.06], rotate: [0, -4, 4, 0] };
    case 'mult_flame':
    case 'holo_rainbow':
      return { y: [0, 10, 4], scale: [1, 1.2, 1.08], rotate: [0, -9, 9, -4, 0] };
    case 'xmult_slam':
    case 'poly_prism':
      return { y: [0, 14, 6], scale: [1, 1.26, 1.12], rotate: [0, -10, 10, -4, 0] };
    case 'retrigger_echo':
      return { rotate: [0, -12, 12, -6, 0], scale: [1, 1.16, 1.06] };
    case 'growth_level':
      return { y: [0, -16, 0], scale: [1, 1.18, 1.06] };
    default:
      return { scale: 1.12, y: 6, rotate: index % 2 === 0 ? -3 : 3 };
  }
}

export const JokerCard: React.FC<JokerCardProps> = ({
  joker,
  index,
  total,
  isActiveTarget = false,
  isSecondaryTarget = false,
  activeVfxType = null,
  vfxSeqKey = 0,
  popups = [],
  canReorder = true,
  canSell = true,
  onMove,
  onSell,
}) => {
  const [hovered, setHovered] = useState(false);
  const def = JOKER_REGISTRY[joker.defId];
  if (!def) return null;

  const rarityInfo = JOKER_RARITY_LABELS[def.rarity];
  const desc = def.getDynamicDesc ? def.getDynamicDesc(joker) : def.description;
  const edDef = EDITIONS[joker.edition];
  const shortEffect = getJokerShortEffect(joker);

  const editionClass =
    joker.edition === 'foil'
      ? 'edition-foil'
      : joker.edition === 'holographic'
        ? 'edition-holographic'
        : joker.edition === 'polychrome'
          ? 'edition-polychrome'
          : joker.edition === 'negative'
            ? 'edition-negative'
            : '';

  const animState = isActiveTarget
    ? getJokerVfxAnimate(activeVfxType, index)
    : isSecondaryTarget
      ? { scale: 1.1, y: 6, rotate: [0, -8, 8, 0] }
      : {
          opacity: 1,
          scale: 1,
          y: hovered ? -6 : 0,
          rotate: 0,
        };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -14 }}
      animate={animState}
      transition={{
        layout: { type: 'spring', stiffness: 450, damping: 30 },
        default: { duration: isActiveTarget || isSecondaryTarget ? 0.28 : 0.18, ease: [0.16, 1, 0.3, 1] },
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative card-crisp w-[104px] sm:w-[118px] h-[146px] sm:h-[162px] shrink-0"
      style={{ zIndex: isActiveTarget ? 48 : isSecondaryTarget ? 42 : hovered ? 35 : 10 + index }}
    >
      {/* VFX Burst Overlay */}
      {isActiveTarget && activeVfxType && (
        <VfxBurstOverlay vfx={activeVfxType} seqKey={vfxSeqKey} />
      )}
      {isSecondaryTarget && !isActiveTarget && (
        <VfxBurstOverlay vfx="retrigger_echo" seqKey={vfxSeqKey} />
      )}

      {/* Floating Popups below joker */}
      <div className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1">
        {popups.map((p) => {
          const badgeColor =
            p.tone === 'chips'
              ? 'bg-sky-500 text-white border-sky-200 shadow-sky-500/60'
              : p.tone === 'mult'
                ? 'bg-rose-500 text-white border-rose-200 shadow-rose-500/60'
                : p.tone === 'xmult'
                  ? 'bg-gradient-to-r from-rose-600 to-fuchsia-600 text-white border-amber-300 shadow-rose-600/80 scale-115'
                  : 'bg-amber-400 text-slate-950 border-amber-100';
          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: -8, scale: 0.6 }}
              animate={{ opacity: 1, y: 6, scale: 1.05 }}
              transition={{ type: 'spring', stiffness: 500, damping: 24 }}
              className={`px-2.5 py-0.5 rounded-md border text-xs font-black font-mono-num whitespace-nowrap shadow-xl ${badgeColor}`}
            >
              {p.label}
            </motion.div>
          );
        })}
      </div>

      {/* Joker Card Body */}
      <div
        className={`relative w-full h-full rounded-xl border-2 bg-[#162229] p-2.5 flex flex-col justify-between shadow-[0_8px_20px_rgba(0,0,0,0.45)] ${rarityInfo.borderClass} ${editionClass} ${
          isActiveTarget
            ? 'ring-3 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.8)]'
            : isSecondaryTarget
              ? 'ring-2 ring-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.7)]'
              : ''
        }`}
      >
        <div className="relative z-10 w-full h-full flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1 text-[11px]">
            <span className={`font-extrabold truncate ${rarityInfo.colorClass}`}>{rarityInfo.label}</span>
            {joker.edition !== 'base' && (
              <span className="text-[10px] font-black text-cyan-200 bg-cyan-950/90 px-1 rounded shrink-0">
                {edDef.name}
              </span>
            )}
          </div>

          <div className="my-auto flex flex-col items-center justify-center gap-1.5">
            <div className="w-11 h-11 rounded-lg bg-slate-900 border border-white/15 flex items-center justify-center shadow-inner">
              {getCategoryIcon(def.category)}
            </div>
            <div className="text-[13px] font-black text-white text-center leading-tight line-clamp-1">
              {def.name}
            </div>
          </div>

          <div className="text-[11px] font-bold text-amber-200 bg-black/55 border border-white/10 rounded px-1.5 py-0.5 text-center truncate">
            {shortEffect}
          </div>
        </div>
      </div>

      {/* Hover Detail + Reorder / Sell Controls */}
      {hovered && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-60 rounded-xl bg-[#0F171B] border border-white/20 p-3.5 shadow-2xl z-50">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-black text-sm text-white truncate">{def.name}</span>
            <span className={`text-xs font-bold ${rarityInfo.colorClass}`}>{rarityInfo.label}</span>
          </div>
          <div className="text-[11px] text-slate-400 mb-2">
            {JOKER_CATEGORY_LABELS[def.category]}
            {joker.edition !== 'base' ? ` · ${edDef.name} (${edDef.description})` : ''}
          </div>
          <p className="text-xs text-slate-100 leading-relaxed mb-3">{desc}</p>

          <div className="flex items-center justify-between gap-1.5 pt-2.5 border-t border-white/10">
            {canReorder ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMove?.(index, index - 1)}
                  className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-100 cursor-pointer"
                  title="向左移动"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === total - 1}
                  onClick={() => onMove?.(index, index + 1)}
                  className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-100 cursor-pointer"
                  title="向右移动"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span />
            )}

            {canSell && (
              <button
                type="button"
                onClick={() => onSell?.(joker.uid)}
                className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black font-mono-num whitespace-nowrap cursor-pointer"
              >
                卖出 ${joker.sellPrice}
              </button>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};
