import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownUp, Flame, Play, Sparkles, Trash2 } from 'lucide-react';
import { BlindSelectStage } from './components/BlindSelectStage';
import { JokerCard } from './components/JokerCard';
import { LeftHudSidebar } from './components/LeftHudSidebar';
import { DeckViewerModal, EndRunModal, PokerHandsModal, RoundClearModal } from './components/Modals';
import { PlayingCard } from './components/PlayingCard';
import { PackOpenStage, ShopStage } from './components/ShopAndPackStage';
import { ALL_CONSUMABLES } from './data/consumables';
import { formatScore } from './data/economy';
import { useGameEngine } from './hooks/useGameEngine';

export default function App() {
  const engine = useGameEngine();
  const [showHandsModal, setShowHandsModal] = useState(false);
  const [showDeckModal, setShowDeckModal] = useState(false);
  const dragHandIdxRef = useRef<number | null>(null);

  const shakeClass =
    engine.screenShake === 'lg'
      ? 'animate-shake-lg'
      : engine.screenShake === 'sm'
        ? 'animate-shake-sm'
        : '';

  if (engine.phase === 'TITLE') {
    return (
      <div className="min-h-screen arcade-felt flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {engine.crtEnabled && <div className="crt-overlay" />}

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 w-full max-w-2xl rounded-3xl bg-[#0F171B]/95 border border-white/15 p-8 sm:p-10 shadow-2xl text-center"
        >
          <div className="text-xs font-medium text-cyan-300 tracking-wide mb-2">
            霓虹街机扑克构筑 Roguelike
          </div>
          <h1 className="font-display text-5xl sm:text-6xl font-black text-white tracking-tight mb-4">
            霓虹<span className="text-rose-400">小丑牌</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg mx-auto mb-8">
            收集 25 张高协同小丑牌，利用星球牌升级牌型、塔罗与幻灵牌附魔改造牌库，掌握「筹码 × 倍率」先加后乘的指数级爆分节奏，击破第 8 底注并挑战无尽模式。
          </p>

          <div className="grid grid-cols-3 gap-3 text-left mb-8">
            <div className="rounded-xl bg-black/35 border border-white/10 p-3.5">
              <div className="text-xs font-bold text-sky-400 mb-1">五步计分管线</div>
              <div className="text-xs text-slate-400 leading-snug">
                牌型基数、计分牌、留存手牌与小丑槽位严格从左向右联动重触发。
              </div>
            </div>
            <div className="rounded-xl bg-black/35 border border-white/10 p-3.5">
              <div className="text-xs font-bold text-rose-400 mb-1">词条与版本材质</div>
              <div className="text-xs text-slate-400 leading-snug">
                涵盖玻璃碎裂、钢铁倍乘、幸运触发及闪箔/全息/多彩/负片效果。
              </div>
            </div>
            <div className="rounded-xl bg-black/35 border border-white/10 p-3.5">
              <div className="text-xs font-bold text-amber-300 mb-1">黑市商店构筑</div>
              <div className="text-xs text-slate-400 leading-snug">
                利息理财、32 张优惠券与 5 类补充包，自由打造专属破局流派。
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={engine.startNewRun}
              className="px-8 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-lg flex items-center gap-2 shadow-[0_0_32px_rgba(251,191,36,0.35)] cursor-pointer transition-colors"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>开始新对局</span>
            </button>
          </div>

          {engine.runStats.bestHandScore > 0 && (
            <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-center gap-6 text-xs text-slate-400">
              <span>
                历史最佳单手：<strong className="font-mono-num text-amber-300">{formatScore(engine.runStats.bestHandScore)}</strong>
              </span>
              <span>·</span>
              <span>
                最高底注：<strong className="font-mono-num text-cyan-300">底注 {engine.runStats.highestAnte}</strong>
              </span>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  const canRerollBoss =
    engine.vouchers.includes('directors_cut') || engine.vouchers.includes('retcon');

  return (
    <div className={`min-h-screen arcade-felt flex flex-col lg:flex-row relative overflow-hidden ${shakeClass}`}>
      {engine.crtEnabled && <div className="crt-overlay" />}

      {/* Left HUD */}
      <LeftHudSidebar
        phase={engine.phase}
        ante={engine.ante}
        endlessMode={engine.endlessMode}
        currentBlind={engine.currentBlind}
        currentBlindScore={engine.currentBlindScore}
        money={engine.money}
        handsLeft={engine.handsLeft}
        discardsLeft={engine.discardsLeft}
        drawPileCount={engine.drawPile.length}
        totalDeckCount={engine.deck.length}
        previewHandName={engine.previewEval?.handName ?? null}
        previewHandLevel={engine.previewEval?.level ?? null}
        displayChips={
          engine.phase === 'SCORING'
            ? engine.displayChips
            : (engine.previewEval?.chips ?? 0)
        }
        displayMult={
          engine.phase === 'SCORING'
            ? engine.displayMult
            : (engine.previewEval?.mult ?? 0)
        }
        displayHandScore={engine.displayHandScore}
        animSpeed={engine.animSpeed}
        muted={engine.muted}
        crtEnabled={engine.crtEnabled}
        onToggleSpeed={() => engine.setAnimSpeed((s) => (s === 1 ? 2 : 1))}
        onToggleMute={engine.toggleMuted}
        onToggleCrt={() => engine.setCrtEnabled((c) => !c)}
        onOpenHandsModal={() => setShowHandsModal(true)}
        onOpenDeckModal={() => setShowDeckModal(true)}
        onRestartRun={engine.startNewRun}
      />

      {/* Main Playfield */}
      <main className="flex-1 flex flex-col justify-between p-4 sm:p-5 gap-4 relative z-10 min-w-0">
        {/* Toast Banner */}
        <AnimatePresence>
          {engine.toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="fixed top-4 right-4 z-50 max-w-sm rounded-xl bg-[#0F171C] border border-cyan-400/60 px-4 py-2.5 text-xs font-bold text-cyan-100 shadow-2xl"
            >
              {engine.toastMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Bar: Jokers Slots + Consumable Slots */}
        <div className="flex flex-col xl:flex-row items-stretch gap-3">
          {/* Jokers */}
          <div className="flex-1 rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>小丑牌槽位（从左向右结算）</span>
              <span className="font-mono-num font-bold text-slate-200">
                {engine.jokers.length} / {engine.maxJokerSlots}
              </span>
            </div>
            <div
              className={`flex flex-nowrap items-center min-h-[162px] overflow-visible ${
                engine.jokers.length >= 6 ? '-space-x-4 sm:-space-x-3' : 'gap-2.5'
              }`}
            >
              {engine.jokers.length === 0 ? (
                <div className="w-full text-center text-xs text-slate-500">
                  暂无小丑牌 · 通关盲注后可在商店购入
                </div>
              ) : (
                engine.jokers.map((j, idx) => (
                  <JokerCard
                    key={j.uid}
                    joker={j}
                    index={idx}
                    total={engine.jokers.length}
                    isActiveTarget={engine.activeVfx.targetUid === j.uid}
                    isSecondaryTarget={engine.activeVfx.secondaryUid === j.uid}
                    activeVfxType={engine.activeVfx.targetUid === j.uid ? engine.activeVfx.vfx : null}
                    vfxSeqKey={engine.activeVfx.seqKey}
                    popups={engine.floatingPopups.filter((p) => p.targetUid === j.uid)}
                    canReorder={engine.phase !== 'SCORING'}
                    canSell={engine.phase !== 'SCORING'}
                    onMove={engine.reorderJokers}
                    onSell={engine.sellJoker}
                  />
                ))
              )}
            </div>
          </div>

          {/* Consumables */}
          <div className="xl:w-72 rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>消耗牌槽位</span>
              <span className="font-mono-num font-bold text-slate-200">
                {engine.consumables.length} / {engine.maxConsumableSlots}
              </span>
            </div>
            <div className="flex flex-col gap-2 min-h-[144px] justify-center">
              {engine.consumables.length === 0 ? (
                <div className="text-center text-xs text-slate-500">无消耗牌</div>
              ) : (
                engine.consumables.map((cons) => {
                  const def = ALL_CONSUMABLES[cons.defId];
                  return (
                    <div
                      key={cons.uid}
                      className="rounded-xl bg-[#151D2B] border border-purple-400/40 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{def.name}</div>
                        <div className="text-[10px] text-slate-400 truncate" title={def.description}>
                          {def.description}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={engine.phase === 'SCORING'}
                          onClick={() => engine.useConsumable(cons.uid)}
                          className="px-2 py-1 rounded bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-[11px] cursor-pointer"
                        >
                          使用
                        </button>
                        <button
                          type="button"
                          disabled={engine.phase === 'SCORING'}
                          onClick={() => engine.sellConsumable(cons.uid)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-amber-300 font-bold text-[11px] font-mono-num cursor-pointer"
                        >
                          ${cons.sellPrice}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Center Stage */}
        <div className="flex-1 flex flex-col justify-center min-h-[240px]">
          {engine.phase === 'BLIND_SELECT' && (
            <BlindSelectStage
              ante={engine.ante}
              blindIndex={engine.blindIndex}
              blinds={engine.blinds}
              canRerollBoss={canRerollBoss}
              bossRerollUsed={engine.bossRerollUsedThisAnte}
              money={engine.money}
              onSelectPlay={() => engine.enterBlind()}
              onSkipBlind={engine.skipCurrentBlind}
              onRerollBoss={engine.rerollBossBlind}
            />
          )}

          {engine.phase === 'ROUND_CLEAR' && engine.settlement && (
            <RoundClearModal
              settlement={engine.settlement}
              onCollect={engine.collectAndEnterShop}
            />
          )}

          {engine.phase === 'SHOP' && (
            <ShopStage
              money={engine.money}
              rerollCost={engine.currentRerollCost}
              cardOffers={engine.shopCardOffers}
              packOffers={engine.shopPackOffers}
              voucherOffer={engine.shopVoucherOffer}
              onReroll={engine.rerollShop}
              onBuyCard={engine.buyShopCard}
              onBuyUsePlanet={engine.buyAndUsePlanetFromShop}
              onBuyVoucher={engine.buyVoucher}
              onBuyPack={engine.buyBoosterPack}
              onNextBlind={engine.leaveShopForNextBlind}
            />
          )}

          {engine.phase === 'PACK_OPEN' && engine.activePack && (
            <PackOpenStage
              packId={engine.activePack.packId}
              options={engine.activePack.options}
              picksRemaining={engine.activePack.picksRemaining}
              hand={engine.hand}
              selectedCardUids={engine.selectedCardUids}
              onToggleSelectHandCard={engine.toggleSelectCard}
              onPickOption={engine.pickPackOption}
              onSkipPack={engine.skipPack}
            />
          )}

          {(engine.phase === 'PLAYING' || engine.phase === 'SCORING') && (
            <div className="flex flex-col items-center justify-center gap-4 my-auto relative">
              {/* Central Final Chips × Mult Clash Explosion */}
              <AnimatePresence>
                {engine.finalBurstInfo && (
                  <motion.div
                    key={`burst_${engine.finalBurstInfo.seqKey}`}
                    initial={{ opacity: 0, scale: 0.45, y: 12 }}
                    animate={{ opacity: 1, scale: 1.08, y: -12 }}
                    exit={{ opacity: 0, scale: 1.35 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                    className="pointer-events-none absolute -top-14 z-50 px-6 py-2.5 rounded-2xl bg-gradient-to-r from-sky-600/95 via-rose-600/95 to-amber-500/95 border-2 border-amber-200 shadow-[0_0_48px_rgba(251,191,36,0.8)] flex items-center gap-3"
                  >
                    <span className="font-mono-num text-base font-extrabold text-sky-100">
                      {formatScore(engine.finalBurstInfo.chips)}
                    </span>
                    <span className="text-sm font-black text-white">×</span>
                    <span className="font-mono-num text-base font-extrabold text-rose-100">
                      {engine.finalBurstInfo.mult % 1 === 0
                        ? engine.finalBurstInfo.mult
                        : engine.finalBurstInfo.mult.toFixed(1)}
                    </span>
                    <span className="text-sm font-black text-white">=</span>
                    <span className="font-mono-num text-2xl font-black text-amber-200 drop-shadow">
                      +{formatScore(engine.finalBurstInfo.score)}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Central Play/Scoring Table */}
              {engine.playedZoneCards.length > 0 ? (
                <div className="flex flex-col items-center gap-3 py-4">
                  <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>计分演出区 · 从左向右逐张结算（未亮起牌不计入得分）</span>
                  </div>
                  <div className="flex flex-nowrap items-center justify-center -space-x-2 sm:space-x-0 sm:gap-3">
                    {engine.playedZoneCards.map((c, idx) => {
                      const isScoring = engine.playedScoringUids.includes(c.uid);
                      return (
                        <PlayingCard
                          key={c.uid}
                          card={c}
                          index={idx}
                          isNonScoringDimmed={engine.playedScoringUids.length > 0 && !isScoring}
                          isActiveTarget={engine.activeVfx.targetUid === c.uid}
                          isSecondaryTarget={engine.activeVfx.secondaryUid === c.uid}
                          activeVfxType={engine.activeVfx.targetUid === c.uid ? engine.activeVfx.vfx : null}
                          vfxSeqKey={engine.activeVfx.seqKey}
                          isShattering={engine.shatteringCardUids.includes(c.uid)}
                          popups={engine.floatingPopups.filter((p) => p.targetUid === c.uid)}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 px-4 rounded-2xl border border-dashed border-white/10 bg-black/15 max-w-md">
                  <div className="text-sm font-bold text-slate-200 mb-1">
                    点选下方手牌出牌或弃牌
                  </div>
                  <div className="text-xs text-slate-400">
                    最多选择 5 张牌 · 支持按住手牌左右拖拽调整顺序（可触发不同重触发与牌序联动）
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Player Hand + Play/Discard/Sort Controls */}
        {(engine.phase === 'PLAYING' || engine.phase === 'SCORING') && (
          <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 sm:p-4 flex flex-col gap-3.5">
            <div
              className={`flex flex-nowrap items-center justify-center min-h-[168px] pt-2 overflow-visible ${
                engine.hand.length >= 9
                  ? '-space-x-7 sm:-space-x-6'
                  : engine.hand.length >= 7
                    ? '-space-x-5 sm:-space-x-3'
                    : 'gap-2'
              }`}
            >
              {engine.hand.map((card, idx) => (
                <PlayingCard
                  key={card.uid}
                  card={card}
                  index={idx}
                  dealWaveKey={engine.dealWaveKey}
                  selected={engine.selectedCardUids.includes(card.uid)}
                  isActiveTarget={engine.activeVfx.targetUid === card.uid}
                  isSecondaryTarget={engine.activeVfx.secondaryUid === card.uid}
                  activeVfxType={engine.activeVfx.targetUid === card.uid ? engine.activeVfx.vfx : null}
                  vfxSeqKey={engine.activeVfx.seqKey}
                  popups={engine.floatingPopups.filter((p) => p.targetUid === card.uid)}
                  draggable={engine.phase === 'PLAYING'}
                  onClick={() => engine.toggleSelectCard(card.uid)}
                  onDragStart={(i) => {
                    dragHandIdxRef.current = i;
                  }}
                  onDragOverIndex={(targetIdx) => {
                    if (dragHandIdxRef.current !== null && dragHandIdxRef.current !== targetIdx) {
                      engine.reorderHand(dragHandIdxRef.current, targetIdx);
                      dragHandIdxRef.current = targetIdx;
                    }
                  }}
                  onDropEnd={() => {
                    dragHandIdxRef.current = null;
                  }}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={engine.phase !== 'PLAYING'}
                  onClick={() => engine.sortHand('rank')}
                  className={`px-3.5 py-2 rounded-xl disabled:opacity-40 border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    engine.handSortMode === 'rank'
                      ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                      : 'bg-slate-800 hover:bg-slate-700 border-white/10 text-slate-300'
                  }`}
                >
                  <ArrowDownUp className="w-3.5 h-3.5 text-cyan-300" />
                  <span>按点数理牌</span>
                </button>
                <button
                  type="button"
                  disabled={engine.phase !== 'PLAYING'}
                  onClick={() => engine.sortHand('suit')}
                  className={`px-3.5 py-2 rounded-xl disabled:opacity-40 border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    engine.handSortMode === 'suit'
                      ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                      : 'bg-slate-800 hover:bg-slate-700 border-white/10 text-slate-300'
                  }`}
                >
                  <ArrowDownUp className="w-3.5 h-3.5 text-rose-300" />
                  <span>按花色理牌</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={
                    engine.phase !== 'PLAYING' ||
                    engine.selectedCards.length === 0 ||
                    engine.discardsLeft <= 0
                  }
                  onClick={engine.discardSelectedHand}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-extrabold text-sm flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>弃牌 ({engine.selectedCards.length})</span>
                </button>

                <button
                  type="button"
                  disabled={engine.phase !== 'PLAYING' || engine.selectedCards.length === 0}
                  onClick={engine.playSelectedHand}
                  className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black text-sm flex items-center gap-1.5 shadow-[0_0_24px_rgba(56,189,248,0.35)] cursor-pointer transition-colors"
                >
                  <Flame className="w-4 h-4 fill-current" />
                  <span>打出牌型 ({engine.selectedCards.length})</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      {showHandsModal && (
        <PokerHandsModal
          handStats={engine.handStats}
          onClose={() => setShowHandsModal(false)}
        />
      )}

      {showDeckModal && (
        <DeckViewerModal
          fullDeck={engine.deck}
          drawPileUids={new Set(engine.drawPile.map((c) => c.uid))}
          onClose={() => setShowDeckModal(false)}
        />
      )}

      {(engine.phase === 'VICTORY' || engine.phase === 'GAME_OVER') && (
        <EndRunModal
          isVictory={engine.phase === 'VICTORY'}
          ante={engine.ante}
          blindName={engine.currentBlind.name}
          currentScore={engine.currentBlindScore}
          targetScore={engine.currentBlind.targetScore}
          runStats={engine.runStats}
          onContinueEndless={engine.continueEndlessFromVictory}
          onRestart={engine.startNewRun}
        />
      )}
    </div>
  );
}
