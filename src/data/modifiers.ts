import { Edition, Enhancement, Rank, Seal, Suit } from '../types/game';

export const RANK_LABELS: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

export const RANK_CHIPS: Record<Rank, number> = {
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
  10: 10,
  11: 10,
  12: 10,
  13: 10,
  14: 11,
};

export const SUIT_INFO: Record<Suit, { name: string; symbol: string; colorClass: string; badgeBg: string }> = {
  spades: {
    name: '黑桃',
    symbol: '♠',
    colorClass: 'text-slate-950',
    badgeBg: 'bg-slate-900',
  },
  hearts: {
    name: '红桃',
    symbol: '♥',
    colorClass: 'text-rose-600',
    badgeBg: 'bg-rose-600',
  },
  diamonds: {
    name: '方片',
    symbol: '♦',
    colorClass: 'text-orange-600',
    badgeBg: 'bg-orange-600',
  },
  clubs: {
    name: '梅花',
    symbol: '♣',
    colorClass: 'text-emerald-700',
    badgeBg: 'bg-emerald-700',
  },
};

export interface EnhancementDef {
  id: Enhancement;
  name: string;
  shortTag: string;
  description: string;
  chips?: number;
  mult?: number;
  xMult?: number;
  shatterChance?: number;
  heldXMult?: number;
  heldMoneyEnd?: number;
  luckyMultChance?: number;
  luckyMult?: number;
  luckyMoneyChance?: number;
  luckyMoney?: number;
}

export const ENHANCEMENTS: Record<Enhancement, EnhancementDef> = {
  none: {
    id: 'none',
    name: '普通',
    shortTag: '',
    description: '无额外增强效果',
  },
  bonus: {
    id: 'bonus',
    name: '奖励牌',
    shortTag: '+30筹',
    description: '计分时额外 +30 筹码',
    chips: 30,
  },
  mult: {
    id: 'mult',
    name: '倍率牌',
    shortTag: '+4倍',
    description: '计分时额外 +4 倍率',
    mult: 4,
  },
  wild: {
    id: 'wild',
    name: '万能牌',
    shortTag: '万能',
    description: '可视为任意花色（受所有花色 Boss 削弱影响）',
  },
  glass: {
    id: 'glass',
    name: '玻璃牌',
    shortTag: '×2倍',
    description: '计分时 ×2 倍率；计分后有 25% 概率碎裂销毁',
    xMult: 2,
    shatterChance: 0.25,
  },
  steel: {
    id: 'steel',
    name: '钢铁牌',
    shortTag: '手×1.5',
    description: '未打出、留在手牌中结算时提供 ×1.5 倍率',
    heldXMult: 1.5,
  },
  stone: {
    id: 'stone',
    name: '石头牌',
    shortTag: '+50筹',
    description: '固定 +50 筹码，无点数与花色，打出时永远参与计分',
    chips: 50,
  },
  gold: {
    id: 'gold',
    name: '黄金牌',
    shortTag: '金$3',
    description: '回合结束时若留在手牌中，获得 $3',
    heldMoneyEnd: 3,
  },
  lucky: {
    id: 'lucky',
    name: '幸运牌',
    shortTag: '幸运',
    description: '计分时 20% 概率 +20 倍率，独立 6.67% 概率获得 $20',
    luckyMultChance: 0.2,
    luckyMult: 20,
    luckyMoneyChance: 1 / 15,
    luckyMoney: 20,
  },
};

export interface EditionDef {
  id: Edition;
  name: string;
  description: string;
  shopWeightPlaying: number;
  shopWeightJoker: number;
  extraCost: number;
  chips?: number;
  mult?: number;
  xMult?: number;
  jokerSlotsBonus?: number;
}

export const EDITIONS: Record<Edition, EditionDef> = {
  base: {
    id: 'base',
    name: '基础版',
    description: '标准版本',
    shopWeightPlaying: 0.963,
    shopWeightJoker: 0.96,
    extraCost: 0,
  },
  foil: {
    id: 'foil',
    name: '闪箔',
    description: '触发时额外 +50 筹码',
    shopWeightPlaying: 0.02,
    shopWeightJoker: 0.02,
    extraCost: 2,
    chips: 50,
  },
  holographic: {
    id: 'holographic',
    name: '全息',
    description: '触发时额外 +10 倍率',
    shopWeightPlaying: 0.014,
    shopWeightJoker: 0.014,
    extraCost: 3,
    mult: 10,
  },
  polychrome: {
    id: 'polychrome',
    name: '多彩',
    description: '触发时提供 ×1.5 倍率',
    shopWeightPlaying: 0.003,
    shopWeightJoker: 0.003,
    extraCost: 5,
    xMult: 1.5,
  },
  negative: {
    id: 'negative',
    name: '负片',
    description: '小丑牌槽位上限 +1',
    shopWeightPlaying: 0,
    shopWeightJoker: 0.003,
    extraCost: 5,
    jokerSlotsBonus: 1,
  },
};

export interface SealDef {
  id: Seal;
  name: string;
  colorClass: string;
  description: string;
}

export const SEALS: Record<Seal, SealDef> = {
  none: {
    id: 'none',
    name: '无蜡封',
    colorClass: '',
    description: '',
  },
  red: {
    id: 'red',
    name: '红色蜡封',
    colorClass: 'bg-rose-500 border-rose-200',
    description: '该牌计分或手牌留存效果额外重触发 1 次',
  },
  gold: {
    id: 'gold',
    name: '金色蜡封',
    colorClass: 'bg-amber-400 border-amber-100',
    description: '计分时直接获得 $3',
  },
  blue: {
    id: 'blue',
    name: '蓝色蜡封',
    colorClass: 'bg-cyan-500 border-cyan-100',
    description: '回合结束时留在手牌中，生成 1 张本局最后一手牌型的星球牌',
  },
  purple: {
    id: 'purple',
    name: '紫色蜡封',
    colorClass: 'bg-purple-500 border-purple-200',
    description: '被弃掉时生成 1 张随机塔罗牌',
  },
};

export function rollShopEdition(allowNegative: boolean): Edition {
  const r = Math.random();
  if (allowNegative && r < 0.003) return 'negative';
  const offset = allowNegative ? 0.003 : 0;
  if (r < offset + 0.003) return 'polychrome';
  if (r < offset + 0.003 + 0.014) return 'holographic';
  if (r < offset + 0.003 + 0.014 + 0.02) return 'foil';
  return 'base';
}
