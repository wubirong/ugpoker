import { ALL_CONSUMABLES, PLANET_CARDS, TAROT_CARDS } from '../data/consumables';
import { getJokersByRarity, JOKER_REGISTRY } from '../data/jokers';
import { POKER_HAND_LIST, POKER_HANDS } from '../data/pokerHands';
import {
  CardInstance,
  ConsumableInstance,
  Edition,
  JokerInstance,
  PokerHandId,
  PokerHandProgress,
  Rank,
} from '../types/game';
import { createConsumableInstance, createJokerInstance, pickRandomJokerDefId } from './shopAndDeck';

export interface ConsumableExecutionContext {
  defId: string;
  selectedCards: CardInstance[];
  hand: CardInstance[];
  deck: CardInstance[];
  jokers: JokerInstance[];
  maxJokerSlots: number;
  consumables: ConsumableInstance[];
  maxConsumableSlots: number;
  money: number;
  handSize: number;
  handStats: Record<PokerHandId, PokerHandProgress>;
  lastUsedTarotOrPlanetId: string | null;
}

export interface ConsumableExecutionResult {
  ok: boolean;
  error?: string;
  toast: string;
  hand: CardInstance[];
  deck: CardInstance[];
  jokers: JokerInstance[];
  consumables: ConsumableInstance[];
  money: number;
  handSize: number;
  handStats: Record<PokerHandId, PokerHandProgress>;
  lastUsedTarotOrPlanetId: string | null;
  playCoin?: boolean;
  playLevelUp?: boolean;
}

