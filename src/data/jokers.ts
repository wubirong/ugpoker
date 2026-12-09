import { JokerDef, JokerRarity } from '../types/game';

/**
 * Batch 1: 25 iconic Jokers covering all 6 core archetypes
 * (+Chips, +Mult, ×Mult, Retrigger, Economy/Survival, Rule-Breaking)
 * and all 4 rarities (Common, Uncommon, Rare, Legendary).
 * Extensible via `registerJokers()` for Batches 2..6 (remaining 125 Jokers).
 */
export const BATCH_1_JOKERS: JokerDef[] = [
  // ================= +CHIPS (4) =================
  {
    id: 'sly_joker',
    name: '狡猾小丑',
    rarity: 'common',
    category: 'chips',
    baseCost: 3,
    description: '如果打出的牌型包含「对子」，+50 筹码',
    onJokerScored: ({ containedHands }) =>
      containedHands.includes('pair') ? { chips: 50, message: '+50 筹码' } : null,
  },
  {
    id: 'banner',
    name: '胜利旗帜',
    rarity: 'common',
    category: 'chips',
    baseCost: 5,
    description: '每剩余 1 次弃牌机会，+30 筹码',
    getDynamicDesc: () => '每剩余 1 次弃牌机会，+30 筹码',
    onJokerScored: ({ discardsLeft }) =>
      discardsLeft > 0 ? { chips: discardsLeft * 30, message: `+${discardsLeft * 30} 筹码` } : null,
  },
  {
    id: 'hiker',
    name: '远足者',
    rarity: 'uncommon',
    category: 'chips',
    baseCost: 5,
    description: '每张参与计分的扑克牌永久获得 +5 筹码',
    onCardScored: ({ card }) => {
      if (!card) return null;
      card.bonusChips += 5;
      return { chips: 0, message: '永久+5筹' };
    },
  },
  {
    id: 'bull',
    name: '狂怒斗牛',
    rarity: 'uncommon',
    category: 'chips',
    baseCost: 6,
    description: '当前每拥有 $1 资金，+2 筹码',
    onJokerScored: ({ money }) => {
      const val = Math.max(0, money) * 2;
      return val > 0 ? { chips: val, message: `+${val} 筹码` } : null;
    },
  },

  // ================= +MULT (6) =================
  {
    id: 'joker',
    name: '标准小丑',
    rarity: 'common',
    category: 'mult',
    baseCost: 2,
    description: '基础且可靠的 +4 倍率',
    onJokerScored: () => ({ mult: 4, message: '+4 倍率' }),
  },
  {
    id: 'greedy_joker',
    name: '贪婪小丑',
    rarity: 'common',
    category: 'mult',
    baseCost: 5,
    description: '打出的方片牌在计分时 +3 倍率',
    onCardScored: ({ card }) => {
      if (!card || card.enhancement === 'stone') return null;
      if (card.suit === 'diamonds' || card.enhancement === 'wild') {
        return { mult: 3, message: '+3 倍率' };
      }
      return null;
    },
  },
  {
    id: 'lusty_joker',
    name: '色欲小丑',
    rarity: 'common',
    category: 'mult',
    baseCost: 5,
    description: '打出的红桃牌在计分时 +3 倍率',
    onCardScored: ({ card }) => {
      if (!card || card.enhancement === 'stone') return null;
      if (card.suit === 'hearts' || card.enhancement === 'wild') {
        return { mult: 3, message: '+3 倍率' };
      }
      return null;
    },
  },
  {
    id: 'half_joker',
    name: '半张小丑',
    rarity: 'common',
    category: 'mult',
    baseCost: 5,
    description: '若一次打出的牌不超过 3 张，+20 倍率',
    onJokerScored: ({ playedCards }) =>
      playedCards.length <= 3 ? { mult: 20, message: '+20 倍率' } : null,
  },
  {
    id: 'mystic_summit',
    name: '神秘山峰',
    rarity: 'common',
    category: 'mult',
    baseCost: 5,
    description: '剩余弃牌次数为 0 时，+15 倍率',
    onJokerScored: ({ discardsLeft }) =>
      discardsLeft === 0 ? { mult: 15, message: '+15 倍率' } : null,
  },
  {
    id: 'green_joker',
    name: '绿色小丑',
    rarity: 'common',
    category: 'mult',
    baseCost: 4,
    description: '每次出牌 +1 倍率，每次弃牌 -1 倍率（下限 0）',
    getDynamicDesc: (j) => `每次出牌 +1 倍率，每次弃牌 -1 倍率（当前 +${j.state.multBonus ?? 0} 倍率）`,
    onHandPlayedPreScore: (j) => {
      j.state.multBonus = (j.state.multBonus ?? 0) + 1;
      return '升级 +1';
    },
    onDiscard: (j) => {
      const cur = j.state.multBonus ?? 0;
      if (cur > 0) {
        j.state.multBonus = cur - 1;
        return '-1 倍率';
      }
      return null;
    },
    onJokerScored: ({ joker }) => {
      const cur = joker.state.multBonus ?? 0;
      return cur > 0 ? { mult: cur, message: `+${cur} 倍率` } : null;
    },
  },

  // ================= ×MULT (6) =================
  {
    id: 'steel_joker',
    name: '钢铁小丑',
    rarity: 'uncommon',
    category: 'xmult',
    baseCost: 7,
    description: '完整牌组中每有 1 张钢铁牌，获得 +×0.2 倍率',
    onJokerScored: ({ fullDeck }) => {
      const steelCount = fullDeck.filter((c) => c.enhancement === 'steel').length;
      const x = Number((1 + steelCount * 0.2).toFixed(2));
      return x > 1 ? { xMult: x, message: `×${x}` } : null;
    },
  },
  {
    id: 'blackboard',
    name: '深邃黑板',
    rarity: 'uncommon',
    category: 'xmult',
    baseCost: 6,
    description: '若留在手牌中的牌全部为黑桃或梅花（或无手牌），×3 倍率',
    onJokerScored: ({ heldCards }) => {
      const ok = heldCards.every(
        (c) => c.enhancement === 'wild' || c.suit === 'spades' || c.suit === 'clubs'
      );
      return ok ? { xMult: 3, message: '×3 倍率' } : null;
    },
  },
  {
    id: 'constellation',
    name: '璀璨星座',
    rarity: 'uncommon',
    category: 'xmult',
    baseCost: 6,
    description: '本局每使用 1 张星球牌，获得 +×0.1 倍率',
    getDynamicDesc: (j) => {
      const cur = Number((1 + (j.state.xMultBonus ?? 0)).toFixed(2));
      return `本局每使用 1 张星球牌，获得 +×0.1 倍率（当前 ×${cur}）`;
    },
    onJokerScored: ({ joker }) => {
      const cur = Number((1 + (joker.state.xMultBonus ?? 0)).toFixed(2));
      return cur > 1 ? { xMult: cur, message: `×${cur}` } : null;
    },
  },
  {
    id: 'baron',
    name: '尊贵男爵',
    rarity: 'rare',
    category: 'xmult',
    baseCost: 8,
    description: '留在手牌中的每张 K 提供 ×1.5 倍率',
    onCardHeld: ({ card }) => {
      if (!card || card.enhancement === 'stone' || card.debuffed) return null;
      return card.rank === 13 ? { xMult: 1.5, message: '×1.5' } : null;
    },
  },
  {
    id: 'the_duo',
    name: '二重奏',
    rarity: 'rare',
    category: 'xmult',
    baseCost: 8,
    description: '如果打出的牌型包含「对子」，×2 倍率',
    onJokerScored: ({ containedHands }) =>
      containedHands.includes('pair') ? { xMult: 2, message: '×2 倍率' } : null,
  },
  {
    id: 'triboulet',
    name: '特里布莱',
    rarity: 'legendary',
    category: 'xmult',
    baseCost: 40, // Sells for $20
    description: '打出的每张 K 和 Q 在计分时提供 ×2 倍率',
    onCardScored: ({ card }) => {
      if (!card || card.enhancement === 'stone') return null;
      if (card.rank === 13 || card.rank === 12) {
        return { xMult: 2, message: '×2 倍率' };
      }
      return null;
    },
  },

  // ================= RETRIGGER (3) =================
  {
    id: 'hanging_chad',
    name: '悬垂卡片',
    rarity: 'common',
    category: 'retrigger',
    baseCost: 4,
    description: '每手牌第 1 张参与计分的扑克牌额外重触发 2 次',
    onCardRetriggerCheck: ({ isFirstScoringCard }) => (isFirstScoringCard ? 2 : 0),
  },
  {
    id: 'sock_and_buskin',
    name: '悲喜面具',
    rarity: 'uncommon',
    category: 'retrigger',
    baseCost: 6,
    description: '重新触发所有参与计分的人头牌（J / Q / K）1 次',
    onCardRetriggerCheck: ({ card }) => {
      if (!card || card.enhancement === 'stone') return 0;
      return card.rank >= 11 && card.rank <= 13 ? 1 : 0;
    },
  },
  {
    id: 'mime',
    name: '哑剧演员',
    rarity: 'uncommon',
    category: 'retrigger',
    baseCost: 5,
    description: '重新触发所有留在手牌中的牌效果 1 次',
    onHeldRetriggerCheck: () => 1,
  },

  // ================= ECONOMY & SURVIVAL (3) =================
  {
    id: 'golden_joker',
    name: '黄金小丑',
    rarity: 'common',
    category: 'economy',
    baseCost: 6,
    description: '回合结算时额外获得 $4',
    onRoundEnd: () => ({ money: 4, message: '+$4' }),
  },
  {
    id: 'rocket',
    name: '喷射火箭',
    rarity: 'uncommon',
    category: 'economy',
    baseCost: 6,
    description: '回合结束获得 $1，每击败 1 个 Boss 盲注收益永久 +$2',
    getDynamicDesc: (j) => `回合结束获得 $${1 + (j.state.moneyBonus ?? 0)}（击败 Boss 后 +$2）`,
    onRoundEnd: (j, isBoss) => {
      const reward = 1 + (j.state.moneyBonus ?? 0);
      if (isBoss) {
        j.state.moneyBonus = (j.state.moneyBonus ?? 0) + 2;
      }
      return { money: reward, message: `+$${reward}` };
    },
  },
  {
    id: 'mr_bones',
    name: '骷髅先生',
    rarity: 'uncommon',
    category: 'economy',
    baseCost: 5,
    description: '出牌用尽却未达标时，若总分达目标的 25% 以上则免死过关并自毁',
    onDefeatSave: (_j, score, target) => score >= target * 0.25,
  },

  // ================= RULE-BREAKING (3) =================
  {
    id: 'four_fingers',
    name: '四指怪手',
    rarity: 'uncommon',
    category: 'rule',
    baseCost: 7,
    description: '只需 4 张牌即可构成「同花」或「顺子」',
    ruleModifiers: { fourFingers: true },
  },
  {
    id: 'shortcut',
    name: '林间捷径',
    rarity: 'uncommon',
    category: 'rule',
    baseCost: 7,
    description: '允许「顺子」隔 1 点连接（如 10-8-6-5-3）',
    ruleModifiers: { shortcut: true },
  },
  {
    id: 'splash',
    name: '水花飞溅',
    rarity: 'common',
    category: 'rule',
    baseCost: 3,
    description: '打出的每一张扑克牌都会直接参与计分',
    ruleModifiers: { splash: true },
  },
];

