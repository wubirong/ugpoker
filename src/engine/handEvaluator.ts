import { POKER_HANDS } from '../data/pokerHands';
import { JOKER_REGISTRY } from '../data/jokers';
import {
  BossEffectId,
  CardInstance,
  JokerInstance,
  JokerRuleModifiers,
  PokerHandId,
  Rank,
  Suit,
} from '../types/game';

export interface HandEvaluationResult {
  handId: PokerHandId;
  handName: string;
  scoringCards: CardInstance[];
  containedHands: PokerHandId[];
}

export function getRuleModifiers(jokers: JokerInstance[]): JokerRuleModifiers {
  const mods: JokerRuleModifiers = {};
  for (const j of jokers) {
    const def = JOKER_REGISTRY[j.defId];
    if (!def?.ruleModifiers) continue;
    if (def.ruleModifiers.fourFingers) mods.fourFingers = true;
    if (def.ruleModifiers.shortcut) mods.shortcut = true;
    if (def.ruleModifiers.splash) mods.splash = true;
  }
  return mods;
}

export function isCardDebuffedByBoss(card: CardInstance, bossEffect: BossEffectId): boolean {
  if (bossEffect === 'none') return false;
  if (card.enhancement === 'stone') return false;
  const isWild = card.enhancement === 'wild';
  switch (bossEffect) {
    case 'club_debuff':
      return isWild || card.suit === 'clubs';
    case 'spade_debuff':
      return isWild || card.suit === 'spades';
    case 'heart_debuff':
      return isWild || card.suit === 'hearts';
    case 'diamond_debuff':
      return isWild || card.suit === 'diamonds';
    case 'face_debuff':
      return card.rank >= 11 && card.rank <= 13;
    default:
      return false;
  }
}

function getFlushCards(cards: CardInstance[], minCount: number): CardInstance[] | null {
  const nonStone = cards.filter((c) => c.enhancement !== 'stone');
  if (nonStone.length < minCount) return null;

  const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  let bestGroup: CardInstance[] | null = null;
  for (const s of suits) {
    const matching = nonStone.filter((c) => c.enhancement === 'wild' || c.suit === s);
    if (matching.length >= minCount) {
      if (!bestGroup || matching.length > bestGroup.length) {
        bestGroup = matching;
      }
    }
  }
  return bestGroup;
}

function getStraightCards(
  cards: CardInstance[],
  minCount: number,
  allowShortcut: boolean
): CardInstance[] | null {
  const nonStone = cards.filter((c) => c.enhancement !== 'stone');
  if (nonStone.length < minCount) return null;

  const maxStep = allowShortcut ? 2 : 1;

  // Map distinct ranks, supporting Ace as both 14 and 1
  const byRank = new Map<number, CardInstance>();
  for (const c of nonStone) {
    if (!byRank.has(c.rank)) byRank.set(c.rank, c);
    if (c.rank === 14 && !byRank.has(1)) byRank.set(1, c);
  }

  const ranksDesc = Array.from(byRank.keys()).sort((a, b) => b - a);
  if (ranksDesc.length < minCount) return null;

  for (let start = 0; start < ranksDesc.length; start++) {
    const chain: CardInstance[] = [byRank.get(ranksDesc[start])!];
    const usedUids = new Set<string>([chain[0].uid]);
    let prevRank = ranksDesc[start];

    for (let next = start + 1; next < ranksDesc.length; next++) {
      const candidateRank = ranksDesc[next];
      const diff = prevRank - candidateRank;
      const card = byRank.get(candidateRank)!;
      if (diff >= 1 && diff <= maxStep && !usedUids.has(card.uid)) {
        chain.push(card);
        usedUids.add(card.uid);
        prevRank = candidateRank;
      } else if (diff > maxStep) {
        break;
      }
    }

    if (chain.length >= minCount) {
      return chain;
    }
  }
  return null;
}