export function executeConsumable(ctx: ConsumableExecutionContext): ConsumableExecutionResult {
  const def = ALL_CONSUMABLES[ctx.defId];
  if (!def) {
    return { ...ctx, ok: false, error: '未知消耗牌', toast: '无法识别该消耗牌' };
  }

  const selCount = ctx.selectedCards.length;
  if (def.minSelect && selCount < def.minSelect) {
    return {
      ...ctx,
      ok: false,
      error: `请先在手牌中选中至少 ${def.minSelect} 张牌`,
      toast: `请先选中 ${def.minSelect}${def.maxSelect && def.maxSelect > def.minSelect ? `~${def.maxSelect}` : ''} 张手牌`,
    };
  }
  if (def.maxSelect && selCount > def.maxSelect) {
    return {
      ...ctx,
      ok: false,
      error: `最多只能选中 ${def.maxSelect} 张手牌`,
      toast: `最多只能选中 ${def.maxSelect} 张手牌`,
    };
  }

  let hand = [...ctx.hand];
  let deck = [...ctx.deck];
  let jokers = ctx.jokers.map((j) => ({ ...j, state: { ...j.state } }));
  const consumables = [...ctx.consumables];
  let money = ctx.money;
  let handSize = ctx.handSize;
  const handStats = { ...ctx.handStats };
  let lastUsedTarotOrPlanetId = ctx.lastUsedTarotOrPlanetId;

  const selectedUids = new Set(ctx.selectedCards.map((c) => c.uid));
  const updateCardByUid = (uid: string, updater: (c: CardInstance) => CardInstance) => {
    hand = hand.map((c) => (c.uid === uid ? updater(c) : c));
    deck = deck.map((c) => (c.uid === uid ? updater(c) : c));
  };

  // Planet Card
  if (def.type === 'planet' && def.handId) {
    const prev = handStats[def.handId];
    handStats[def.handId] = { ...prev, level: prev.level + 1 };
    lastUsedTarotOrPlanetId = def.id;

    // Trigger Constellation scaling (+0.1 xMult per planet used)
    for (const j of jokers) {
      if (j.defId === 'constellation') {
        j.state.xMultBonus = Number(((j.state.xMultBonus ?? 0) + 0.1).toFixed(2));
      }
    }

    return {
      ok: true,
      toast: `${def.name} 升星！「${POKER_HANDS[def.handId].name}」升至 Lv.${handStats[def.handId].level}`,
      hand,
      deck,
      jokers,
      consumables,
      money,
      handSize,
      handStats,
      lastUsedTarotOrPlanetId,
      playLevelUp: true,
    };
  }

  // Tarot Cards
  if (def.type === 'tarot') {
    const setEnhancement = (enh: CardInstance['enhancement'], label: string) => {
      selectedUids.forEach((uid) => updateCardByUid(uid, (c) => ({ ...c, enhancement: enh })));
      lastUsedTarotOrPlanetId = def.id;
      return {
        ok: true,
        toast: `「${def.name}」生效：已将 ${selectedUids.size} 张牌转化为${label}`,
        hand,
        deck,
        jokers,
        consumables,
        money,
        handSize,
        handStats,
        lastUsedTarotOrPlanetId,
      };
    };

    const setSuit = (suit: CardInstance['suit'], label: string) => {
      selectedUids.forEach((uid) => updateCardByUid(uid, (c) => ({ ...c, suit })));
      lastUsedTarotOrPlanetId = def.id;
      return {
        ok: true,
        toast: `「${def.name}」生效：已将 ${selectedUids.size} 张牌转为${label}`,
        hand,
        deck,
        jokers,
        consumables,
        money,
        handSize,
        handStats,
        lastUsedTarotOrPlanetId,
      };
    };

    switch (def.id) {
      case 'tarot_magician':
        return setEnhancement('lucky', '幸运牌');
      case 'tarot_empress':
        return setEnhancement('mult', '倍率牌');
      case 'tarot_hierophant':
        return setEnhancement('bonus', '奖励牌');
      case 'tarot_lovers':
        return setEnhancement('wild', '万能牌');
      case 'tarot_chariot':
        return setEnhancement('steel', '钢铁牌');
      case 'tarot_justice':
        return setEnhancement('glass', '玻璃牌');
      case 'tarot_devil':
        return setEnhancement('gold', '黄金牌');
      case 'tarot_tower':
        return setEnhancement('stone', '石头牌');
      case 'tarot_star':
        return setSuit('diamonds', '方片');
      case 'tarot_moon':
        return setSuit('clubs', '梅花');
      case 'tarot_sun':
        return setSuit('hearts', '红桃');
      case 'tarot_world':
        return setSuit('spades', '黑桃');
      case 'tarot_strength':
        selectedUids.forEach((uid) =>
          updateCardByUid(uid, (c) => ({
            ...c,
            rank: (c.rank === 14 ? 2 : c.rank + 1) as Rank,
          }))
        );
        lastUsedTarotOrPlanetId = def.id;
        return {
          ok: true,
          toast: `「力量」生效：${selectedUids.size} 张手牌点数 +1`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      case 'tarot_hanged_man':
        hand = hand.filter((c) => !selectedUids.has(c.uid));
        deck = deck.filter((c) => !selectedUids.has(c.uid));
        lastUsedTarotOrPlanetId = def.id;
        return {
          ok: true,
          toast: `「倒吊人」生效：已永久摧毁 ${selectedUids.size} 张扑克牌`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      case 'tarot_death': {
        const ordered = hand.filter((c) => selectedUids.has(c.uid));
        if (ordered.length !== 2) {
          return { ...ctx, ok: false, toast: '「死神」需要恰好选中 2 张手牌' };
        }
        const [leftCard, rightCard] = ordered;
        updateCardByUid(leftCard.uid, (c) => ({
          ...rightCard,
          uid: c.uid,
        }));
        lastUsedTarotOrPlanetId = def.id;
        return {
          ok: true,
          toast: '「死神」生效：左侧卡牌已完美复刻右侧卡牌',
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      }
      case 'tarot_hermit': {
        const gain = Math.min(20, Math.max(0, money));
        money += gain;
        lastUsedTarotOrPlanetId = def.id;
        return {
          ok: true,
          toast: `「隐士」生效：资金翻倍，额外获得 $${gain}`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
          playCoin: true,
        };
      }
      case 'tarot_temperance': {
        const totalSell = jokers.reduce((acc, j) => acc + j.sellPrice, 0);
        const gain = Math.min(50, totalSell);
        money += gain;
        lastUsedTarotOrPlanetId = def.id;
        return {
          ok: true,
          toast: `「节制」生效：获得小丑卖出总值 $${gain}`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
          playCoin: true,
        };
      }
      case 'tarot_wheel': {
        const baseJokers = jokers.filter((j) => j.edition === 'base');
        lastUsedTarotOrPlanetId = def.id;
        if (baseJokers.length === 0) {
          return {
            ok: true,
            toast: '「命运之轮」转动，但场上没有可附魔的基础版小丑牌',
            hand,
            deck,
            jokers,
            consumables,
            money,
            handSize,
            handStats,
            lastUsedTarotOrPlanetId,
          };
        }
        if (Math.random() < 0.25) {
          const target = baseJokers[Math.floor(Math.random() * baseJokers.length)];
          const eds: Edition[] = ['foil', 'holographic', 'polychrome'];
          const ed = eds[Math.floor(Math.random() * eds.length)];
          jokers = jokers.map((j) => (j.uid === target.uid ? { ...j, edition: ed } : j));
          const edLabel = ed === 'foil' ? '闪箔' : ed === 'holographic' ? '全息' : '多彩';
          return {
            ok: true,
            toast: `命运之轮命中！「${JOKER_REGISTRY[target.defId].name}」变为${edLabel}版本！`,
            hand,
            deck,
            jokers,
            consumables,
            money,
            handSize,
            handStats,
            lastUsedTarotOrPlanetId,
            playLevelUp: true,
          };
        }
        return {
          ok: true,
          toast: '「命运之轮」转动：未命中（Nope!）',
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      }
      case 'tarot_fool': {
        if (!lastUsedTarotOrPlanetId || lastUsedTarotOrPlanetId === 'tarot_fool') {
          return { ...ctx, ok: false, toast: '本局尚无可复制的塔罗或星球牌' };
        }
        if (consumables.length >= ctx.maxConsumableSlots) {
          return { ...ctx, ok: false, toast: '消耗牌槽位已满' };
        }
        consumables.push(createConsumableInstance(lastUsedTarotOrPlanetId));
        return {
          ok: true,
          toast: `「愚者」生成了「${ALL_CONSUMABLES[lastUsedTarotOrPlanetId].name}」`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      }
      case 'tarot_priestess': {
        let added = 0;
        while (consumables.length < ctx.maxConsumableSlots && added < 2) {
          const p = PLANET_CARDS[Math.floor(Math.random() * PLANET_CARDS.length)];
          consumables.push(createConsumableInstance(p.id));
          added++;
        }
        lastUsedTarotOrPlanetId = def.id;
        return {
          ok: true,
          toast: added > 0 ? `「女祭司」生成了 ${added} 张星球牌` : '消耗牌槽位已满，未能生成星球牌',
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      }
      case 'tarot_emperor': {
        let added = 0;
        while (consumables.length < ctx.maxConsumableSlots && added < 2) {
          const t = TAROT_CARDS[Math.floor(Math.random() * TAROT_CARDS.length)];
          consumables.push(createConsumableInstance(t.id));
          added++;
        }
        lastUsedTarotOrPlanetId = def.id;
        return {
          ok: true,
          toast: added > 0 ? `「皇帝」生成了 ${added} 张塔罗牌` : '消耗牌槽位已满，未能生成塔罗牌',
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      }
      case 'tarot_judgement': {
        if (jokers.length >= ctx.maxJokerSlots) {
          return { ...ctx, ok: false, toast: '小丑牌槽位已满，无法召唤新小丑' };
        }
        const defId = pickRandomJokerDefId(jokers.map((j) => j.defId));
        const newJ = createJokerInstance(defId);
        jokers.push(newJ);
        lastUsedTarotOrPlanetId = def.id;
        return {
          ok: true,
          toast: `「审判」召唤了「${JOKER_REGISTRY[defId].name}」`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      }
    }
  }

  // Spectral Cards
  if (def.type === 'spectral') {
    switch (def.id) {
      case 'spectral_aura': {
        const eds: Edition[] = ['foil', 'holographic', 'polychrome'];
        const ed = eds[Math.floor(Math.random() * eds.length)];
        selectedUids.forEach((uid) => updateCardByUid(uid, (c) => ({ ...c, edition: ed })));
        const edLabel = ed === 'foil' ? '闪箔' : ed === 'holographic' ? '全息' : '多彩';
        return {
          ok: true,
          toast: `「灵光」赋予选中牌「${edLabel}」版本！`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
          playLevelUp: true,
        };
      }
      case 'spectral_deja_vu':
        selectedUids.forEach((uid) => updateCardByUid(uid, (c) => ({ ...c, seal: 'red' })));
        return { ok: true, toast: '已加盖「红色蜡封」', hand, deck, jokers, consumables, money, handSize, handStats, lastUsedTarotOrPlanetId };
      case 'spectral_talisman':
        selectedUids.forEach((uid) => updateCardByUid(uid, (c) => ({ ...c, seal: 'gold' })));
        return { ok: true, toast: '已加盖「金色蜡封」', hand, deck, jokers, consumables, money, handSize, handStats, lastUsedTarotOrPlanetId };
      case 'spectral_trance':
        selectedUids.forEach((uid) => updateCardByUid(uid, (c) => ({ ...c, seal: 'blue' })));
        return { ok: true, toast: '已加盖「蓝色蜡封」', hand, deck, jokers, consumables, money, handSize, handStats, lastUsedTarotOrPlanetId };
      case 'spectral_medium':
        selectedUids.forEach((uid) => updateCardByUid(uid, (c) => ({ ...c, seal: 'purple' })));
        return { ok: true, toast: '已加盖「紫色蜡封」', hand, deck, jokers, consumables, money, handSize, handStats, lastUsedTarotOrPlanetId };
      case 'spectral_immolate': {
        const toDestroy = [...hand].sort(() => Math.random() - 0.5).slice(0, Math.min(5, hand.length));
        const destroySet = new Set(toDestroy.map((c) => c.uid));
        hand = hand.filter((c) => !destroySet.has(c.uid));
        deck = deck.filter((c) => !destroySet.has(c.uid));
        money += 20;
        return {
          ok: true,
          toast: `「火祭」摧毁了 ${destroySet.size} 张牌，立即获得 $20！`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
          playCoin: true,
        };
      }
      case 'spectral_ectoplasm': {
        const candidates = jokers.filter((j) => j.edition === 'base');
        if (candidates.length === 0) {
          return { ...ctx, ok: false, toast: '场上没有基础版小丑牌可转化为负片' };
        }
        if (handSize <= 3) {
          return { ...ctx, ok: false, toast: '手牌上限过低，无法继续施放灵质' };
        }
        const target = candidates[Math.floor(Math.random() * candidates.length)];
        jokers = jokers.map((j) => (j.uid === target.uid ? { ...j, edition: 'negative' } : j));
        handSize -= 1;
        return {
          ok: true,
          toast: `「灵质」生效：「${JOKER_REGISTRY[target.defId].name}」变为负片版（小丑槽位+1，手牌上限-1）`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
          playLevelUp: true,
        };
      }
      case 'spectral_ankh': {
        if (jokers.length === 0) {
          return { ...ctx, ok: false, toast: '场上没有可复制的小丑牌' };
        }
        const chosen = jokers[Math.floor(Math.random() * jokers.length)];
        const clone = createJokerInstance(chosen.defId, chosen.edition === 'negative' ? 'base' : chosen.edition, chosen.buyPrice);
        clone.state = { ...chosen.state };
        jokers = [chosen, clone];
        return {
          ok: true,
          toast: `「生命十字」复制了「${JOKER_REGISTRY[chosen.defId].name}」并摧毁其余小丑！`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
        };
      }
      case 'spectral_black_hole': {
        for (const h of POKER_HAND_LIST) {
          handStats[h.id] = { ...handStats[h.id], level: handStats[h.id].level + 1 };
        }
        return {
          ok: true,
          toast: '「黑洞」降临：全 12 种扑克牌型等级全部 +1！',
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
          playLevelUp: true,
        };
      }
      case 'spectral_soul': {
        if (jokers.length >= ctx.maxJokerSlots) {
          return { ...ctx, ok: false, toast: '小丑牌槽位已满，无法容纳传说小丑' };
        }
        const legendaries = getJokersByRarity('legendary');
        const chosen = legendaries[Math.floor(Math.random() * legendaries.length)];
        jokers.push(createJokerInstance(chosen.id));
        return {
          ok: true,
          toast: `「灵魂」共鸣！传说级小丑「${chosen.name}」加入战局！`,
          hand,
          deck,
          jokers,
          consumables,
          money,
          handSize,
          handStats,
          lastUsedTarotOrPlanetId,
          playLevelUp: true,
        };
      }
    }
  }

  return { ...ctx, ok: false, toast: '该消耗牌暂时无法在此场景使用' };
}
