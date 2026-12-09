import { ALL_CONSUMABLES, PLANET_CARDS, SPECTRAL_CARDS, TAROT_CARDS } from '../data/consumables';
import {
  BOOSTER_PACKS,
  calcSellPrice,
  SHOP_SLOT_WEIGHTS,
  VOUCHERS,
} from '../data/economy';
import { getAllJokers, getJokersByRarity, JOKER_REGISTRY } from '../data/jokers';
import { EDITIONS, rollShopEdition } from '../data/modifiers';
import { POKER_HAND_LIST } from '../data/pokerHands';
import {
  CardInstance,
  ConsumableInstance,
  Edition,
  Enhancement,
  JokerInstance,
  JokerRarity,
  PackOptionItem,
  PokerHandId,
  PokerHandProgress,
  Rank,
  Seal,
  ShopCardOffer,
  ShopPackOffer,
  ShopVoucherOffer,
  Suit,
} from '../types/game';

let uidCounter = 1000;
export function genUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function createStandardDeck(): CardInstance[] {
  const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const ranks: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  const deck: CardInstance[] = [];

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        uid: genUid('card'),
        suit,
        rank,
        enhancement: 'none',
        edition: 'base',
        seal: 'none',
        bonusChips: 0,
      });
    }
  }
  return shuffleArray(deck);
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialHandStats(): Record<PokerHandId, PokerHandProgress> {
  const stats = {} as Record<PokerHandId, PokerHandProgress>;
  for (const hand of POKER_HAND_LIST) {
    stats[hand.id] = { level: 1, playedCount: 0 };
  }
  return stats;
}

export function rollJokerRarity(): JokerRarity {
  const r = Math.random();
  if (r < 0.7) return 'common';
  if (r < 0.95) return 'uncommon';
  return 'rare';
}

