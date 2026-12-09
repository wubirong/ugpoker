import { BlindDef, BossEffectId, BoosterPackDef, SkipTagDef, VoucherDef } from '../types/game';

export const INITIAL_RUN_CONFIG = {
  startingMoney: 4,
  baseHands: 4,
  baseDiscards: 3,
  baseHandSize: 8,
  baseJokerSlots: 5,
  baseConsumableSlots: 2,
  baseInterestCap: 5, // $25 max for full $5 interest
  baseShopCardSlots: 2,
  baseShopPackSlots: 2,
  baseShopVoucherSlots: 1,
  baseRerollCost: 5,
  targetWinAnte: 8,
};

export const SHOP_SLOT_WEIGHTS = {
  joker: 20, // 71.4%
  tarot: 4,  // 14.3%
  planet: 4, // 14.3%
};

export const JOKER_RARITY_WEIGHTS = {
  common: 0.7,
  uncommon: 0.25,
  rare: 0.05,
};

// Reference Ante base curve (Ante 1..8 match exact prompt numbers: 300/450/600, 800/1200/1600 ... 50000/75000/100000)
const ANTE_BASE_SCORES: Record<number, number> = {
  1: 300,
  2: 800,
  3: 2000,
  4: 5000,
  5: 11000,
  6: 20000,
  7: 35000,
  8: 50000,
};

export function getAnteBaseTarget(ante: number): number {
  if (ante <= 8 && ANTE_BASE_SCORES[ante]) {
    return ANTE_BASE_SCORES[ante];
  }
  // Endless exponential scaling beyond Ante 8
  const over = ante - 8;
  return Math.round(50000 * Math.pow(2.45, over) * (1 + over * 0.22));
}

export interface BossBlindTemplate {
  effectId: BossEffectId;
  name: string;
  description: string;
  multiplier: number;
}

export const BOSS_BLIND_TEMPLATES: BossBlindTemplate[] = [
  {
    effectId: 'club_debuff',
    name: '梅花死结',
    description: '所有梅花扑克牌被削弱，计分时无效',
    multiplier: 2,
  },
  {
    effectId: 'spade_debuff',
    name: '黑桃矛刺',
    description: '所有黑桃扑克牌被削弱，计分时无效',
    multiplier: 2,
  },
  {
    effectId: 'heart_debuff',
    name: '红桃心锁',
    description: '所有红桃扑克牌被削弱，计分时无效',
    multiplier: 2,
  },
  {
    effectId: 'diamond_debuff',
    name: '方片迷窗',
    description: '所有方片扑克牌被削弱，计分时无效',
    multiplier: 2,
  },
  {
    effectId: 'face_debuff',
    name: '无面植物',
    description: '所有 J / Q / K 人头牌被削弱，计分时无效',
    multiplier: 2,
  },
  {
    effectId: 'must_play_five',
    name: '通灵严律',
    description: '每次出牌必须恰好选择 5 张牌',
    multiplier: 2,
  },
  {
    effectId: 'minus_one_hand',
    name: '铁砧重压',
    description: '本盲注起始出牌次数 -1',
    multiplier: 2,
  },
  {
    effectId: 'extra_large',
    name: '紫罗兰巨壁',
    description: '超大目标分数（底注基准的 4 倍）',
    multiplier: 4,
  },
];

export function generateAnteBlinds(ante: number, seedOffset = 0): BlindDef[] {
  const base = getAnteBaseTarget(ante);
  const bossPool =
    ante === 8
      ? BOSS_BLIND_TEMPLATES.filter((b) => b.effectId === 'extra_large' || b.effectId === 'face_debuff')
      : BOSS_BLIND_TEMPLATES.filter((b) => b.effectId !== 'extra_large');
  const bossTpl = bossPool[(ante + seedOffset) % bossPool.length];

  return [
    {
      type: 'small',
      name: '小盲注',
      ante,
      targetScore: base,
      reward: 3,
      bossEffectId: 'none',
    },
    {
      type: 'big',
      name: '大盲注',
      ante,
      targetScore: Math.round(base * 1.5),
      reward: 4,
      bossEffectId: 'none',
    },
    {
      type: 'boss',
      name: `Boss · ${bossTpl.name}`,
      ante,
      targetScore: Math.round(base * bossTpl.multiplier),
      reward: 5,
      bossEffectId: bossTpl.effectId,
      bossDescription: bossTpl.description,
    },
  ];
}

export const SKIP_TAGS: SkipTagDef[] = [
  {
    id: 'tag_investment',
    name: '投资标签',
    description: '击败下一个 Boss 盲注后额外获得 $15',
  },
  {
    id: 'tag_economy',
    name: '经济标签',
    description: '立即使当前资金翻倍（最高额外获得 $30）',
  },
  {
    id: 'tag_uncommon',
    name: '罕见标签',
    description: '商店立即额外上架 1 张免费罕见小丑牌',
  },
  {
    id: 'tag_rare',
    name: '稀有标签',
    description: '商店立即额外上架 1 张免费稀有小丑牌',
  },
  {
    id: 'tag_orbital',
    name: '轨道标签',
    description: '立即将 1 种随机牌型提升 3 级',
  },
  {
    id: 'tag_charm',
    name: '秘术标签',
    description: '立即赠送 1 包免费超级秘术补充包',
  },
];

