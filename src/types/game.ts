export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

// 2..10, 11=J, 12=Q, 13=K, 14=A
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export type Enhancement =
  | 'none'
  | 'bonus'
  | 'mult'
  | 'wild'
  | 'glass'
  | 'steel'
  | 'stone'
  | 'gold'
  | 'lucky';

export type Edition = 'base' | 'foil' | 'holographic' | 'polychrome' | 'negative';

export type Seal = 'none' | 'red' | 'gold' | 'blue' | 'purple';

export type PokerHandId =
  | 'flush_five'
  | 'flush_house'
  | 'five_of_a_kind'
  | 'straight_flush'
  | 'four_of_a_kind'
  | 'full_house'
  | 'flush'
  | 'straight'
  | 'three_of_a_kind'
  | 'two_pair'
  | 'pair'
  | 'high_card';

export interface PokerHandDef {
  id: PokerHandId;
  name: string;
  isSecret: boolean;
  baseChips: number;
  baseMult: number;
  planetName: string;
  planetId: string;
  levelChips: number;
  levelMult: number;
  order: number;
}

export interface PokerHandProgress {
  level: number;
  playedCount: number;
}

export interface CardInstance {
  uid: string;
  suit: Suit;
  rank: Rank;
  enhancement: Enhancement;
  edition: Edition;
  seal: Seal;
  bonusChips: number;
  debuffed?: boolean;
}

export type JokerRarity = 'common' | 'uncommon' | 'rare' | 'legendary';
export type JokerCategory = 'chips' | 'mult' | 'xmult' | 'retrigger' | 'economy' | 'rule';

export interface JokerState {
  multBonus?: number;
  xMultBonus?: number;
  chipsBonus?: number;
  moneyBonus?: number;
}

export interface JokerInstance {
  uid: string;
  defId: string;
  edition: Edition;
  buyPrice: number;
  sellPrice: number;
  state: JokerState;
}

export interface JokerRuleModifiers {
  fourFingers?: boolean;
  shortcut?: boolean;
  splash?: boolean;
}

export interface JokerScoreResult {
  chips?: number;
  mult?: number;
  xMult?: number;
  money?: number;
  retriggers?: number;
  message?: string;
}

export interface JokerEvalContext {
  playedCards: CardInstance[];
  scoringCards: CardInstance[];
  heldCards: CardInstance[];
  handId: PokerHandId;
  containedHands: PokerHandId[];
  handStats: Record<PokerHandId, PokerHandProgress>;
  fullDeck: CardInstance[];
  discardsLeft: number;
  handsLeft: number;
  money: number;
  joker: JokerInstance;
  isFirstScoringCard?: boolean;
  card?: CardInstance;
}

export interface JokerDef {
  id: string;
  name: string;
  rarity: JokerRarity;
  category: JokerCategory;
  baseCost: number;
  description: string;
  getDynamicDesc?: (joker: JokerInstance) => string;
  ruleModifiers?: JokerRuleModifiers;
  onCardScored?: (ctx: JokerEvalContext) => JokerScoreResult | null;
  onCardRetriggerCheck?: (ctx: JokerEvalContext) => number;
  onHeldRetriggerCheck?: (ctx: JokerEvalContext) => number;
  onCardHeld?: (ctx: JokerEvalContext) => JokerScoreResult | null;
  onJokerScored?: (ctx: JokerEvalContext) => JokerScoreResult | null;
  onHandPlayedPreScore?: (joker: JokerInstance) => string | null;
  onDiscard?: (joker: JokerInstance) => string | null;
  onRoundEnd?: (joker: JokerInstance, isBoss: boolean) => { money?: number; message?: string } | null;
  onDefeatSave?: (joker: JokerInstance, currentScore: number, targetScore: number) => boolean;
}

export type ConsumableType = 'tarot' | 'planet' | 'spectral';

export interface ConsumableDef {
  id: string;
  name: string;
  type: ConsumableType;
  cost: number;
  description: string;
  minSelect?: number;
  maxSelect?: number;
  handId?: PokerHandId;
}

export interface ConsumableInstance {
  uid: string;
  defId: string;
  type: ConsumableType;
  buyPrice: number;
  sellPrice: number;
}

