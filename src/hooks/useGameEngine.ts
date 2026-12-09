import { useCallback, useMemo, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { ALL_CONSUMABLES, PLANET_CARDS, TAROT_CARDS } from '../data/consumables';
import {
  BOOSTER_PACKS,
  generateAnteBlinds,
  INITIAL_RUN_CONFIG,
  SKIP_TAGS,
  VOUCHERS,
} from '../data/economy';
import { JOKER_REGISTRY } from '../data/jokers';
import { getHandLevelStats } from '../data/pokerHands';
import {
  BlindDef,
  CardInstance,
  ConsumableInstance,
  GamePhase,
  JokerInstance,
  PackOptionItem,
  PokerHandId,
  PokerHandProgress,
  RoundSettlementBreakdown,
  RunStats,
  ScoreStepEvent,
  ShopCardOffer,
  ShopPackOffer,
  ShopVoucherOffer,
  VfxEffectType,
} from '../types/game';
import { loadRunStats, saveRunStats } from '../utils/storage';
import { executeConsumable } from '../engine/consumableExecutor';
import { evaluatePokerHand, isCardDebuffedByBoss } from '../engine/handEvaluator';
import { runScoringPipeline } from '../engine/scoringPipeline';
import {
  createConsumableInstance,
  createInitialHandStats,
  createJokerInstance,
  createStandardDeck,
  generateBoosterPackOptions,
  generateShopCardOffers,
  generateShopPackOffers,
  generateShopVoucherOffer,
  getBaseRerollCost,
  pickRandomJokerDefId,
  shuffleArray,
} from '../engine/shopAndDeck';

export interface FloatingPopup {
  id: string;
  targetUid?: string;
  label: string;
  tone: ScoreStepEvent['tone'];
}

export type HandSortMode = 'rank' | 'suit';

const SUIT_SORT_ORDER: Record<CardInstance['suit'], number> = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
};

function sortHandCards(cards: CardInstance[], mode: HandSortMode): CardInstance[] {
  return [...cards].sort((a, b) => {
    const aStone = a.enhancement === 'stone';
    const bStone = b.enhancement === 'stone';
    if (aStone !== bStone) return aStone ? 1 : -1;

    if (mode === 'rank') {
      if (b.rank !== a.rank) return b.rank - a.rank;
      return SUIT_SORT_ORDER[a.suit] - SUIT_SORT_ORDER[b.suit];
    }
    if (SUIT_SORT_ORDER[a.suit] !== SUIT_SORT_ORDER[b.suit]) {
      return SUIT_SORT_ORDER[a.suit] - SUIT_SORT_ORDER[b.suit];
    }
    return b.rank - a.rank;
  });
}

