import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ENHANCEMENTS, RANK_LABELS, SEALS, SUIT_INFO } from '../data/modifiers';
import { FloatingPopup } from '../hooks/useGameEngine';
import { CardInstance, VfxEffectType } from '../types/game';
import { VfxBurstOverlay } from './VfxBurstOverlay';

interface PlayingCardProps {
  card: CardInstance;
  index: number;
  selected?: boolean;
  isActiveTarget?: boolean;
  isSecondaryTarget?: boolean;
  isNonScoringDimmed?: boolean;
  activeVfxType?: VfxEffectType | null;
  vfxSeqKey?: number;
  isShattering?: boolean;
  popups?: FloatingPopup[];
  dealWaveKey?: number;
  draggable?: boolean;
  compact?: boolean;
  onClick?: () => void;
  onDragStart?: (index: number) => void;
  onDragOverIndex?: (index: number) => void;
  onDropEnd?: () => void;
}

const SHARD_VECTORS = [
  { x: -64, y: -72, r: -65 },
  { x: 68, y: -64, r: 85 },
  { x: -82, y: 12, r: -130 },
  { x: 78, y: 18, r: 115 },
  { x: -42, y: 74, r: -95 },
  { x: 48, y: 78, r: 145 },
  { x: -16, y: -86, r: 40 },
  { x: 18, y: 84, r: -45 },
  { x: -70, y: -32, r: -85 },
  { x: 72, y: -28, r: 75 },
];