export type BoosterCategory = 'arcana' | 'celestial' | 'standard' | 'buffoon' | 'spectral';
export type BoosterTier = 'normal' | 'jumbo' | 'mega';

export interface BoosterPackDef {
  id: string;
  name: string;
  category: BoosterCategory;
  tier: BoosterTier;
  cost: number;
  totalOptions: number;
  pickCount: number;
  description: string;
}

export interface VoucherDef {
  id: string;
  name: string;
  tier: 1 | 2;
  requiresId?: string;
  cost: number;
  description: string;
}

export type BlindType = 'small' | 'big' | 'boss';

export type BossEffectId =
  | 'none'
  | 'club_debuff'
  | 'spade_debuff'
  | 'heart_debuff'
  | 'diamond_debuff'
  | 'face_debuff'
  | 'must_play_five'
  | 'extra_large'
  | 'minus_one_hand';

export interface BlindDef {
  type: BlindType;
  name: string;
  ante: number;
  targetScore: number;
  reward: number;
  bossEffectId: BossEffectId;
  bossDescription?: string;
}

export interface SkipTagDef {
  id: string;
  name: string;
  description: string;
}

export type ShopItemKind = 'joker' | 'tarot' | 'planet';

export interface ShopCardOffer {
  uid: string;
  kind: ShopItemKind;
  defId: string;
  edition: Edition;
  price: number;
  sold: boolean;
}

export interface ShopPackOffer {
  uid: string;
  packId: string;
  price: number;
  sold: boolean;
}

export interface ShopVoucherOffer {
  uid: string;
  voucherId: string;
  price: number;
  sold: boolean;
}

export interface PackOptionItem {
  uid: string;
  kind: 'joker' | 'tarot' | 'planet' | 'spectral' | 'playing_card';
  defId?: string;
  edition?: Edition;
  card?: CardInstance;
}

export type ScoreEventType =
  | 'HAND_INIT'
  | 'CARD_POP'
  | 'CARD_CHIPS'
  | 'CARD_MULT'
  | 'CARD_XMULT'
  | 'CARD_MONEY'
  | 'CARD_RETRIGGER'
  | 'CARD_SHATTER'
  | 'CARD_DEBUFFED'
  | 'HELD_POP'
  | 'HELD_XMULT'
  | 'JOKER_POP'
  | 'JOKER_CHIPS'
  | 'JOKER_MULT'
  | 'JOKER_XMULT'
  | 'JOKER_MESSAGE'
  | 'FINAL_BURST';

export type VfxEffectType =
  | 'chips_pulse'
  | 'bonus_prism'
  | 'mult_flame'
  | 'glass_crystal'
  | 'steel_clang'
  | 'lucky_jackpot'
  | 'stone_slam'
  | 'foil_flash'
  | 'holo_rainbow'
  | 'poly_prism'
  | 'gold_shower'
  | 'retrigger_echo'
  | 'xmult_slam'
  | 'growth_level'
  | 'debuff_glitch'
  | 'shatter_glass'
  | 'final_clash';

export interface ScoreStepEvent {
  id: string;
  type: ScoreEventType;
  targetUid?: string;
  secondaryTargetUid?: string;
  vfx?: VfxEffectType;
  chipsDelta?: number;
  multDelta?: number;
  xMultFactor?: number;
  moneyDelta?: number;
  currentChips: number;
  currentMult: number;
  handScore?: number;
  label: string;
  tone: 'chips' | 'mult' | 'xmult' | 'money' | 'neutral' | 'danger';
}

export type GamePhase =
  | 'TITLE'
  | 'BLIND_SELECT'
  | 'PLAYING'
  | 'SCORING'
  | 'ROUND_CLEAR'
  | 'SHOP'
  | 'PACK_OPEN'
  | 'VICTORY'
  | 'GAME_OVER';

export interface RoundSettlementBreakdown {
  blindName: string;
  blindReward: number;
  handsRemaining: number;
  handsBonus: number;
  interest: number;
  jokerMoney: number;
  goldCardsMoney: number;
  blueSealPlanets: string[];
  totalEarned: number;
}

export interface RunStats {
  bestHandScore: number;
  handsPlayed: number;
  cardsDiscarded: number;
  highestAnte: number;
  jokersBought: number;
}