// 5 categories × 3 tiers = 15 Booster Packs
export const BOOSTER_PACKS: BoosterPackDef[] = [
  // Arcana (Tarot)
  {
    id: 'arcana_normal',
    name: '秘术补充包',
    category: 'arcana',
    tier: 'normal',
    cost: 4,
    totalOptions: 3,
    pickCount: 1,
    description: '从 3 张塔罗牌中选择 1 张立即使用',
  },
  {
    id: 'arcana_jumbo',
    name: '巨型秘术包',
    category: 'arcana',
    tier: 'jumbo',
    cost: 6,
    totalOptions: 5,
    pickCount: 1,
    description: '从 5 张塔罗牌中选择 1 张立即使用',
  },
  {
    id: 'arcana_mega',
    name: '超级秘术包',
    category: 'arcana',
    tier: 'mega',
    cost: 8,
    totalOptions: 5,
    pickCount: 2,
    description: '从 5 张塔罗牌中选择 2 张立即使用',
  },
  // Celestial (Planet)
  {
    id: 'celestial_normal',
    name: '天体补充包',
    category: 'celestial',
    tier: 'normal',
    cost: 4,
    totalOptions: 3,
    pickCount: 1,
    description: '从 3 张星球牌中选择 1 张升级对应牌型',
  },
  {
    id: 'celestial_jumbo',
    name: '巨型天体包',
    category: 'celestial',
    tier: 'jumbo',
    cost: 6,
    totalOptions: 5,
    pickCount: 1,
    description: '从 5 张星球牌中选择 1 张升级对应牌型',
  },
  {
    id: 'celestial_mega',
    name: '超级天体包',
    category: 'celestial',
    tier: 'mega',
    cost: 8,
    totalOptions: 5,
    pickCount: 2,
    description: '从 5 张星球牌中选择 2 张升级对应牌型',
  },
  // Standard (Playing Cards)
  {
    id: 'standard_normal',
    name: '标准补充包',
    category: 'standard',
    tier: 'normal',
    cost: 4,
    totalOptions: 3,
    pickCount: 1,
    description: '从 3 张随机扑克牌中选择 1 张加入牌组',
  },
  {
    id: 'standard_jumbo',
    name: '巨型标准包',
    category: 'standard',
    tier: 'jumbo',
    cost: 6,
    totalOptions: 5,
    pickCount: 1,
    description: '从 5 张随机扑克牌中选择 1 张加入牌组',
  },
  {
    id: 'standard_mega',
    name: '超级标准包',
    category: 'standard',
    tier: 'mega',
    cost: 8,
    totalOptions: 5,
    pickCount: 2,
    description: '从 5 张随机扑克牌中选择 2 张加入牌组',
  },
  // Buffoon (Jokers)
  {
    id: 'buffoon_normal',
    name: '小丑补充包',
    category: 'buffoon',
    tier: 'normal',
    cost: 4,
    totalOptions: 2,
    pickCount: 1,
    description: '从 2 张小丑牌中选择 1 张放入槽位',
  },
  {
    id: 'buffoon_jumbo',
    name: '巨型小丑包',
    category: 'buffoon',
    tier: 'jumbo',
    cost: 6,
    totalOptions: 4,
    pickCount: 1,
    description: '从 4 张小丑牌中选择 1 张放入槽位',
  },
  {
    id: 'buffoon_mega',
    name: '超级小丑包',
    category: 'buffoon',
    tier: 'mega',
    cost: 8,
    totalOptions: 4,
    pickCount: 2,
    description: '从 4 张小丑牌中选择 2 张放入槽位',
  },
  // Spectral
  {
    id: 'spectral_normal',
    name: '幻灵补充包',
    category: 'spectral',
    tier: 'normal',
    cost: 4,
    totalOptions: 2,
    pickCount: 1,
    description: '从 2 张幻灵牌中选择 1 张立即施放',
  },
  {
    id: 'spectral_jumbo',
    name: '巨型幻灵包',
    category: 'spectral',
    tier: 'jumbo',
    cost: 6,
    totalOptions: 4,
    pickCount: 1,
    description: '从 4 张幻灵牌中选择 1 张立即施放',
  },
  {
    id: 'spectral_mega',
    name: '超级幻灵包',
    category: 'spectral',
    tier: 'mega',
    cost: 8,
    totalOptions: 4,
    pickCount: 2,
    description: '从 4 张幻灵牌中选择 2 张立即施放',
  },
];