export function useGameEngine() {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [ante, setAnte] = useState(1);
  const [blindIndex, setBlindIndex] = useState(0); // 0=Small, 1=Big, 2=Boss
  const [blinds, setBlinds] = useState<BlindDef[]>(() => generateAnteBlinds(1));
  const [endlessMode, setEndlessMode] = useState(false);

  const [money, setMoney] = useState(INITIAL_RUN_CONFIG.startingMoney);
  const [handsLeft, setHandsLeft] = useState(INITIAL_RUN_CONFIG.baseHands);
  const [discardsLeft, setDiscardsLeft] = useState(INITIAL_RUN_CONFIG.baseDiscards);
  const [handSize, setHandSize] = useState(INITIAL_RUN_CONFIG.baseHandSize);
  const [baseJokerSlots, setBaseJokerSlots] = useState(INITIAL_RUN_CONFIG.baseJokerSlots);
  const [baseConsumableSlots, setBaseConsumableSlots] = useState(INITIAL_RUN_CONFIG.baseConsumableSlots);

  const [vouchers, setVouchers] = useState<string[]>([]);
  const [jokers, setJokers] = useState<JokerInstance[]>([]);
  const [consumables, setConsumables] = useState<ConsumableInstance[]>([]);

  const [deck, setDeck] = useState<CardInstance[]>(() => createStandardDeck());
  const [drawPile, setDrawPile] = useState<CardInstance[]>([]);
  const [hand, setHand] = useState<CardInstance[]>([]);
  const [discardPile, setDiscardPile] = useState<CardInstance[]>([]);
  const [playedZoneCards, setPlayedZoneCards] = useState<CardInstance[]>([]);
  const [playedScoringUids, setPlayedScoringUids] = useState<string[]>([]);
  const [selectedCardUids, setSelectedCardUids] = useState<string[]>([]);
  const [handSortMode, setHandSortMode] = useState<HandSortMode>('rank');

  const [handStats, setHandStats] = useState<Record<PokerHandId, PokerHandProgress>>(() =>
    createInitialHandStats()
  );
  const [lastPlayedHandId, setLastPlayedHandId] = useState<PokerHandId>('high_card');
  const [lastUsedTarotOrPlanetId, setLastUsedTarotOrPlanetId] = useState<string | null>(null);

  const [currentBlindScore, setCurrentBlindScore] = useState(0);
  const [pendingInvestmentBonus, setPendingInvestmentBonus] = useState(0);
  const [queuedShopFreeRarity, setQueuedShopFreeRarity] = useState<'uncommon' | 'rare' | null>(null);
  const [bossRerollUsedThisAnte, setBossRerollUsedThisAnte] = useState(false);

  // Shop state
  const [shopCardOffers, setShopCardOffers] = useState<ShopCardOffer[]>([]);
  const [shopPackOffers, setShopPackOffers] = useState<ShopPackOffer[]>([]);
  const [shopVoucherOffer, setShopVoucherOffer] = useState<ShopVoucherOffer | null>(null);
  const [rerollCount, setRerollCount] = useState(0);

  // Pack opening state
  const [activePack, setActivePack] = useState<{
    packId: string;
    options: PackOptionItem[];
    picksRemaining: number;
  } | null>(null);

  const [settlement, setSettlement] = useState<RoundSettlementBreakdown | null>(null);
  const [runStats, setRunStats] = useState<RunStats>(() => loadRunStats());

  // Animation & FX states
  const [animSpeed, setAnimSpeed] = useState<1 | 2>(1);
  const [muted, setMuted] = useState(false);
  const [crtEnabled, setCrtEnabled] = useState(true);
  const [displayChips, setDisplayChips] = useState(0);
  const [displayMult, setDisplayMult] = useState(0);
  const [displayHandScore, setDisplayHandScore] = useState<number | null>(null);
  const [activeTargetUid, setActiveTargetUid] = useState<string | null>(null);
  const [activeVfx, setActiveVfx] = useState<{
    targetUid: string | null;
    secondaryUid: string | null;
    vfx: VfxEffectType | null;
    seqKey: number;
  }>({ targetUid: null, secondaryUid: null, vfx: null, seqKey: 0 });
  const [finalBurstInfo, setFinalBurstInfo] = useState<{
    score: number;
    chips: number;
    mult: number;
    seqKey: number;
  } | null>(null);
  const [floatingPopups, setFloatingPopups] = useState<FloatingPopup[]>([]);
  const [shatteringCardUids, setShatteringCardUids] = useState<string[]>([]);
  const [screenShake, setScreenShake] = useState<'none' | 'sm' | 'lg'>('none');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [dealWaveKey, setDealWaveKey] = useState(0);

  const toastTimerRef = useRef<number | null>(null);
  const isAnimatingRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const toggleMuted = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sfx.setMuted(next);
      return next;
    });
  }, []);

  const currentBlind = blinds[blindIndex] ?? blinds[0];

  const maxJokerSlots = useMemo(() => {
    const negBonus = jokers.filter((j) => j.edition === 'negative').length;
    const antiBonus = vouchers.includes('antimatter') ? 1 : 0;
    return baseJokerSlots + negBonus + antiBonus;
  }, [baseJokerSlots, jokers, vouchers]);

  const maxConsumableSlots = useMemo(() => {
    return baseConsumableSlots + (vouchers.includes('crystal_ball') ? 1 : 0);
  }, [baseConsumableSlots, vouchers]);

  const maxHandsPerRound = useMemo(() => {
    let h = INITIAL_RUN_CONFIG.baseHands;
    if (vouchers.includes('grabber')) h += 1;
    if (vouchers.includes('nacho_tong')) h += 1;
    if (vouchers.includes('hieroglyph')) h = Math.max(1, h - 1);
    return h;
  }, [vouchers]);

  const maxDiscardsPerRound = useMemo(() => {
    let d = INITIAL_RUN_CONFIG.baseDiscards;
    if (vouchers.includes('wasteful')) d += 1;
    if (vouchers.includes('recyclomancy')) d += 1;
    if (vouchers.includes('petroglyph')) d = Math.max(0, d - 1);
    return d;
  }, [vouchers]);

  const selectedCards = useMemo(
    () => hand.filter((c) => selectedCardUids.includes(c.uid)),
    [hand, selectedCardUids]
  );

  const previewEval = useMemo(() => {
    if (selectedCards.length === 0) return null;
    const evalRes = evaluatePokerHand(selectedCards, jokers);
    const stats = getHandLevelStats(evalRes.handId, handStats[evalRes.handId].level);
    return {
      ...evalRes,
      level: handStats[evalRes.handId].level,
      chips: stats.chips,
      mult: stats.mult,
    };
  }, [selectedCards, jokers, handStats]);

  const startNewRun = useCallback(() => {
    const freshDeck = createStandardDeck();
    setAnte(1);
    setBlindIndex(0);
    setBlinds(generateAnteBlinds(1, Math.floor(Math.random() * 7)));
    setEndlessMode(false);
    setMoney(INITIAL_RUN_CONFIG.startingMoney);
    setHandsLeft(INITIAL_RUN_CONFIG.baseHands);
    setDiscardsLeft(INITIAL_RUN_CONFIG.baseDiscards);
    setHandSize(INITIAL_RUN_CONFIG.baseHandSize);
    setBaseJokerSlots(INITIAL_RUN_CONFIG.baseJokerSlots);
    setBaseConsumableSlots(INITIAL_RUN_CONFIG.baseConsumableSlots);
    setVouchers([]);
    setJokers([]);
    setConsumables([]);
    setDeck(freshDeck);
    setDrawPile([]);
    setHand([]);
    setDiscardPile([]);
    setPlayedZoneCards([]);
    setSelectedCardUids([]);
    setHandStats(createInitialHandStats());
    setLastPlayedHandId('high_card');
    setLastUsedTarotOrPlanetId(null);
    setCurrentBlindScore(0);
    setPendingInvestmentBonus(0);
    setQueuedShopFreeRarity(null);
    setBossRerollUsedThisAnte(false);
    setSettlement(null);
    setActivePack(null);
    setDisplayChips(0);
    setDisplayMult(0);
    setDisplayHandScore(null);
    setPhase('BLIND_SELECT');
    sfx.playRoundClear();
  }, []);

  const enterBlind = useCallback(
    (targetIdx?: number) => {
      const idx = targetIdx ?? blindIndex;
      const blind = blinds[idx];
      if (!blind) return;

      const bossEffect = blind.type === 'boss' ? blind.bossEffectId : 'none';
      const preparedDeck = shuffleArray(
        deck.map((c) => ({
          ...c,
          debuffed: isCardDebuffedByBoss(c, bossEffect),
        }))
      );

      const initialHand = sortHandCards(preparedDeck.slice(0, handSize), handSortMode);
      const remainingDraw = preparedDeck.slice(handSize);

      setDrawPile(remainingDraw);
      setHand(initialHand);
      setDiscardPile([]);
      setPlayedZoneCards([]);
      setSelectedCardUids([]);
      setCurrentBlindScore(0);
      setDisplayChips(0);
      setDisplayMult(0);
      setDisplayHandScore(null);
      setHandsLeft(
        bossEffect === 'minus_one_hand' ? Math.max(1, maxHandsPerRound - 1) : maxHandsPerRound
      );
      setDiscardsLeft(maxDiscardsPerRound);
      setDealWaveKey((k) => k + 1);
      setPhase('PLAYING');

      initialHand.forEach((_, i) => {
        window.setTimeout(() => sfx.playCardDeal(i), i * 45);
      });
    },
    [blindIndex, blinds, deck, handSize, handSortMode, maxHandsPerRound, maxDiscardsPerRound]
  );

  const rerollBossBlind = useCallback(() => {
    if (!vouchers.includes('directors_cut') && !vouchers.includes('retcon')) return;
    if (bossRerollUsedThisAnte && !vouchers.includes('retcon')) {
      showToast('本底注已使用过导演剪辑重抽 Boss');
      return;
    }
    if (money < 10) {
      showToast('资金不足 $10，无法重抽 Boss');
      return;
    }
    setMoney((m) => m - 10);
    setBossRerollUsedThisAnte(true);
    const nextBlinds = generateAnteBlinds(ante, Math.floor(Math.random() * 7) + 1);
    setBlinds((prev) => [prev[0], prev[1], nextBlinds[2]]);
    sfx.playCoin();
    showToast(`Boss 盲注已重抽为「${nextBlinds[2].name}」`);
  }, [ante, bossRerollUsedThisAnte, money, showToast, vouchers]);

  const openShop = useCallback(
    (
      nextVouchers: string[],
      nextJokers: JokerInstance[],
      freeRarityOverride: 'uncommon' | 'rare' | null
    ) => {
      const ownedIds = nextJokers.map((j) => j.defId);
      const cards = generateShopCardOffers(ownedIds, nextVouchers);
      if (freeRarityOverride) {
        const bonusId = pickRandomJokerDefId(ownedIds, freeRarityOverride);
        cards.unshift({
          uid: `free_${Date.now()}`,
          kind: 'joker',
          defId: bonusId,
          edition: 'base',
          price: 0,
          sold: false,
        });
      }
      setShopCardOffers(cards);
      setShopPackOffers(generateShopPackOffers(nextVouchers));
      setShopVoucherOffer((prev) => (blindIndex === 0 || !prev ? generateShopVoucherOffer(nextVouchers) : prev));
      setRerollCount(0);
      setQueuedShopFreeRarity(null);
      setPhase('SHOP');
    },
    [blindIndex]
  );

  const skipCurrentBlind = useCallback(() => {
    if (currentBlind.type === 'boss') return;
    const tag = SKIP_TAGS[(ante * 3 + blindIndex) % SKIP_TAGS.length];

    if (tag.id === 'tag_investment') {
      setPendingInvestmentBonus((b) => b + 15);
      showToast(`跳过盲注 · 获得「${tag.name}」：击败本底注 Boss 后额外 +$15`);
    } else if (tag.id === 'tag_economy') {
      const gain = Math.min(30, Math.max(0, money));
      setMoney((m) => m + gain);
      sfx.playCoin();
      showToast(`跳过盲注 · 获得「${tag.name}」：资金翻倍 +$${gain}`);
    } else if (tag.id === 'tag_uncommon') {
      setQueuedShopFreeRarity('uncommon');
      showToast(`跳过盲注 · 获得「${tag.name}」：下次进店免费获赠 1 张罕见小丑`);
    } else if (tag.id === 'tag_rare') {
      setQueuedShopFreeRarity('rare');
      showToast(`跳过盲注 · 获得「${tag.name}」：下次进店免费获赠 1 张稀有小丑`);
    } else if (tag.id === 'tag_orbital') {
      const vis = ['pair', 'two_pair', 'three_of_a_kind', 'straight', 'flush', 'full_house'] as PokerHandId[];
      const pick = vis[Math.floor(Math.random() * vis.length)];
      setHandStats((prev) => ({
        ...prev,
        [pick]: { ...prev[pick], level: prev[pick].level + 3 },
      }));
      sfx.playLevelUp();
      showToast(`跳过盲注 · 「轨道标签」升级随机牌型 +3 级！`);
    } else if (tag.id === 'tag_charm') {
      const options = generateBoosterPackOptions(
        'arcana_mega',
        jokers.map((j) => j.defId),
        handStats,
        vouchers
      );
      setActivePack({ packId: 'arcana_mega', options, picksRemaining: 2 });
      setBlindIndex((i) => Math.min(2, i + 1));
      setPhase('PACK_OPEN');
      return;
    }

    setBlindIndex((i) => Math.min(2, i + 1));
  }, [ante, blindIndex, currentBlind.type, handStats, jokers, money, showToast, vouchers]);

  const toggleSelectCard = useCallback((uid: string) => {
    if (isAnimatingRef.current) return;
    setSelectedCardUids((prev) => {
      const exists = prev.includes(uid);
      if (exists) {
        sfx.playCardSelect(false);
        return prev.filter((id) => id !== uid);
      }
      if (prev.length >= 5) {
        return prev;
      }
      sfx.playCardSelect(true);
      return [...prev, uid];
    });
  }, []);

  const reorderHand = useCallback((fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setHand((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const reorderJokers = useCallback((fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setJokers((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const sortHand = useCallback((mode: HandSortMode) => {
    setHandSortMode(mode);
    setHand((prev) => sortHandCards(prev, mode));
    sfx.playCardSelect(true);
  }, []);

  const drawUpToHandSize = useCallback(
    (currentHand: CardInstance[], currentDraw: CardInstance[], currentDiscard: CardInstance[]) => {
      const need = Math.max(0, handSize - currentHand.length);
      if (need === 0) return { nextHand: currentHand, nextDraw: currentDraw, nextDiscard: currentDiscard };
      let pool = [...currentDraw];
      let disc = [...currentDiscard];
      if (pool.length < need && disc.length > 0) {
        pool = [...pool, ...shuffleArray(disc)];
        disc = [];
      }
      const drawn = pool.slice(0, need);
      const restDraw = pool.slice(need);
      drawn.forEach((_, i) => {
        window.setTimeout(() => sfx.playCardDeal(i), i * 40);
      });
      setDealWaveKey((k) => k + 1);
      return {
        nextHand: sortHandCards([...currentHand, ...drawn], handSortMode),
        nextDraw: restDraw,
        nextDiscard: disc,
      };
    },
    [handSize, handSortMode]
  );

  const finalizeRoundWin = useCallback(
    (
      finalScore: number,
      remainingHands: number,
      heldCards: CardInstance[],
      currentJokers: JokerInstance[],
      currentConsumables: ConsumableInstance[],
      currentDeck: CardInstance[],
      currentMoney: number
    ) => {
      const isBoss = currentBlind.type === 'boss';
      const blindReward = currentBlind.reward + (isBoss ? pendingInvestmentBonus : 0);
      if (isBoss && pendingInvestmentBonus > 0) {
        setPendingInvestmentBonus(0);
      }
      const handsBonus = remainingHands;
      const interestCap = vouchers.includes('money_tree') ? 20 : vouchers.includes('seed_money') ? 10 : 5;
      const interest = Math.min(interestCap, Math.floor(Math.max(0, currentMoney) / 5));

      let jokerMoney = 0;
      const updatedJokers = currentJokers.map((j) => {
        const clone = { ...j, state: { ...j.state } };
        const def = JOKER_REGISTRY[clone.defId];
        if (def?.onRoundEnd) {
          const res = def.onRoundEnd(clone, isBoss);
          if (res?.money) jokerMoney += res.money;
        }
        return clone;
      });
      setJokers(updatedJokers);

      // Gold cards & Blue seals in remaining heldCards
      let goldCardsMoney = 0;
      const blueSealPlanets: string[] = [];
      const nextConsumables = [...currentConsumables];

      for (const c of heldCards) {
        if (c.debuffed) continue;
        if (c.enhancement === 'gold') {
          goldCardsMoney += 3;
        }
        if (c.seal === 'blue' && nextConsumables.length < maxConsumableSlots) {
          const planet = PLANET_CARDS.find((p) => p.handId === lastPlayedHandId);
          if (planet) {
            nextConsumables.push(createConsumableInstance(planet.id));
            blueSealPlanets.push(planet.name);
          }
        }
      }
      setConsumables(nextConsumables);

      const totalEarned = blindReward + handsBonus + interest + jokerMoney + goldCardsMoney;
      setMoney(currentMoney + totalEarned);

      setSettlement({
        blindName: currentBlind.name,
        blindReward,
        handsRemaining: remainingHands,
        handsBonus,
        interest,
        jokerMoney,
        goldCardsMoney,
        blueSealPlanets,
        totalEarned,
      });

      setDeck(currentDeck);
      sfx.playRoundClear();

      if (isBoss && ante === INITIAL_RUN_CONFIG.targetWinAnte && !endlessMode) {
        setPhase('VICTORY');
      } else {
        setPhase('ROUND_CLEAR');
      }
    },
    [ante, currentBlind, endlessMode, lastPlayedHandId, maxConsumableSlots, pendingInvestmentBonus, vouchers]
  );

  const playSelectedHand = useCallback(async () => {
    if (phase !== 'PLAYING' || selectedCards.length === 0 || isAnimatingRef.current) return;
    if (currentBlind.bossEffectId === 'must_play_five' && selectedCards.length !== 5) {
      showToast('Boss 规则限制：本次出牌必须恰好选择 5 张牌');
      return;
    }

    isAnimatingRef.current = true;
    const played = [...selectedCards];
    const held = hand.filter((c) => !selectedCardUids.includes(c.uid));
    const evalRes = evaluatePokerHand(played, jokers);
    const nextHandsLeft = handsLeft - 1;

    setLastPlayedHandId(evalRes.handId);
    const updatedHandStats = {
      ...handStats,
      [evalRes.handId]: {
        ...handStats[evalRes.handId],
        playedCount: handStats[evalRes.handId].playedCount + 1,
      },
    };
    setHandStats(updatedHandStats);
    setHandsLeft(nextHandsLeft);
    setHand(held);
    setPlayedZoneCards(played);
    setPlayedScoringUids(evalRes.scoringCards.map((c) => c.uid));
    setSelectedCardUids([]);
    setPhase('SCORING');

    // Run deterministic 5-step scoring pipeline
    const jokersCopy = jokers.map((j) => ({ ...j, state: { ...j.state } }));
    const deckCopy = deck.map((c) => ({ ...c }));

    const result = runScoringPipeline({
      playedCards: played,
      heldCards: held,
      evalResult: evalRes,
      handStats: updatedHandStats,
      jokers: jokersCopy,
      consumables,
      vouchers,
      fullDeck: deckCopy,
      discardsLeft,
      handsLeft: nextHandsLeft,
      money,
    });

    // Update persistent mutations (like Hiker permanent chips or Green Joker scaling)
    const cardBonusMap = new Map(played.map((c) => [c.uid, c.bonusChips]));
    const syncedDeck = deckCopy.map((c) =>
      cardBonusMap.has(c.uid) ? { ...c, bonusChips: cardBonusMap.get(c.uid)! } : c
    );
    setJokers(jokersCopy);

    // Step-by-step animation playback
    const baseDelay = animSpeed === 2 ? 130 : 265;
    let chipsStepCount = 0;
    let multStepCount = 0;
    let seqCounter = 0;

    const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

    for (const evt of result.events) {
      seqCounter++;
      setActiveTargetUid(evt.targetUid ?? null);
      setActiveVfx({
        targetUid: evt.targetUid ?? null,
        secondaryUid: evt.secondaryTargetUid ?? null,
        vfx: evt.vfx ?? null,
        seqKey: seqCounter,
      });
      setDisplayChips(evt.currentChips);
      setDisplayMult(evt.currentMult);

      if (evt.type === 'FINAL_BURST') {
        const finalScore = evt.handScore ?? result.handScore;
        setDisplayHandScore(finalScore);
        setFinalBurstInfo({
          score: finalScore,
          chips: evt.currentChips,
          mult: evt.currentMult,
          seqKey: seqCounter,
        });
        setScreenShake('lg');
        sfx.playFinalBurst();
        window.setTimeout(() => setScreenShake('none'), 420);
      } else if (evt.type === 'CARD_SHATTER' && evt.targetUid) {
        setShatteringCardUids((prev) => [...prev, evt.targetUid!]);
        sfx.playGlassShatter();
      } else if (evt.vfx === 'retrigger_echo') {
        sfx.playCardSelect(true);
      } else if (evt.vfx === 'lucky_jackpot') {
        setScreenShake('sm');
        sfx.playLevelUp();
        window.setTimeout(() => setScreenShake('none'), 240);
      } else if (evt.tone === 'chips') {
        chipsStepCount++;
        sfx.playChipsTick(chipsStepCount);
      } else if (evt.tone === 'mult') {
        multStepCount++;
        sfx.playMultTick(multStepCount);
      } else if (evt.tone === 'xmult') {
        multStepCount += 2;
        setScreenShake('sm');
        sfx.playXMultImpact();
        window.setTimeout(() => setScreenShake('none'), 260);
      } else if (evt.tone === 'money') {
        sfx.playCoin();
      }

      if (evt.type !== 'HAND_INIT' && evt.type !== 'FINAL_BURST') {
        const popupId = evt.id;
        setFloatingPopups((prev) => [
          ...prev,
          { id: popupId, targetUid: evt.targetUid, label: evt.label, tone: evt.tone },
        ]);
        window.setTimeout(() => {
          setFloatingPopups((prev) => prev.filter((p) => p.id !== popupId));
        }, baseDelay * 2.3);
      }

      const stepWait =
        evt.type === 'FINAL_BURST'
          ? baseDelay * 2.6
          : evt.vfx === 'xmult_slam' || evt.vfx === 'lucky_jackpot' || evt.vfx === 'glass_crystal'
            ? baseDelay * 1.25
            : evt.type === 'CARD_SHATTER'
              ? baseDelay * 1.4
              : baseDelay;
      await sleep(stepWait);
    }

    setActiveTargetUid(null);
    setActiveVfx({ targetUid: null, secondaryUid: null, vfx: null, seqKey: 0 });

    // Apply earned money & remove shattered glass cards
    const shatteredSet = new Set(result.shatteredCardUids);
    const finalDeck = syncedDeck.filter((c) => !shatteredSet.has(c.uid));
    const survivingPlayed = played.filter((c) => !shatteredSet.has(c.uid));
    setShatteringCardUids([]);

    const nextMoney = money + result.earnedMoney;
    if (result.earnedMoney > 0) setMoney(nextMoney);

    const newBlindScore = currentBlindScore + result.handScore;
    setCurrentBlindScore(newBlindScore);

    // Update persistent stats
    const updatedStats: RunStats = {
      bestHandScore: Math.max(runStats.bestHandScore, result.handScore),
      handsPlayed: runStats.handsPlayed + 1,
      cardsDiscarded: runStats.cardsDiscarded,
      highestAnte: Math.max(runStats.highestAnte, ante),
      jokersBought: runStats.jokersBought,
    };
    setRunStats(updatedStats);
    saveRunStats(updatedStats);

    await sleep(baseDelay * 1.0);
    setPlayedZoneCards([]);
    setPlayedScoringUids([]);
    setDisplayHandScore(null);
    setFinalBurstInfo(null);

    if (newBlindScore >= currentBlind.targetScore) {
      isAnimatingRef.current = false;
      finalizeRoundWin(
        newBlindScore,
        nextHandsLeft,
        held,
        jokersCopy,
        consumables,
        finalDeck,
        nextMoney
      );
      return;
    }

    if (nextHandsLeft <= 0) {
      // Check Mr. Bones survival hook
      const bonesIdx = jokersCopy.findIndex((j) => {
        const def = JOKER_REGISTRY[j.defId];
        return def?.onDefeatSave?.(j, newBlindScore, currentBlind.targetScore);
      });

      if (bonesIdx >= 0) {
        const remainingJokers = jokersCopy.filter((_, i) => i !== bonesIdx);
        setJokers(remainingJokers);
        showToast('「骷髅先生」触发救命协议，牺牲自身助你强行过关！');
        isAnimatingRef.current = false;
        finalizeRoundWin(
          newBlindScore,
          0,
          held,
          remainingJokers,
          consumables,
          finalDeck,
          nextMoney
        );
        return;
      }

      setDeck(finalDeck);
      sfx.playGameOver();
      isAnimatingRef.current = false;
      setPhase('GAME_OVER');
      return;
    }

    // Draw back up to handSize and continue playing
    const nextDiscardPile = [...discardPile, ...survivingPlayed];
    const { nextHand, nextDraw, nextDiscard } = drawUpToHandSize(held, drawPile, nextDiscardPile);
    setDeck(finalDeck);
    setHand(nextHand);
    setDrawPile(nextDraw);
    setDiscardPile(nextDiscard);
    setDisplayChips(0);
    setDisplayMult(0);
    setPhase('PLAYING');
    isAnimatingRef.current = false;
  }, [
    animSpeed,
    ante,
    consumables,
    currentBlind,
    currentBlindScore,
    deck,
    discardPile,
    discardsLeft,
    drawPile,
    drawUpToHandSize,
    finalizeRoundWin,
    hand,
    handStats,
    handsLeft,
    jokers,
    money,
    phase,
    runStats,
    selectedCardUids,
    selectedCards,
    showToast,
    vouchers,
  ]);

  const discardSelectedHand = useCallback(() => {
    if (phase !== 'PLAYING' || selectedCards.length === 0 || discardsLeft <= 0 || isAnimatingRef.current) {
      return;
    }

    sfx.playDiscard();
    setDiscardsLeft((d) => d - 1);

    // Green Joker -1 Mult on discard
    const updatedJokers = jokers.map((j) => {
      const clone = { ...j, state: { ...j.state } };
      const def = JOKER_REGISTRY[clone.defId];
      def?.onDiscard?.(clone);
      return clone;
    });
    setJokers(updatedJokers);

    // Purple Seal tarot generation
    let nextConsumables = [...consumables];
    let spawnedTarots = 0;
    for (const c of selectedCards) {
      if (!c.debuffed && c.seal === 'purple' && nextConsumables.length < maxConsumableSlots) {
        const t = TAROT_CARDS[Math.floor(Math.random() * TAROT_CARDS.length)];
        nextConsumables.push(createConsumableInstance(t.id));
        spawnedTarots++;
      }
    }
    if (spawnedTarots > 0) {
      setConsumables(nextConsumables);
      showToast(`紫色蜡封触发：生成了 ${spawnedTarots} 张塔罗牌`);
    }

    const remainingHand = hand.filter((c) => !selectedCardUids.includes(c.uid));
    const nextDiscardPile = [...discardPile, ...selectedCards];
    const { nextHand, nextDraw, nextDiscard } = drawUpToHandSize(
      remainingHand,
      drawPile,
      nextDiscardPile
    );

    setHand(nextHand);
    setDrawPile(nextDraw);
    setDiscardPile(nextDiscard);
    setSelectedCardUids([]);

    const updatedStats: RunStats = {
      ...runStats,
      cardsDiscarded: runStats.cardsDiscarded + selectedCards.length,
    };
    setRunStats(updatedStats);
    saveRunStats(updatedStats);
  }, [
    consumables,
    discardPile,
    discardsLeft,
    drawPile,
    drawUpToHandSize,
    hand,
    jokers,
    maxConsumableSlots,
    phase,
    runStats,
    selectedCardUids,
    selectedCards,
    showToast,
  ]);

  const collectAndEnterShop = useCallback(() => {
    setSettlement(null);
    openShop(vouchers, jokers, queuedShopFreeRarity);
  }, [jokers, openShop, queuedShopFreeRarity, vouchers]);

  const continueEndlessFromVictory = useCallback(() => {
    setEndlessMode(true);
    setPhase('ROUND_CLEAR');
  }, []);

  const leaveShopForNextBlind = useCallback(() => {
    if (blindIndex === 2) {
      const nextAnte = ante + 1;
      setAnte(nextAnte);
      setBlindIndex(0);
      setBlinds(generateAnteBlinds(nextAnte, Math.floor(Math.random() * 7)));
      setBossRerollUsedThisAnte(false);
    } else {
      setBlindIndex((i) => i + 1);
    }
    setPhase('BLIND_SELECT');
  }, [ante, blindIndex]);

  const currentRerollCost = getBaseRerollCost(vouchers) + rerollCount;

  const rerollShop = useCallback(() => {
    if (money < currentRerollCost) {
      showToast('资金不足，无法刷新商店');
      return;
    }
    setMoney((m) => m - currentRerollCost);
    setRerollCount((c) => c + 1);
    setShopCardOffers(
      generateShopCardOffers(
        jokers.map((j) => j.defId),
        vouchers
      )
    );
    sfx.playCoin();
  }, [currentRerollCost, jokers, money, showToast, vouchers]);

  const buyShopCard = useCallback(
    (offerUid: string) => {
      const offer = shopCardOffers.find((o) => o.uid === offerUid && !o.sold);
      if (!offer) return;
      if (money < offer.price) {
        showToast('资金不足');
        return;
      }

      if (offer.kind === 'joker') {
        const extraCapacity = offer.edition === 'negative' ? 1 : 0;
        if (jokers.length >= maxJokerSlots + extraCapacity) {
          showToast('小丑牌槽位已满，请先卖出不需要的小丑');
          return;
        }
        const newJoker = createJokerInstance(offer.defId, offer.edition, offer.price || JOKER_REGISTRY[offer.defId].baseCost);
        setMoney((m) => m - offer.price);
        setJokers((prev) => [...prev, newJoker]);
        setShopCardOffers((prev) => prev.map((o) => (o.uid === offerUid ? { ...o, sold: true } : o)));
        sfx.playCoin();
        const nextStats = { ...runStats, jokersBought: runStats.jokersBought + 1 };
        setRunStats(nextStats);
        saveRunStats(nextStats);
      } else {
        // Tarot or Planet -> buy to consumable slot
        if (consumables.length >= maxConsumableSlots) {
          showToast('消耗牌槽位已满');
          return;
        }
        const newCons = createConsumableInstance(offer.defId, offer.price);
        setMoney((m) => m - offer.price);
        setConsumables((prev) => [...prev, newCons]);
        setShopCardOffers((prev) => prev.map((o) => (o.uid === offerUid ? { ...o, sold: true } : o)));
        sfx.playCoin();
      }
    },
    [consumables.length, jokers.length, maxConsumableSlots, maxJokerSlots, money, runStats, shopCardOffers, showToast]
  );

  const buyAndUsePlanetFromShop = useCallback(
    (offerUid: string) => {
      const offer = shopCardOffers.find((o) => o.uid === offerUid && !o.sold && o.kind === 'planet');
      if (!offer) return;
      if (money < offer.price) {
        showToast('资金不足');
        return;
      }
      const res = executeConsumable({
        defId: offer.defId,
        selectedCards: [],
        hand,
        deck,
        jokers,
        maxJokerSlots,
        consumables,
        maxConsumableSlots,
        money: money - offer.price,
        handSize,
        handStats,
        lastUsedTarotOrPlanetId,
      });
      if (res.ok) {
        setMoney(res.money);
        setHandStats(res.handStats);
        setJokers(res.jokers);
        setLastUsedTarotOrPlanetId(res.lastUsedTarotOrPlanetId);
        setShopCardOffers((prev) => prev.map((o) => (o.uid === offerUid ? { ...o, sold: true } : o)));
        sfx.playLevelUp();
        showToast(res.toast);
      }
    },
    [consumables, deck, hand, handSize, handStats, jokers, lastUsedTarotOrPlanetId, maxConsumableSlots, maxJokerSlots, money, shopCardOffers, showToast]
  );

  const buyVoucher = useCallback(() => {
    if (!shopVoucherOffer || shopVoucherOffer.sold) return;
    if (money < shopVoucherOffer.price) {
      showToast('资金不足 $10');
      return;
    }
    const vDef = VOUCHERS.find((v) => v.id === shopVoucherOffer.voucherId);
    if (!vDef) return;

    setMoney((m) => m - shopVoucherOffer.price);
    const nextVouchers = [...vouchers, vDef.id];
    setVouchers(nextVouchers);
    setShopVoucherOffer({ ...shopVoucherOffer, sold: true });

    if (vDef.id === 'paint_brush' || vDef.id === 'palette') {
      setHandSize((s) => s + 1);
    }
    if (vDef.id === 'hieroglyph' || vDef.id === 'petroglyph') {
      setAnte((a) => Math.max(1, a - 1));
    }

    sfx.playLevelUp();
    showToast(`已激活优惠券「${vDef.name}」：${vDef.description}`);
  }, [money, shopVoucherOffer, showToast, vouchers]);

  const buyBoosterPack = useCallback(
    (packOfferUid: string) => {
      const offer = shopPackOffers.find((p) => p.uid === packOfferUid && !p.sold);
      if (!offer) return;
      if (money < offer.price) {
        showToast('资金不足');
        return;
      }
      const packDef = BOOSTER_PACKS.find((p) => p.id === offer.packId);
      if (!packDef) return;

      setMoney((m) => m - offer.price);
      setShopPackOffers((prev) => prev.map((p) => (p.uid === packOfferUid ? { ...p, sold: true } : p)));

      // Draw a preview hand for Arcana / Spectral packs so players can target cards!
      const previewHand = sortHandCards(shuffleArray(deck).slice(0, handSize), handSortMode);
      setHand(previewHand);
      setSelectedCardUids([]);

      const options = generateBoosterPackOptions(
        offer.packId,
        jokers.map((j) => j.defId),
        handStats,
        vouchers
      );
      setActivePack({
        packId: offer.packId,
        options,
        picksRemaining: packDef.pickCount,
      });
      sfx.playCardDeal(2);
      setPhase('PACK_OPEN');
    },
    [deck, handSize, handSortMode, handStats, jokers, money, shopPackOffers, showToast, vouchers]
  );

  const pickPackOption = useCallback(
    (optUid: string) => {
      if (!activePack) return;
      const opt = activePack.options.find((o) => o.uid === optUid);
      if (!opt) return;

      if (opt.kind === 'playing_card' && opt.card) {
        setDeck((prev) => [...prev, opt.card!]);
        sfx.playCardDeal(4);
        showToast('已将新扑克牌加入牌组');
      } else if (opt.kind === 'joker' && opt.defId) {
        const extraCap = opt.edition === 'negative' ? 1 : 0;
        if (jokers.length >= maxJokerSlots + extraCap) {
          showToast('小丑牌槽位已满，无法拿取');
          return;
        }
        const newJ = createJokerInstance(opt.defId, opt.edition ?? 'base');
        setJokers((prev) => [...prev, newJ]);
        sfx.playCoin();
        showToast(`获得小丑牌「${JOKER_REGISTRY[opt.defId].name}」`);
      } else if (opt.defId) {
        // Tarot, Planet, Spectral executed immediately from pack
        const res = executeConsumable({
          defId: opt.defId,
          selectedCards,
          hand,
          deck,
          jokers,
          maxJokerSlots,
          consumables,
          maxConsumableSlots,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        });
        if (!res.ok) {
          showToast(res.toast);
          return;
        }
        setHand(res.hand);
        setDeck(res.deck);
        setJokers(res.jokers);
        setConsumables(res.consumables);
        setMoney(res.money);
        setHandSize(res.handSize);
        setHandStats(res.handStats);
        setLastUsedTarotOrPlanetId(res.lastUsedTarotOrPlanetId);
        setSelectedCardUids([]);
        if (res.playCoin) sfx.playCoin();
        else if (res.playLevelUp) sfx.playLevelUp();
        else sfx.playCardSelect(true);
        showToast(res.toast);
      }

      const nextRemaining = activePack.picksRemaining - 1;
      if (nextRemaining <= 0) {
        setActivePack(null);
        setHand([]);
        setSelectedCardUids([]);
        setPhase('SHOP');
      } else {
        setActivePack({
          ...activePack,
          options: activePack.options.filter((o) => o.uid !== optUid),
          picksRemaining: nextRemaining,
        });
      }
    },
    [
      activePack,
      consumables,
      deck,
      hand,
      handSize,
      handStats,
      jokers,
      lastUsedTarotOrPlanetId,
      maxConsumableSlots,
      maxJokerSlots,
      money,
      selectedCards,
      showToast,
    ]
  );

  const skipPack = useCallback(() => {
    setActivePack(null);
    setHand([]);
    setSelectedCardUids([]);
    setPhase('SHOP');
  }, []);

  const useConsumable = useCallback(
    (consUid: string) => {
      if (isAnimatingRef.current) return;
      const cons = consumables.find((c) => c.uid === consUid);
      if (!cons) return;

      const def = ALL_CONSUMABLES[cons.defId];
      if (phase !== 'PLAYING' && def.minSelect) {
        showToast('该塔罗/幻灵牌需要在出牌阶段选中手牌后使用');
        return;
      }

      const res = executeConsumable({
        defId: cons.defId,
        selectedCards,
        hand,
        deck,
        jokers,
        maxJokerSlots,
        consumables: consumables.filter((c) => c.uid !== consUid),
        maxConsumableSlots,
        money,
        handSize,
        handStats,
        lastUsedTarotOrPlanetId,
      });

      if (!res.ok) {
        showToast(res.toast);
        return;
      }

      setHand(res.hand);
      setDeck(res.deck);
      setJokers(res.jokers);
      setConsumables(res.consumables);
      setMoney(res.money);
      setHandSize(res.handSize);
      setHandStats(res.handStats);
      setLastUsedTarotOrPlanetId(res.lastUsedTarotOrPlanetId);
      setSelectedCardUids([]);
      if (res.playCoin) sfx.playCoin();
      else if (res.playLevelUp) sfx.playLevelUp();
      else sfx.playCardSelect(true);
      showToast(res.toast);
    },
    [
      consumables,
      deck,
      hand,
      handSize,
      handStats,
      jokers,
      lastUsedTarotOrPlanetId,
      maxConsumableSlots,
      maxJokerSlots,
      money,
      phase,
      selectedCards,
      showToast,
    ]
  );

  const sellJoker = useCallback(
    (jokerUid: string) => {
      if (isAnimatingRef.current) return;
      const target = jokers.find((j) => j.uid === jokerUid);
      if (!target) return;
      setJokers((prev) => prev.filter((j) => j.uid !== jokerUid));
      setMoney((m) => m + target.sellPrice);
      sfx.playCoin();
      showToast(`已卖出「${JOKER_REGISTRY[target.defId].name}」，获得 $${target.sellPrice}`);
    },
    [jokers, showToast]
  );

  const sellConsumable = useCallback(
    (consUid: string) => {
      if (isAnimatingRef.current) return;
      const target = consumables.find((c) => c.uid === consUid);
      if (!target) return;
      setConsumables((prev) => prev.filter((c) => c.uid !== consUid));
      setMoney((m) => m + target.sellPrice);
      sfx.playCoin();
      showToast(`已卖出「${ALL_CONSUMABLES[target.defId].name}」，获得 $${target.sellPrice}`);
    },
    [consumables, showToast]
  );

  return {
    phase,
    ante,
    blindIndex,
    blinds,
    currentBlind,
    endlessMode,
    money,
    handsLeft,
    discardsLeft,
    maxHandsPerRound,
    maxDiscardsPerRound,
    handSize,
    jokers,
    maxJokerSlots,
    consumables,
    maxConsumableSlots,
    vouchers,
    deck,
    drawPile,
    hand,
    discardPile,
    playedZoneCards,
    playedScoringUids,
    selectedCardUids,
    selectedCards,
    handSortMode,
    previewEval,
    handStats,
    currentBlindScore,
    shopCardOffers,
    shopPackOffers,
    shopVoucherOffer,
    currentRerollCost,
    activePack,
    settlement,
    runStats,
    animSpeed,
    setAnimSpeed,
    muted,
    toggleMuted,
    crtEnabled,
    setCrtEnabled,
    displayChips,
    displayMult,
    displayHandScore,
    activeTargetUid,
    activeVfx,
    finalBurstInfo,
    floatingPopups,
    shatteringCardUids,
    screenShake,
    toastMessage,
    dealWaveKey,
    bossRerollUsedThisAnte,
    startNewRun,
    enterBlind,
    rerollBossBlind,
    skipCurrentBlind,
    toggleSelectCard,
    reorderHand,
    reorderJokers,
    sortHand,
    playSelectedHand,
    discardSelectedHand,
    collectAndEnterShop,
    continueEndlessFromVictory,
    leaveShopForNextBlind,
    rerollShop,
    buyShopCard,
    buyAndUsePlanetFromShop,
    buyVoucher,
    buyBoosterPack,
    pickPackOption,
    skipPack,
    useConsumable,
    sellJoker,
    sellConsumable,
  };
}
