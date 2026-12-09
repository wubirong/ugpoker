import { ConsumableDef } from '../types/game';
import { POKER_HAND_LIST } from './pokerHands';

export const PLANET_CARDS: ConsumableDef[] = POKER_HAND_LIST.map((hand) => ({
  id: hand.planetId,
  name: hand.planetName,
  type: 'planet',
  cost: 3,
  handId: hand.id,
  description: `提升「${hand.name}」等级 +1（+${hand.levelChips} 筹码，+${hand.levelMult} 倍率）`,
}));

export const TAROT_CARDS: ConsumableDef[] = [
  { id: 'tarot_fool', name: '愚者', type: 'tarot', cost: 3, description: '生成 1 张本局最后使用过的塔罗牌或星球牌' },
  { id: 'tarot_magician', name: '魔术师', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 2, description: '将最多 2 张选中手牌增强为「幸运牌」' },
  { id: 'tarot_priestess', name: '女祭司', type: 'tarot', cost: 3, description: '生成最多 2 张随机星球牌（需有槽位）' },
  { id: 'tarot_empress', name: '女皇', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 2, description: '将最多 2 张选中手牌增强为「倍率牌」' },
  { id: 'tarot_emperor', name: '皇帝', type: 'tarot', cost: 3, description: '生成最多 2 张随机塔罗牌（需有槽位）' },
  { id: 'tarot_hierophant', name: '教皇', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 2, description: '将最多 2 张选中手牌增强为「奖励牌」' },
  { id: 'tarot_lovers', name: '恋人', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 1, description: '将 1 张选中手牌增强为「万能牌」' },
  { id: 'tarot_chariot', name: '战车', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 1, description: '将 1 张选中手牌增强为「钢铁牌」' },
  { id: 'tarot_justice', name: '正义', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 1, description: '将 1 张选中手牌增强为「玻璃牌」' },
  { id: 'tarot_hermit', name: '隐士', type: 'tarot', cost: 3, description: '当前资金翻倍（最多额外获得 $20）' },
  { id: 'tarot_wheel', name: '命运之轮', type: 'tarot', cost: 3, description: '25% 概率为随机 1 张小丑牌添加闪箔、全息或多彩版本' },
  { id: 'tarot_strength', name: '力量', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 2, description: '将最多 2 张选中手牌点数 +1（A 变为 2）' },
  { id: 'tarot_hanged_man', name: '倒吊人', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 2, description: '摧毁最多 2 张选中的手牌' },
  { id: 'tarot_death', name: '死神', type: 'tarot', cost: 3, minSelect: 2, maxSelect: 2, description: '选中 2 张手牌，将左侧牌完全转化为右侧牌的复制品' },
  { id: 'tarot_temperance', name: '节制', type: 'tarot', cost: 3, description: '获得当前所有持有小丑牌卖出总价的资金（上限 $50）' },
  { id: 'tarot_devil', name: '恶魔', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 1, description: '将 1 张选中手牌增强为「黄金牌」' },
  { id: 'tarot_tower', name: '高塔', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 1, description: '将 1 张选中手牌增强为「石头牌」' },
  { id: 'tarot_star', name: '星星', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 3, description: '将最多 3 张选中手牌的花色转为「方片」' },
  { id: 'tarot_moon', name: '月亮', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 3, description: '将最多 3 张选中手牌的花色转为「梅花」' },
  { id: 'tarot_sun', name: '太阳', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 3, description: '将最多 3 张选中手牌的花色转为「红桃」' },
  { id: 'tarot_judgement', name: '审判', type: 'tarot', cost: 3, description: '生成 1 张随机小丑牌（需小丑槽位有空位）' },
  { id: 'tarot_world', name: '世界', type: 'tarot', cost: 3, minSelect: 1, maxSelect: 3, description: '将最多 3 张选中手牌的花色转为「黑桃」' },
];

export const SPECTRAL_CARDS: ConsumableDef[] = [
  { id: 'spectral_aura', name: '灵光', type: 'spectral', cost: 4, minSelect: 1, maxSelect: 1, description: '为 1 张选中手牌随机添加闪箔、全息或多彩版本' },
  { id: 'spectral_immolate', name: '火祭', type: 'spectral', cost: 4, description: '随机摧毁 5 张手牌，立即获得 $20' },
  { id: 'spectral_ectoplasm', name: '灵质', type: 'spectral', cost: 4, description: '为随机 1 张小丑牌添加「负片」版本，手牌上限 -1' },
  { id: 'spectral_ankh', name: '生命十字', type: 'spectral', cost: 4, description: '复制随机 1 张小丑牌，摧毁其余所有小丑牌' },
  { id: 'spectral_deja_vu', name: '似曾相识', type: 'spectral', cost: 4, minSelect: 1, maxSelect: 1, description: '为 1 张选中手牌加盖「红色蜡封」' },
  { id: 'spectral_talisman', name: '护身符', type: 'spectral', cost: 4, minSelect: 1, maxSelect: 1, description: '为 1 张选中手牌加盖「金色蜡封」' },
  { id: 'spectral_trance', name: '恍惚', type: 'spectral', cost: 4, minSelect: 1, maxSelect: 1, description: '为 1 张选中手牌加盖「蓝色蜡封」' },
  { id: 'spectral_medium', name: '通灵', type: 'spectral', cost: 4, minSelect: 1, maxSelect: 1, description: '为 1 张选中手牌加盖「紫色蜡封」' },
  { id: 'spectral_black_hole', name: '黑洞', type: 'spectral', cost: 4, description: '将所有 12 种扑克牌型的等级全部提升 +1' },
  { id: 'spectral_soul', name: '灵魂', type: 'spectral', cost: 4, description: '召唤 1 张「传说」稀有度小丑牌（需槽位有空位）' },
];

export const ALL_CONSUMABLES: Record<string, ConsumableDef> = Object.fromEntries(
  [...PLANET_CARDS, ...TAROT_CARDS, ...SPECTRAL_CARDS].map((c) => [c.id, c])
);