// 16 pairs = 32 Vouchers (Base + Tier 2 upgrade)
export const VOUCHERS: VoucherDef[] = [
  { id: 'overstock', name: '过剩存货', tier: 1, cost: 10, description: '商店单卡槽位 +1' },
  { id: 'overstock_plus', name: '过剩存货+', tier: 2, requiresId: 'overstock', cost: 10, description: '商店单卡槽位再 +1' },

  { id: 'clearance_sale', name: '清仓大甩卖', tier: 1, cost: 10, description: '所有商店卡牌与卡包售价打 75 折' },
  { id: 'liquidation', name: '全面清算', tier: 2, requiresId: 'clearance_sale', cost: 10, description: '所有商店卡牌与卡包售价打 5 折' },

  { id: 'hone', name: '磨砺', tier: 1, cost: 10, description: '闪箔、全息与多彩版本出现概率翻倍' },
  { id: 'glow_up', name: '霓虹焕彩', tier: 2, requiresId: 'hone', cost: 10, description: '闪箔、全息与多彩版本出现概率提升至 4 倍' },

  { id: 'reroll_surplus', name: '刷新优惠', tier: 1, cost: 10, description: '商店刷新基础费用 -$2' },
  { id: 'reroll_glut', name: '无限刷新', tier: 2, requiresId: 'reroll_surplus', cost: 10, description: '商店刷新基础费用再 -$2' },

  { id: 'crystal_ball', name: '水晶球', tier: 1, cost: 10, description: '消耗牌槽位上限 +1' },
  { id: 'omen_globe', name: '预兆天球', tier: 2, requiresId: 'crystal_ball', cost: 10, description: '秘术补充包中有概率刷出幻灵牌' },

  { id: 'telescope', name: '望远镜', tier: 1, cost: 10, description: '天体补充包必定包含你最常打出的牌型星球牌' },
  { id: 'observatory', name: '天文台', tier: 2, requiresId: 'telescope', cost: 10, description: '消耗牌槽位中的星球牌对应牌型计分时提供 ×1.5 倍率' },

  { id: 'grabber', name: '抓手', tier: 1, cost: 10, description: '每回合永久出牌次数 +1' },
  { id: 'nacho_tong', name: '延长夹', tier: 2, requiresId: 'grabber', cost: 10, description: '每回合永久出牌次数再 +1' },

  { id: 'wasteful', name: '慷慨弃牌', tier: 1, cost: 10, description: '每回合永久弃牌次数 +1' },
  { id: 'recyclomancy', name: '循环利用', tier: 2, requiresId: 'wasteful', cost: 10, description: '每回合永久弃牌次数再 +1' },

  { id: 'tarot_merchant', name: '塔罗商人', tier: 1, cost: 10, description: '商店塔罗牌出现权重提升至 2 倍' },
  { id: 'tarot_tycoon', name: '塔罗大亨', tier: 2, requiresId: 'tarot_merchant', cost: 10, description: '商店塔罗牌出现权重提升至 4 倍' },

  { id: 'planet_merchant', name: '星球商人', tier: 1, cost: 10, description: '商店星球牌出现权重提升至 2 倍' },
  { id: 'planet_tycoon', name: '星球大亨', tier: 2, requiresId: 'planet_merchant', cost: 10, description: '商店星球牌出现权重提升至 4 倍' },

  { id: 'seed_money', name: '种子基金', tier: 1, cost: 10, description: '每回合利息上限提升至 $10' },
  { id: 'money_tree', name: '摇钱树', tier: 2, requiresId: 'seed_money', cost: 10, description: '每回合利息上限提升至 $20' },

  { id: 'blank', name: '空白优惠券', tier: 1, cost: 10, description: '看似毫无作用，却潜藏深意' },
  { id: 'antimatter', name: '反物质', tier: 2, requiresId: 'blank', cost: 10, description: '小丑牌槽位上限 +1' },

  { id: 'magic_trick', name: '魔术戏法', tier: 1, cost: 10, description: '商店有概率直接售卖常规扑克牌' },
  { id: 'illusion', name: '幻象大师', tier: 2, requiresId: 'magic_trick', cost: 10, description: '商店售卖的扑克牌可携带增强、版本或蜡封' },

  { id: 'hieroglyph', name: '象形文字', tier: 1, cost: 10, description: '当前底注 -1，每回合出牌次数 -1' },
  { id: 'petroglyph', name: '岩画', tier: 2, requiresId: 'hieroglyph', cost: 10, description: '当前底注再 -1，每回合弃牌次数 -1' },

  { id: 'directors_cut', name: '导演剪辑', tier: 1, cost: 10, description: '允许在盲注界面花费 $10 重抽当前 Boss 盲注' },
  { id: 'retcon', name: '追溯改写', tier: 2, requiresId: 'directors_cut', cost: 10, description: '每回合可无限次花费 $10 重抽 Boss 盲注' },

  { id: 'paint_brush', name: '画笔', tier: 1, cost: 10, description: '手牌上限 +1' },
  { id: 'palette', name: '调色板', tier: 2, requiresId: 'paint_brush', cost: 10, description: '手牌上限再 +1' },
];

export function calcSellPrice(buyPrice: number): number {
  return Math.max(1, Math.floor(buyPrice / 2));
}

export function formatScore(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  if (Math.abs(value) >= 1e11) {
    return value.toExponential(2).replace('+', '');
  }
  return Math.round(value).toLocaleString('en-US');
}