export function pickRandomJokerDefId(
  excludeIds: string[] = [],
  forcedRarity?: JokerRarity
): string {
  const rarity = forcedRarity ?? rollJokerRarity();
  let pool = getJokersByRarity(rarity).filter((j) => !excludeIds.includes(j.id));
  if (pool.length === 0) {
    pool = getAllJokers().filter((j) => j.rarity !== 'legendary' && !excludeIds.includes(j.id));
  }
  if (pool.length === 0) {
    pool = getAllJokers().filter((j) => j.rarity !== 'legendary');
  }
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function createJokerInstance(
  defId: string,
  edition: Edition = 'base',
  customBuyPrice?: number
): JokerInstance {
  const def = JOKER_REGISTRY[defId];
  const buyPrice = customBuyPrice ?? def.baseCost + EDITIONS[edition].extraCost;
  return {
    uid: genUid('jkr'),
    defId,
    edition,
    buyPrice,
    sellPrice: calcSellPrice(buyPrice),
    state: {},
  };
}

export function createConsumableInstance(defId: string, customBuyPrice?: number): ConsumableInstance {
  const def = ALL_CONSUMABLES[defId];
  const buyPrice = customBuyPrice ?? def.cost;
  return {
    uid: genUid('cons'),
    defId,
    type: def.type,
    buyPrice,
    sellPrice: calcSellPrice(buyPrice),
  };
}

export function applyDiscount(price: number, vouchers: string[]): number {
  if (vouchers.includes('liquidation')) return Math.max(1, Math.floor(price * 0.5));
  if (vouchers.includes('clearance_sale')) return Math.max(1, Math.floor(price * 0.75));
  return price;
}

export function getShopCardSlotCount(vouchers: string[]): number {
  let count = 2;
  if (vouchers.includes('overstock')) count += 1;
  if (vouchers.includes('overstock_plus')) count += 1;
  return count;
}

export function getBaseRerollCost(vouchers: string[]): number {
  let cost = 5;
  if (vouchers.includes('reroll_surplus')) cost -= 2;
  if (vouchers.includes('reroll_glut')) cost -= 2;
  return Math.max(1, cost);
}

export function generateShopCardOffers(
  ownedJokerDefIds: string[],
  vouchers: string[],
  slotCount?: number
): ShopCardOffer[] {
  const count = slotCount ?? getShopCardSlotCount(vouchers);
  const offers: ShopCardOffer[] = [];
  const usedJokerIds = [...ownedJokerDefIds];

  const tarotMult = vouchers.includes('tarot_tycoon') ? 4 : vouchers.includes('tarot_merchant') ? 2 : 1;
  const planetMult = vouchers.includes('planet_tycoon') ? 4 : vouchers.includes('planet_merchant') ? 2 : 1;

  const jW = SHOP_SLOT_WEIGHTS.joker;
  const tW = SHOP_SLOT_WEIGHTS.tarot * tarotMult;
  const pW = SHOP_SLOT_WEIGHTS.planet * planetMult;
  const totalW = jW + tW + pW;

  const editionMult = vouchers.includes('glow_up') ? 4 : vouchers.includes('hone') ? 2 : 1;

  for (let i = 0; i < count; i++) {
    const roll = Math.random() * totalW;
    if (roll < jW) {
      const defId = pickRandomJokerDefId(usedJokerIds);
      usedJokerIds.push(defId);
      let edition = rollShopEdition(true);
      if (edition === 'base' && editionMult > 1 && Math.random() < 0.04 * editionMult) {
        edition = rollShopEdition(true);
      }
      const def = JOKER_REGISTRY[defId];
      const rawPrice = def.baseCost + EDITIONS[edition].extraCost;
      offers.push({
        uid: genUid('shop'),
        kind: 'joker',
        defId,
        edition,
        price: applyDiscount(rawPrice, vouchers),
        sold: false,
      });
    } else if (roll < jW + tW) {
      const tarot = TAROT_CARDS[Math.floor(Math.random() * TAROT_CARDS.length)];
      offers.push({
        uid: genUid('shop'),
        kind: 'tarot',
        defId: tarot.id,
        edition: 'base',
        price: applyDiscount(tarot.cost, vouchers),
        sold: false,
      });
    } else {
      const visiblePlanets = PLANET_CARDS.filter((p) => {
        if (!p.handId) return true;
        return !['flush_five', 'flush_house', 'five_of_a_kind'].includes(p.handId);
      });
      const planet = visiblePlanets[Math.floor(Math.random() * visiblePlanets.length)];
      offers.push({
        uid: genUid('shop'),
        kind: 'planet',
        defId: planet.id,
        edition: 'base',
        price: applyDiscount(planet.cost, vouchers),
        sold: false,
      });
    }
  }

  return offers;
}

export function generateShopPackOffers(vouchers: string[]): ShopPackOffer[] {
  const picked: ShopPackOffer[] = [];
  const usedIds = new Set<string>();
  for (let i = 0; i < 2; i++) {
    const pool = BOOSTER_PACKS.filter((p) => !usedIds.has(p.id));
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    usedIds.add(chosen.id);
    picked.push({
      uid: genUid('pack'),
      packId: chosen.id,
      price: applyDiscount(chosen.cost, vouchers),
      sold: false,
    });
  }
  return picked;
}

export function generateShopVoucherOffer(ownedVouchers: string[]): ShopVoucherOffer | null {
  const available = VOUCHERS.filter((v) => {
    if (ownedVouchers.includes(v.id)) return false;
    if (v.requiresId && !ownedVouchers.includes(v.requiresId)) return false;
    return true;
  });
  if (available.length === 0) return null;
  const v = available[Math.floor(Math.random() * available.length)];
  return {
    uid: genUid('vch'),
    voucherId: v.id,
    price: v.cost,
    sold: false,
  };
}

export function generateBoosterPackOptions(
  packId: string,
  ownedJokerDefIds: string[],
  handStats: Record<PokerHandId, PokerHandProgress>,
  vouchers: string[]
): PackOptionItem[] {
  const pack = BOOSTER_PACKS.find((p) => p.id === packId) ?? BOOSTER_PACKS[0];
  const items: PackOptionItem[] = [];
  const usedIds = new Set<string>();

  if (pack.category === 'arcana') {
    for (let i = 0; i < pack.totalOptions; i++) {
      if (vouchers.includes('omen_globe') && Math.random() < 0.2) {
        const spec = SPECTRAL_CARDS[Math.floor(Math.random() * SPECTRAL_CARDS.length)];
        items.push({ uid: genUid('opt'), kind: 'spectral', defId: spec.id });
        continue;
      }
      const pool = TAROT_CARDS.filter((t) => !usedIds.has(t.id));
      const tarot = pool[Math.floor(Math.random() * pool.length)] ?? TAROT_CARDS[0];
      usedIds.add(tarot.id);
      items.push({ uid: genUid('opt'), kind: 'tarot', defId: tarot.id });
    }
  } else if (pack.category === 'celestial') {
    // Telescope: first option is most-played hand
    let mostPlayedHand: PokerHandId | null = null;
    if (vouchers.includes('telescope')) {
      let maxCount = 0;
      for (const h of POKER_HAND_LIST) {
        if (handStats[h.id].playedCount > maxCount) {
          maxCount = handStats[h.id].playedCount;
          mostPlayedHand = h.id;
        }
      }
    }
    for (let i = 0; i < pack.totalOptions; i++) {
      if (i === 0 && mostPlayedHand) {
        const targetPlanet = PLANET_CARDS.find((p) => p.handId === mostPlayedHand);
        if (targetPlanet) {
          usedIds.add(targetPlanet.id);
          items.push({ uid: genUid('opt'), kind: 'planet', defId: targetPlanet.id });
          continue;
        }
      }
      const pool = PLANET_CARDS.filter(
        (p) => !usedIds.has(p.id) && (!p.handId || !['flush_five', 'flush_house', 'five_of_a_kind'].includes(p.handId) || handStats[p.handId].playedCount > 0)
      );
      const planet = pool[Math.floor(Math.random() * pool.length)] ?? PLANET_CARDS[0];
      usedIds.add(planet.id);
      items.push({ uid: genUid('opt'), kind: 'planet', defId: planet.id });
    }
  } else if (pack.category === 'buffoon') {
    const usedJ = [...ownedJokerDefIds];
    for (let i = 0; i < pack.totalOptions; i++) {
      const defId = pickRandomJokerDefId(usedJ);
      usedJ.push(defId);
      const edition = rollShopEdition(true);
      items.push({ uid: genUid('opt'), kind: 'joker', defId, edition });
    }
  } else if (pack.category === 'spectral') {
    for (let i = 0; i < pack.totalOptions; i++) {
      const pool = SPECTRAL_CARDS.filter((s) => !usedIds.has(s.id));
      const spec = pool[Math.floor(Math.random() * pool.length)] ?? SPECTRAL_CARDS[0];
      usedIds.add(spec.id);
      items.push({ uid: genUid('opt'), kind: 'spectral', defId: spec.id });
    }
  } else if (pack.category === 'standard') {
    const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
    const ranks: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
    const enhs: Enhancement[] = ['bonus', 'mult', 'wild', 'glass', 'steel', 'stone', 'gold', 'lucky'];
    const seals: Seal[] = ['red', 'gold', 'blue', 'purple'];
    for (let i = 0; i < pack.totalOptions; i++) {
      const card: CardInstance = {
        uid: genUid('card'),
        suit: suits[Math.floor(Math.random() * suits.length)],
        rank: ranks[Math.floor(Math.random() * ranks.length)],
        enhancement: Math.random() < 0.45 ? enhs[Math.floor(Math.random() * enhs.length)] : 'none',
        edition: rollShopEdition(false),
        seal: Math.random() < 0.2 ? seals[Math.floor(Math.random() * seals.length)] : 'none',
        bonusChips: 0,
      };
      items.push({ uid: genUid('opt'), kind: 'playing_card', card });
    }
  }

  return items;
}