export function evaluatePokerHand(
  playedCards: CardInstance[],
  jokers: JokerInstance[]
): HandEvaluationResult {
  if (playedCards.length === 0) {
    return {
      handId: 'high_card',
      handName: POKER_HANDS.high_card.name,
      scoringCards: [],
      containedHands: [],
    };
  }

  const mods = getRuleModifiers(jokers);
  const reqFlushStraight = mods.fourFingers ? 4 : 5;

  const nonStone = playedCards.filter((c) => c.enhancement !== 'stone');
  const stoneCards = playedCards.filter((c) => c.enhancement === 'stone');

  const rankGroups = new Map<Rank, CardInstance[]>();
  for (const c of nonStone) {
    const list = rankGroups.get(c.rank) ?? [];
    list.push(c);
    rankGroups.set(c.rank, list);
  }

  const groupsSorted = Array.from(rankGroups.values()).sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    return b[0].rank - a[0].rank;
  });

  const flushCards = getFlushCards(playedCards, reqFlushStraight);
  const straightCards = getStraightCards(playedCards, reqFlushStraight, !!mods.shortcut);

  const count0 = groupsSorted[0]?.length ?? 0;
  const count1 = groupsSorted[1]?.length ?? 0;

  let handId: PokerHandId = 'high_card';
  let coreScoringUids = new Set<string>();
  const containedHands: PokerHandId[] = [];

  if (count0 >= 5 && flushCards && flushCards.length >= 5) {
    handId = 'flush_five';
    groupsSorted[0].forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('flush_five', 'five_of_a_kind', 'four_of_a_kind', 'three_of_a_kind', 'pair', 'flush', 'high_card');
  } else if (count0 === 3 && count1 === 2 && flushCards && flushCards.length >= 5) {
    handId = 'flush_house';
    [...groupsSorted[0], ...groupsSorted[1]].forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('flush_house', 'full_house', 'flush', 'three_of_a_kind', 'two_pair', 'pair', 'high_card');
  } else if (count0 >= 5) {
    handId = 'five_of_a_kind';
    groupsSorted[0].forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('five_of_a_kind', 'four_of_a_kind', 'three_of_a_kind', 'pair', 'high_card');
  } else if (flushCards && straightCards) {
    handId = 'straight_flush';
    flushCards.forEach((c) => coreScoringUids.add(c.uid));
    straightCards.forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('straight_flush', 'straight', 'flush', 'high_card');
  } else if (count0 === 4) {
    handId = 'four_of_a_kind';
    groupsSorted[0].forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('four_of_a_kind', 'three_of_a_kind', 'pair', 'high_card');
  } else if (count0 === 3 && count1 >= 2) {
    handId = 'full_house';
    [...groupsSorted[0], ...groupsSorted[1].slice(0, 2)].forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('full_house', 'three_of_a_kind', 'two_pair', 'pair', 'high_card');
  } else if (flushCards) {
    handId = 'flush';
    flushCards.forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('flush', 'high_card');
  } else if (straightCards) {
    handId = 'straight';
    straightCards.forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('straight', 'high_card');
  } else if (count0 === 3) {
    handId = 'three_of_a_kind';
    groupsSorted[0].forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('three_of_a_kind', 'pair', 'high_card');
  } else if (count0 === 2 && count1 === 2) {
    handId = 'two_pair';
    [...groupsSorted[0], ...groupsSorted[1]].forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('two_pair', 'pair', 'high_card');
  } else if (count0 === 2) {
    handId = 'pair';
    groupsSorted[0].forEach((c) => coreScoringUids.add(c.uid));
    containedHands.push('pair', 'high_card');
  } else {
    handId = 'high_card';
    if (nonStone.length > 0) {
      const highest = [...nonStone].sort((a, b) => b.rank - a.rank)[0];
      coreScoringUids.add(highest.uid);
    }
    containedHands.push('high_card');
  }

  // Stone cards always score; Splash makes all played cards score
  stoneCards.forEach((c) => coreScoringUids.add(c.uid));
  if (mods.splash) {
    playedCards.forEach((c) => coreScoringUids.add(c.uid));
  }

  const scoringCards = playedCards.filter((c) => coreScoringUids.has(c.uid));

  return {
    handId,
    handName: POKER_HANDS[handId].name,
    scoringCards,
    containedHands,
  };
}