export const JOKER_REGISTRY: Record<string, JokerDef> = {};

export function registerJokers(defs: JokerDef[]): void {
  for (const def of defs) {
    JOKER_REGISTRY[def.id] = def;
  }
}

// Initialize Batch 1
registerJokers(BATCH_1_JOKERS);

export function getAllJokers(): JokerDef[] {
  return Object.values(JOKER_REGISTRY);
}

export function getJokersByRarity(rarity: JokerRarity): JokerDef[] {
  return Object.values(JOKER_REGISTRY).filter((j) => j.rarity === rarity);
}

export const JOKER_RARITY_LABELS: Record<JokerRarity, { label: string; colorClass: string; borderClass: string }> = {
  common: { label: '普通', colorClass: 'text-sky-300', borderClass: 'border-sky-400/50' },
  uncommon: { label: '罕见', colorClass: 'text-emerald-300', borderClass: 'border-emerald-400/55' },
  rare: { label: '稀有', colorClass: 'text-rose-300', borderClass: 'border-rose-400/60' },
  legendary: { label: '传说', colorClass: 'text-amber-300', borderClass: 'border-amber-400/75' },
};

export const JOKER_CATEGORY_LABELS: Record<JokerDef['category'], string> = {
  chips: '筹码型',
  mult: '加算倍率',
  xmult: '乘算核心',
  retrigger: '重触发',
  economy: '经济/保命',
  rule: '改写规则',
};