function getVfxMotionAnimate(vfx: VfxEffectType | null | undefined, index: number) {
  switch (vfx) {
    case 'chips_pulse':
      return { y: [0, -18, -8], scale: [1, 1.14, 1.06], rotate: [0, index % 2 === 0 ? -3 : 3, 0] };
    case 'bonus_prism':
      return { y: [0, -24, -10], scale: [1, 1.18, 1.08], rotate: [0, -5, 5, 0] };
    case 'mult_flame':
      return { y: [0, -14, 2, -6], scale: [1, 1.22, 1.1], rotate: [0, -9, 8, -4, 0] };
    case 'glass_crystal':
      return { y: [0, -20, -10], scale: [1, 1.2, 1.08], rotate: [0, 5, -5, 0] };
    case 'steel_clang':
      return { y: [0, -30, -20], scale: [1, 1.16, 1.1], rotate: [0, -4, 4, 0] };
    case 'lucky_jackpot':
      return { y: [0, -28, -10], scale: [1, 1.24, 1.12], rotate: [0, -16, 16, -8, 0] };
    case 'stone_slam':
      return { y: [-20, 6, 0], scale: [1.16, 0.96, 1.05], rotate: [0, -2, 2, 0] };
    case 'retrigger_echo':
      return { x: [0, -8, 8, -5, 5, 0], scale: [1, 1.12, 1.05], rotate: [0, -7, 7, 0] };
    case 'xmult_slam':
      return { y: [0, -22, -10], scale: [1, 1.26, 1.12], rotate: [0, -8, 8, -3, 0] };
    case 'debuff_glitch':
      return { x: [0, -9, 9, -7, 7, 0], scale: 0.96 };
    case 'foil_flash':
    case 'holo_rainbow':
    case 'poly_prism':
      return { y: [0, -20, -10], scale: [1, 1.2, 1.08], rotate: [0, 6, -6, 0] };
    case 'gold_shower':
      return { y: [0, -18, -8], scale: [1, 1.14, 1.06] };
    default:
      return { scale: 1.12, rotate: index % 2 === 0 ? -3 : 3 };
  }
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  index,
  selected = false,
  isActiveTarget = false,
  isSecondaryTarget = false,
  isNonScoringDimmed = false,
  activeVfxType = null,
  vfxSeqKey = 0,
  isShattering = false,
  popups = [],
  dealWaveKey = 0,
  draggable = false,
  compact = false,
  onClick,
  onDragStart,
  onDragOverIndex,
  onDropEnd,
}) => {
  const [glossPos, setGlossPos] = useState({ x: 50, y: 50 });
  const [hovered, setHovered] = useState(false);

  const suit = SUIT_INFO[card.suit];
  const rankLabel = RANK_LABELS[card.rank];
  const enh = ENHANCEMENTS[card.enhancement];
  const seal = SEALS[card.seal];
  const isStone = card.enhancement === 'stone';

  const editionClass =
    card.edition === 'foil'
      ? 'edition-foil'
      : card.edition === 'holographic'
        ? 'edition-holographic'
        : card.edition === 'polychrome'
          ? 'edition-polychrome'
          : card.edition === 'negative'
            ? 'edition-negative'
            : '';

  const surfaceBg =
    card.enhancement === 'steel'
      ? 'bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 border-slate-600'
      : card.enhancement === 'gold'
        ? 'bg-gradient-to-br from-amber-50 via-amber-100 to-yellow-200 border-amber-600'
        : card.enhancement === 'glass'
          ? 'bg-gradient-to-br from-white via-sky-50 to-cyan-100 border-cyan-500'
          : card.enhancement === 'stone'
            ? 'bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 border-slate-400 text-white'
            : card.enhancement === 'wild'
              ? 'bg-gradient-to-br from-white via-fuchsia-50 to-cyan-50 border-purple-500'
              : card.enhancement === 'lucky'
                ? 'bg-gradient-to-br from-white via-emerald-50 to-lime-100 border-emerald-600'
                : 'bg-[#FFFFFF] border-slate-300';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setGlossPos({ x: px, y: py });
  };

  const sizeClass = compact ? 'w-20 h-28' : 'w-[100px] h-[146px] sm:w-[114px] sm:h-[164px]';

  // Keep resting & hover scale at exact 1 to prevent browser subpixel text blur!
  const hoverRotate = hovered && !selected ? (glossPos.x < 50 ? -1.5 : 1.5) : 0;

  const activeAnim = isActiveTarget
    ? getVfxMotionAnimate(activeVfxType, index)
    : isSecondaryTarget
      ? { scale: 1.08, y: -10 }
      : {
          opacity: isShattering ? 0 : isNonScoringDimmed ? 0.52 : 1,
          y: selected ? -22 : isNonScoringDimmed ? 12 : hovered ? -12 : 0,
          scale: isShattering ? 0.55 : isNonScoringDimmed ? 0.92 : 1,
          rotate: hoverRotate,
          x: 0,
        };

  const badgeText =
    card.enhancement !== 'none'
      ? enh.shortTag
      : card.edition !== 'base'
        ? card.edition === 'foil'
          ? '闪箔'
          : card.edition === 'holographic'
            ? '全息'
            : '多彩'
        : '';

  return (
    <motion.div
      layout
      key={`${card.uid}_${dealWaveKey}`}
      initial={{ opacity: 0, y: -40, rotate: -5 }}
      animate={activeAnim}
      transition={{
        layout: { type: 'spring', stiffness: 460, damping: 32 },
        opacity: { duration: 0.2 },
        default: { duration: isActiveTarget ? 0.28 : 0.18, ease: [0.16, 1, 0.3, 1] },
        delay: dealWaveKey > 0 && !isActiveTarget ? Math.min(index * 0.03, 0.24) : 0,
      }}
      style={{
        zIndex: isActiveTarget ? 48 : isSecondaryTarget ? 40 : selected ? 30 : hovered ? 25 : index + 1,
      }}
      className={`relative select-none card-crisp ${sizeClass} shrink-0`}
    >
      {/* Distinct VFX Burst Overlay */}
      {isActiveTarget && activeVfxType && (
        <VfxBurstOverlay vfx={activeVfxType} seqKey={vfxSeqKey} />
      )}

      {/* Floating Score Popups */}
      <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1">
        {popups.map((p) => {
          const badgeColor =
            p.tone === 'chips'
              ? 'bg-sky-500 text-white border-sky-200 shadow-sky-500/60'
              : p.tone === 'mult'
                ? 'bg-rose-500 text-white border-rose-200 shadow-rose-500/60'
                : p.tone === 'xmult'
                  ? 'bg-gradient-to-r from-rose-600 to-fuchsia-600 text-white border-amber-300 shadow-rose-600/80 scale-115'
                  : p.tone === 'money'
                    ? 'bg-amber-400 text-slate-950 border-amber-100 shadow-amber-400/60'
                    : p.tone === 'danger'
                      ? 'bg-red-700 text-white border-red-200'
                      : 'bg-cyan-600 text-white border-cyan-200';
          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 12, scale: 0.6 }}
              animate={{ opacity: 1, y: -6, scale: 1.05 }}
              exit={{ opacity: 0, y: -22 }}
              transition={{ type: 'spring', stiffness: 500, damping: 24 }}
              className={`px-2.5 py-0.5 rounded-md border text-xs font-black font-mono-num whitespace-nowrap shadow-xl ${badgeColor}`}
            >
              {p.label}
            </motion.div>
          );
        })}
      </div>

      {/* Glass Shatter Shards */}
      {isShattering && (
        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center">
          {SHARD_VECTORS.map((v, idx) => (
            <motion.div
              key={idx}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1.15 }}
              animate={{ x: v.x, y: v.y, rotate: v.r, opacity: 0, scale: 0.25 }}
              transition={{ duration: 0.48, ease: 'easeOut' }}
              className="absolute w-4 h-6 bg-cyan-100/95 border border-white shadow-[0_0_12px_rgba(165,243,252,0.9)]"
              style={{ clipPath: 'polygon(50% 0%, 100% 60%, 15% 100%)' }}
            />
          ))}
        </div>
      )}

      {/* Interactive Card Face (No CSS 3D rotateX/Y on text so glyphs stay 100% crisp) */}
      <div
        role="button"
        tabIndex={0}
        draggable={draggable}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHovered(false)}
        onDragStart={() => onDragStart?.(index)}
        onDragOver={(e) => {
          if (draggable) {
            e.preventDefault();
            onDragOverIndex?.(index);
          }
        }}
        onDragEnd={() => onDropEnd?.()}
        className={`relative w-full h-full rounded-xl border-2 p-2.5 flex flex-col justify-between cursor-pointer shadow-[0_8px_20px_rgba(0,0,0,0.45)] ${surfaceBg} ${editionClass} ${
          selected
            ? 'ring-3 ring-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.6)]'
            : isActiveTarget
              ? 'ring-3 ring-cyan-300 shadow-[0_0_32px_rgba(34,211,238,0.85)]'
              : isSecondaryTarget
                ? 'ring-2 ring-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.6)]'
                : 'hover:shadow-[0_12px_26px_rgba(0,0,0,0.55)]'
        }`}
      >
        {/* Subtle cursor-tracking gloss sheen below text */}
        {hovered && (
          <div
            className="pointer-events-none absolute inset-0 rounded-xl z-[2]"
            style={{
              background: `radial-gradient(circle 90px at ${glossPos.x}% ${glossPos.y}%, rgba(255,255,255,0.45), transparent 70%)`,
            }}
          />
        )}

        {/* Card Content Layer (strictly z-10 above shaders) */}
        <div className="relative z-10 w-full h-full flex flex-col justify-between">
          {/* Top Row: Rank/Suit + Seal */}
          <div className="flex items-start justify-between">
            {isStone ? (
              <div className="text-xs font-black tracking-wide text-slate-100 bg-slate-900/70 px-1.5 py-0.5 rounded">
                石头牌
              </div>
            ) : (
              <div className={`flex flex-col items-center leading-none ${suit.colorClass}`}>
                <span className="text-xl sm:text-[22px] font-black font-mono-num tracking-tight">
                  {rankLabel}
                </span>
                <span className="text-base sm:text-lg font-bold -mt-0.5">{suit.symbol}</span>
              </div>
            )}

            {card.seal !== 'none' && (
              <div
                title={seal.name}
                className={`w-5 h-5 rounded-full border-2 shadow flex items-center justify-center text-[10px] font-black text-white ${seal.colorClass}`}
              >
                封
              </div>
            )}
          </div>

          {/* Center Art / Suit */}
          <div className="flex flex-col items-center justify-center my-auto">
            {isStone ? (
              <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-400/50 flex items-center justify-center text-sm font-black font-mono-num text-sky-300">
                +50 筹码
              </div>
            ) : (
              <span className={`text-4xl sm:text-5xl leading-none ${suit.colorClass}`}>
                {suit.symbol}
              </span>
            )}

            {card.bonusChips > 0 && (
              <span className="mt-1 text-[11px] font-black font-mono-num text-white bg-sky-600 px-1.5 py-0.5 rounded shadow-sm">
                +{card.bonusChips} 筹
              </span>
            )}
          </div>

          {/* Bottom Row: High-Contrast Enhancement/Edition Badge + Mirrored Rank */}
          <div className="flex items-end justify-between gap-1">
            {badgeText ? (
              <span className="px-1.5 py-0.5 rounded bg-slate-900/90 text-white text-[10px] font-extrabold leading-none whitespace-nowrap shadow-sm">
                {badgeText}
              </span>
            ) : (
              <span />
            )}

            {!isStone && (
              <div className={`flex flex-col items-center leading-none rotate-180 ${suit.colorClass}`}>
                <span className="text-sm sm:text-base font-black font-mono-num">{rankLabel}</span>
              </div>
            )}
          </div>
        </div>

        {/* Boss Debuff Scrim */}
        {card.debuffed && (
          <div className="absolute inset-0 z-20 rounded-xl bg-rose-950/80 flex flex-col items-center justify-center border-2 border-rose-500">
            <span className="text-rose-400 text-3xl font-black leading-none">✕</span>
            <span className="text-xs font-black text-rose-100 mt-1 bg-rose-900/90 px-2 py-0.5 rounded">
              被削弱
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
};
