import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Package, RefreshCw, ShoppingBag, Sparkles, Ticket } from 'lucide-react';
import { ALL_CONSUMABLES } from '../data/consumables';
import { BOOSTER_PACKS, VOUCHERS } from '../data/economy';
import { JOKER_RARITY_LABELS, JOKER_REGISTRY } from '../data/jokers';
import { EDITIONS } from '../data/modifiers';
import {
  CardInstance,
  PackOptionItem,
  ShopCardOffer,
  ShopPackOffer,
  ShopVoucherOffer,
} from '../types/game';
import { PlayingCard } from './PlayingCard';

interface ShopStageProps {
  money: number;
  rerollCost: number;
  cardOffers: ShopCardOffer[];
  packOffers: ShopPackOffer[];
  voucherOffer: ShopVoucherOffer | null;
  onReroll: () => void;
  onBuyCard: (uid: string) => void;
  onBuyUsePlanet: (uid: string) => void;
  onBuyVoucher: () => void;
  onBuyPack: (uid: string) => void;
  onNextBlind: () => void;
}

export const ShopStage: React.FC<ShopStageProps> = ({
  money,
  rerollCost,
  cardOffers,
  packOffers,
  voucherOffer,
  onReroll,
  onBuyCard,
  onBuyUsePlanet,
  onBuyVoucher,
  onBuyPack,
  onNextBlind,
}) => {
  const voucherDef = voucherOffer ? VOUCHERS.find((v) => v.id === voucherOffer.voucherId) : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.24 }}
      className="w-full max-w-4xl mx-auto my-auto rounded-2xl bg-[#0F171C]/95 border border-white/15 p-5 shadow-2xl flex flex-col gap-5"
    >
      {/* Shop Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <ShoppingBag className="w-6 h-6 text-amber-400" />
          <div>
            <h2 className="font-display text-2xl font-black text-white">霓虹黑市商店</h2>
            <p className="text-xs text-slate-400">购买小丑牌、消耗品、优惠券与补充包强化构筑</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={money < rerollCost}
            onClick={onReroll}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>刷新货架 (${rerollCost})</span>
          </button>

          <button
            type="button"
            onClick={onNextBlind}
            className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-sm flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>下一盲注</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Top Shelf: Single Cards */}
      <div>
        <div className="text-xs font-bold text-slate-400 mb-2.5">单卡货架</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {cardOffers.map((offer) => {
            if (offer.sold) {
              return (
                <div
                  key={offer.uid}
                  className="h-48 rounded-xl border border-dashed border-white/10 bg-black/20 flex items-center justify-center text-xs text-slate-600"
                >
                  已售罄
                </div>
              );
            }

            if (offer.kind === 'joker') {
              const jDef = JOKER_REGISTRY[offer.defId];
              const rar = JOKER_RARITY_LABELS[jDef.rarity];
              const ed = EDITIONS[offer.edition];
              const edClass =
                offer.edition === 'foil'
                  ? 'edition-foil'
                  : offer.edition === 'holographic'
                    ? 'edition-holographic'
                    : offer.edition === 'polychrome'
                      ? 'edition-polychrome'
                      : offer.edition === 'negative'
                        ? 'edition-negative'
                        : '';
              return (
                <motion.div
                  key={offer.uid}
                  whileHover={{ y: -4 }}
                  className={`rounded-xl border-2 bg-[#162127] p-3 flex flex-col justify-between ${rar.borderClass} ${edClass}`}
                >
                  <div className="relative z-10 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className={`font-bold ${rar.colorClass}`}>{rar.label}小丑</span>
                        {offer.edition !== 'base' && <span className="text-cyan-300 font-bold">{ed.name}</span>}
                      </div>
                      <div className="font-bold text-sm text-white mb-1">{jDef.name}</div>
                      <p className="text-xs text-slate-200 leading-snug line-clamp-4">{jDef.description}</p>
                    </div>

                    <button
                      type="button"
                      disabled={money < offer.price}
                      onClick={() => onBuyCard(offer.uid)}
                      className="mt-3 w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs font-mono-num cursor-pointer transition-colors"
                    >
                      {offer.price === 0 ? '免费领取' : `购买 $${offer.price}`}
                    </button>
                  </div>
                </motion.div>
              );
            }

            const cDef = ALL_CONSUMABLES[offer.defId];
            const isPlanet = offer.kind === 'planet';
            return (
              <motion.div
                key={offer.uid}
                whileHover={{ y: -4 }}
                className={`rounded-xl border-2 bg-[#151B28] p-3 flex flex-col justify-between ${
                  isPlanet ? 'border-sky-400/50' : 'border-purple-400/50'
                }`}
              >
                <div>
                  <div className="text-[11px] font-bold mb-1 text-slate-300">
                    {isPlanet ? '星球牌' : '塔罗牌'}
                  </div>
                  <div className="font-bold text-sm text-white mb-1">{cDef.name}</div>
                  <p className="text-xs text-slate-300 leading-snug">{cDef.description}</p>
                </div>

                <div className="mt-3 flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={money < offer.price}
                    onClick={() => onBuyCard(offer.uid)}
                    className="w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs font-mono-num cursor-pointer transition-colors"
                  >
                    买入槽位 ${offer.price}
                  </button>
                  {isPlanet && (
                    <button
                      type="button"
                      disabled={money < offer.price}
                      onClick={() => onBuyUsePlanet(offer.uid)}
                      className="w-full py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                      买下并直接使用
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom Shelf: Voucher & Booster Packs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-white/10">
        {/* Voucher Slot */}
        <div className="rounded-xl bg-[#0B1114] border border-white/10 p-3.5 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-2">
            <Ticket className="w-4 h-4" />
            <span>本底注优惠券</span>
          </div>
          {voucherOffer && !voucherOffer.sold && voucherDef ? (
            <>
              <div>
                <div className="font-bold text-sm text-white mb-1">{voucherDef.name}</div>
                <p className="text-xs text-slate-300 leading-snug mb-3">{voucherDef.description}</p>
              </div>
              <button
                type="button"
                disabled={money < voucherOffer.price}
                onClick={onBuyVoucher}
                className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs font-mono-num cursor-pointer transition-colors"
              >
                购买优惠券 ${voucherOffer.price}
              </button>
            </>
          ) : (
            <div className="my-auto py-6 text-center text-xs text-slate-500">本底注优惠券已售出</div>
          )}
        </div>

        {/* 2 Booster Pack Slots */}
        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {packOffers.map((packOffer) => {
            const packDef = BOOSTER_PACKS.find((p) => p.id === packOffer.packId);
            if (!packDef) return null;

            if (packOffer.sold) {
              return (
                <div
                  key={packOffer.uid}
                  className="rounded-xl border border-dashed border-white/10 bg-black/20 flex items-center justify-center text-xs text-slate-600 p-4"
                >
                  补充包已开启
                </div>
              );
            }

            const accentBorder =
              packDef.category === 'arcana'
                ? 'border-purple-400/55'
                : packDef.category === 'celestial'
                  ? 'border-sky-400/55'
                  : packDef.category === 'buffoon'
                    ? 'border-amber-400/55'
                    : packDef.category === 'spectral'
                      ? 'border-cyan-300/65'
                      : 'border-emerald-400/55';

            return (
              <motion.div
                key={packOffer.uid}
                whileHover={{ y: -3 }}
                className={`rounded-xl border-2 bg-[#141D24] p-3.5 flex flex-col justify-between ${accentBorder}`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span className="flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-cyan-300" />
                      <span>补充包</span>
                    </span>
                    <span>
                      {packDef.totalOptions} 选 {packDef.pickCount}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-white mb-1">{packDef.name}</div>
                  <p className="text-xs text-slate-300 leading-snug mb-3">{packDef.description}</p>
                </div>

                <button
                  type="button"
                  disabled={money < packOffer.price}
                  onClick={() => onBuyPack(packOffer.uid)}
                  className="w-full py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs font-mono-num cursor-pointer transition-colors"
                >
                  开启卡包 ${packOffer.price}
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};

interface PackOpenStageProps {
  packId: string;
  options: PackOptionItem[];
  picksRemaining: number;
  hand: CardInstance[];
  selectedCardUids: string[];
  onToggleSelectHandCard: (uid: string) => void;
  onPickOption: (optUid: string) => void;
  onSkipPack: () => void;
}

export const PackOpenStage: React.FC<PackOpenStageProps> = ({
  packId,
  options,
  picksRemaining,
  hand,
  selectedCardUids,
  onToggleSelectHandCard,
  onPickOption,
  onSkipPack,
}) => {
  const packDef = BOOSTER_PACKS.find((p) => p.id === packId);
  const needsHandPreview = packDef?.category === 'arcana' || packDef?.category === 'spectral';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-4xl mx-auto my-auto rounded-2xl bg-[#0E161D]/95 border border-cyan-400/40 p-5 shadow-[0_0_50px_rgba(34,211,238,0.18)] flex flex-col gap-5"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-cyan-300" />
          <div>
            <h2 className="font-display text-xl font-black text-white">{packDef?.name ?? '开启补充包'}</h2>
            <p className="text-xs text-cyan-300">
              还可以选择 {picksRemaining} 张 · {needsHandPreview ? '使用需选牌的塔罗/幻灵前，先在下方手牌中点选目标牌' : '点击下方卡牌直接获取'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSkipPack}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-slate-200 cursor-pointer"
        >
          跳过剩余选择
        </button>
      </div>

      {/* Pack Options */}
      <div className="flex flex-wrap items-stretch justify-center gap-3.5 py-2">
        {options.map((opt, idx) => {
          if (opt.kind === 'playing_card' && opt.card) {
            return (
              <div key={opt.uid} className="flex flex-col items-center gap-2">
                <PlayingCard card={opt.card} index={idx} onClick={() => onPickOption(opt.uid)} />
                <button
                  type="button"
                  onClick={() => onPickOption(opt.uid)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  加入牌组
                </button>
              </div>
            );
          }

          if (opt.kind === 'joker' && opt.defId) {
            const jDef = JOKER_REGISTRY[opt.defId];
            const rar = JOKER_RARITY_LABELS[jDef.rarity];
            return (
              <motion.div
                key={opt.uid}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                className={`w-44 rounded-xl border-2 bg-[#162127] p-3.5 flex flex-col justify-between ${rar.borderClass}`}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className={`font-bold ${rar.colorClass}`}>{rar.label}</span>
                    {opt.edition && opt.edition !== 'base' && (
                      <span className="text-cyan-300 font-bold">{EDITIONS[opt.edition].name}</span>
                    )}
                  </div>
                  <div className="font-bold text-sm text-white mb-1">{jDef.name}</div>
                  <p className="text-xs text-slate-300 leading-snug">{jDef.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onPickOption(opt.uid)}
                  className="mt-3 w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  选择此小丑
                </button>
              </motion.div>
            );
          }

          if (opt.defId) {
            const cDef = ALL_CONSUMABLES[opt.defId];
            return (
              <motion.div
                key={opt.uid}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                className="w-44 rounded-xl border-2 border-purple-400/55 bg-[#161B2A] p-3.5 flex flex-col justify-between"
              >
                <div>
                  <div className="text-[11px] font-bold text-purple-300 mb-1">
                    {cDef.type === 'planet' ? '星球牌' : cDef.type === 'spectral' ? '幻灵牌' : '塔罗牌'}
                  </div>
                  <div className="font-bold text-sm text-white mb-1">{cDef.name}</div>
                  <p className="text-xs text-slate-300 leading-snug">{cDef.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onPickOption(opt.uid)}
                  className="mt-3 w-full py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  立即使用
                </button>
              </motion.div>
            );
          }

          return null;
        })}
      </div>

      {/* Preview Hand for Arcana / Spectral Targeting */}
      {needsHandPreview && hand.length > 0 && (
        <div className="pt-3 border-t border-white/10">
          <div className="text-xs text-slate-400 text-center mb-3">
            当前抽取手牌（已选中 {selectedCardUids.length} 张）
          </div>
          <div className="flex flex-nowrap items-center justify-center -space-x-2 sm:space-x-1.5 overflow-visible">
            {hand.map((c, idx) => (
              <PlayingCard
                key={c.uid}
                card={c}
                index={idx}
                compact
                selected={selectedCardUids.includes(c.uid)}
                onClick={() => onToggleSelectHandCard(c.uid)}
              />
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};
