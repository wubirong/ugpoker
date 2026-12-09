import { ALL_CONSUMABLES } from '../data/consumables';
import { EDITIONS, ENHANCEMENTS, RANK_CHIPS } from '../data/modifiers';
import { getHandLevelStats } from '../data/pokerHands';
import { JOKER_REGISTRY } from '../data/jokers';
import {
  CardInstance,
  ConsumableInstance,
  JokerInstance,
  PokerHandId,
  PokerHandProgress,
  ScoreStepEvent,
  VfxEffectType,
} from '../types/game';
import { HandEvaluationResult } from './handEvaluator';

export interface RunScoringPipelineInput {
  playedCards: CardInstance[];
  heldCards: CardInstance[];
  evalResult: HandEvaluationResult;
  handStats: Record<PokerHandId, PokerHandProgress>;
  jokers: JokerInstance[];
  consumables: ConsumableInstance[];
  vouchers: string[];
  fullDeck: CardInstance[];
  discardsLeft: number;
  handsLeft: number;
  money: number;
}

export interface RunScoringPipelineOutput {
  events: ScoreStepEvent[];
  finalChips: number;
  finalMult: number;
  handScore: number;
  earnedMoney: number;
  shatteredCardUids: string[];
}

export function runScoringPipeline(input: RunScoringPipelineInput): RunScoringPipelineOutput {
  const {
    playedCards,
    heldCards,
    evalResult,
    handStats,
    jokers,
    consumables,
    vouchers,
    fullDeck,
    discardsLeft,
    handsLeft,
    money,
  } = input;

  const events: ScoreStepEvent[] = [];
  let seq = 0;
  const nextId = () => `evt_${++seq}`;

  let chips = 0;
  let mult = 0;
  let earnedMoney = 0;
  const shatteredCardUids: string[] = [];

  // Pre-score Joker updates (e.g. Green Joker +1 Mult)
  for (const joker of jokers) {
    const def = JOKER_REGISTRY[joker.defId];
    if (def?.onHandPlayedPreScore) {
      const msg = def.onHandPlayedPreScore(joker);
      if (msg) {
        events.push({
          id: nextId(),
          type: 'JOKER_MESSAGE',
          targetUid: joker.uid,
          vfx: 'growth_level',
          currentChips: chips,
          currentMult: mult,
          label: msg,
          tone: 'mult',
        });
      }
    }
  }

  // STEP 1: Hand Base Init
  const handProgress = handStats[evalResult.handId];
  const baseStats = getHandLevelStats(evalResult.handId, handProgress.level);
  chips = baseStats.chips;
  mult = baseStats.mult;

  events.push({
    id: nextId(),
    type: 'HAND_INIT',
    currentChips: chips,
    currentMult: mult,
    label: `${evalResult.handName} Lv.${handProgress.level}`,
    tone: 'neutral',
  });

  // STEP 2: Scored Cards Left-to-Right (with Retriggers)
  const { scoringCards } = evalResult;
  scoringCards.forEach((card, idx) => {
    if (card.debuffed) {
      events.push({
        id: nextId(),
        type: 'CARD_DEBUFFED',
        targetUid: card.uid,
        vfx: 'debuff_glitch',
        currentChips: chips,
        currentMult: mult,
        label: '被削弱',
        tone: 'danger',
      });
      return;
    }

    const isFirstScoringCard = idx === 0;
    const retriggerSources: { uid?: string; count: number }[] = [];
    if (card.seal === 'red') {
      retriggerSources.push({ count: 1 });
    }

    for (const joker of jokers) {
      const def = JOKER_REGISTRY[joker.defId];
      if (def?.onCardRetriggerCheck) {
        const cnt = def.onCardRetriggerCheck({
          playedCards,
          scoringCards,
          heldCards,
          handId: evalResult.handId,
          containedHands: evalResult.containedHands,
          handStats,
          fullDeck,
          discardsLeft,
          handsLeft,
          money: money + earnedMoney,
          joker,
          isFirstScoringCard,
          card,
        });
        for (let k = 0; k < cnt; k++) {
          retriggerSources.push({ uid: joker.uid, count: 1 });
        }
      }
    }

    const totalRuns = 1 + retriggerSources.length;
    for (let rep = 0; rep < totalRuns; rep++) {
      if (rep > 0) {
        const src = retriggerSources[rep - 1];
        events.push({
          id: nextId(),
          type: 'CARD_RETRIGGER',
          targetUid: card.uid,
          secondaryTargetUid: src?.uid,
          vfx: 'retrigger_echo',
          currentChips: chips,
          currentMult: mult,
          label: '重触发!',
          tone: 'neutral',
        });
      }

      // 2a. Rank chips + permanent bonusChips
      const rankChipVal = card.enhancement === 'stone' ? 0 : RANK_CHIPS[card.rank];
      const baseCardChips = rankChipVal + card.bonusChips;
      if (baseCardChips > 0) {
        chips += baseCardChips;
        events.push({
          id: nextId(),
          type: 'CARD_CHIPS',
          targetUid: card.uid,
          vfx: 'chips_pulse',
          chipsDelta: baseCardChips,
          currentChips: chips,
          currentMult: mult,
          label: `+${baseCardChips}`,
          tone: 'chips',
        });
      } else if (card.enhancement !== 'stone') {
        events.push({
          id: nextId(),
          type: 'CARD_POP',
          targetUid: card.uid,
          vfx: 'chips_pulse',
          currentChips: chips,
          currentMult: mult,
          label: '计分',
          tone: 'neutral',
        });
      }

      // 2b. Enhancement
      const enhDef = ENHANCEMENTS[card.enhancement];
      if (enhDef.chips) {
        chips += enhDef.chips;
        const enhVfx: VfxEffectType =
          card.enhancement === 'stone' ? 'stone_slam' : 'bonus_prism';
        events.push({
          id: nextId(),
          type: 'CARD_CHIPS',
          targetUid: card.uid,
          vfx: enhVfx,
          chipsDelta: enhDef.chips,
          currentChips: chips,
          currentMult: mult,
          label: card.enhancement === 'stone' ? `岩石 +${enhDef.chips}` : `奖励 +${enhDef.chips}`,
          tone: 'chips',
        });
      }
      if (enhDef.mult) {
        mult += enhDef.mult;
        events.push({
          id: nextId(),
          type: 'CARD_MULT',
          targetUid: card.uid,
          vfx: 'mult_flame',
          multDelta: enhDef.mult,
          currentChips: chips,
          currentMult: mult,
          label: `倍率 +${enhDef.mult}`,
          tone: 'mult',
        });
      }
      if (enhDef.xMult) {
        mult = Number((mult * enhDef.xMult).toFixed(2));
        events.push({
          id: nextId(),
          type: 'CARD_XMULT',
          targetUid: card.uid,
          vfx: card.enhancement === 'glass' ? 'glass_crystal' : 'xmult_slam',
          xMultFactor: enhDef.xMult,
          currentChips: chips,
          currentMult: mult,
          label: card.enhancement === 'glass' ? `玻璃 ×${enhDef.xMult}` : `×${enhDef.xMult}`,
          tone: 'xmult',
        });
      }
      if (card.enhancement === 'lucky') {
        if (Math.random() < (enhDef.luckyMultChance ?? 0.2)) {
          const bonusM = enhDef.luckyMult ?? 20;
          mult += bonusM;
          events.push({
            id: nextId(),
            type: 'CARD_MULT',
            targetUid: card.uid,
            vfx: 'lucky_jackpot',
            multDelta: bonusM,
            currentChips: chips,
            currentMult: mult,
            label: `幸运 +${bonusM}`,
            tone: 'mult',
          });
        }
        if (Math.random() < (enhDef.luckyMoneyChance ?? 1 / 15)) {
          const bonusGold = enhDef.luckyMoney ?? 20;
          earnedMoney += bonusGold;
          events.push({
            id: nextId(),
            type: 'CARD_MONEY',
            targetUid: card.uid,
            vfx: 'lucky_jackpot',
            moneyDelta: bonusGold,
            currentChips: chips,
            currentMult: mult,
            label: `头奖 +$${bonusGold}`,
            tone: 'money',
          });
        }
      }

      // 2c. Edition on Playing Card
      const edDef = EDITIONS[card.edition];
      if (edDef.chips) {
        chips += edDef.chips;
        events.push({
          id: nextId(),
          type: 'CARD_CHIPS',
          targetUid: card.uid,
          vfx: 'foil_flash',
          chipsDelta: edDef.chips,
          currentChips: chips,
          currentMult: mult,
          label: `闪箔 +${edDef.chips}`,
          tone: 'chips',
        });
      }
      if (edDef.mult) {
        mult += edDef.mult;
        events.push({
          id: nextId(),
          type: 'CARD_MULT',
          targetUid: card.uid,
          vfx: 'holo_rainbow',
          multDelta: edDef.mult,
          currentChips: chips,
          currentMult: mult,
          label: `全息 +${edDef.mult}`,
          tone: 'mult',
        });
      }
      if (edDef.xMult) {
        mult = Number((mult * edDef.xMult).toFixed(2));
        events.push({
          id: nextId(),
          type: 'CARD_XMULT',
          targetUid: card.uid,
          vfx: 'poly_prism',
          xMultFactor: edDef.xMult,
          currentChips: chips,
          currentMult: mult,
          label: `多彩 ×${edDef.xMult}`,
          tone: 'xmult',
        });
      }

      // 2d. Seal on score
      if (card.seal === 'gold') {
        earnedMoney += 3;
        events.push({
          id: nextId(),
          type: 'CARD_MONEY',
          targetUid: card.uid,
          vfx: 'gold_shower',
          moneyDelta: 3,
          currentChips: chips,
          currentMult: mult,
          label: '金封 +$3',
          tone: 'money',
        });
      }

      // 2e. Joker onCardScored hooks (Left-to-Right)
      for (const joker of jokers) {
        const jDef = JOKER_REGISTRY[joker.defId];
        if (!jDef?.onCardScored) continue;
        const res = jDef.onCardScored({
          playedCards,
          scoringCards,
          heldCards,
          handId: evalResult.handId,
          containedHands: evalResult.containedHands,
          handStats,
          fullDeck,
          discardsLeft,
          handsLeft,
          money: money + earnedMoney,
          joker,
          isFirstScoringCard,
          card,
        });
        if (!res) continue;

        if (res.chips) {
          chips += res.chips;
          events.push({
            id: nextId(),
            type: 'JOKER_CHIPS',
            targetUid: joker.uid,
            secondaryTargetUid: card.uid,
            vfx: 'chips_pulse',
            chipsDelta: res.chips,
            currentChips: chips,
            currentMult: mult,
            label: res.message ?? `+${res.chips}`,
            tone: 'chips',
          });
        } else if (res.mult) {
          mult += res.mult;
          events.push({
            id: nextId(),
            type: 'JOKER_MULT',
            targetUid: joker.uid,
            secondaryTargetUid: card.uid,
            vfx: 'mult_flame',
            multDelta: res.mult,
            currentChips: chips,
            currentMult: mult,
            label: res.message ?? `+${res.mult}`,
            tone: 'mult',
          });
        } else if (res.xMult) {
          mult = Number((mult * res.xMult).toFixed(2));
          events.push({
            id: nextId(),
            type: 'JOKER_XMULT',
            targetUid: joker.uid,
            secondaryTargetUid: card.uid,
            vfx: 'xmult_slam',
            xMultFactor: res.xMult,
            currentChips: chips,
            currentMult: mult,
            label: res.message ?? `×${res.xMult}`,
            tone: 'xmult',
          });
        } else if (res.message) {
          events.push({
            id: nextId(),
            type: 'JOKER_MESSAGE',
            targetUid: joker.uid,
            secondaryTargetUid: card.uid,
            vfx: 'growth_level',
            currentChips: chips,
            currentMult: mult,
            label: res.message,
            tone: 'chips',
          });
        }
      }
    }

    // Glass shatter check (25% chance after scoring)
    if (card.enhancement === 'glass' && Math.random() < 0.25) {
      shatteredCardUids.push(card.uid);
      events.push({
        id: nextId(),
        type: 'CARD_SHATTER',
        targetUid: card.uid,
        vfx: 'shatter_glass',
        currentChips: chips,
        currentMult: mult,
        label: '碎裂销毁!',
        tone: 'danger',
      });
    }
  });

  // STEP 3: Held-in-Hand Cards Left-to-Right (Steel ×1.5, Baron, Mime, Red Seal)
  for (const heldCard of heldCards) {
    if (heldCard.debuffed) continue;

    const heldRetriggerSources: { uid?: string }[] = [];
    if (heldCard.seal === 'red') heldRetriggerSources.push({});
    for (const joker of jokers) {
      const def = JOKER_REGISTRY[joker.defId];
      if (def?.onHeldRetriggerCheck) {
        const cnt = def.onHeldRetriggerCheck({
          playedCards,
          scoringCards,
          heldCards,
          handId: evalResult.handId,
          containedHands: evalResult.containedHands,
          handStats,
          fullDeck,
          discardsLeft,
          handsLeft,
          money: money + earnedMoney,
          joker,
          card: heldCard,
        });
        for (let k = 0; k < cnt; k++) {
          heldRetriggerSources.push({ uid: joker.uid });
        }
      }
    }

    const willSteelTrigger = heldCard.enhancement === 'steel';
    const hasJokerHeldTrigger = jokers.some((j) => {
      const def = JOKER_REGISTRY[j.defId];
      if (!def?.onCardHeld) return false;
      return (
        def.onCardHeld({
          playedCards,
          scoringCards,
          heldCards,
          handId: evalResult.handId,
          containedHands: evalResult.containedHands,
          handStats,
          fullDeck,
          discardsLeft,
          handsLeft,
          money: money + earnedMoney,
          joker: j,
          card: heldCard,
        }) !== null
      );
    });

    if (!willSteelTrigger && !hasJokerHeldTrigger) continue;

    const totalRuns = 1 + heldRetriggerSources.length;
    for (let rep = 0; rep < totalRuns; rep++) {
      if (rep > 0) {
        const src = heldRetriggerSources[rep - 1];
        events.push({
          id: nextId(),
          type: 'CARD_RETRIGGER',
          targetUid: heldCard.uid,
          secondaryTargetUid: src?.uid,
          vfx: 'retrigger_echo',
          currentChips: chips,
          currentMult: mult,
          label: '留存重触发!',
          tone: 'neutral',
        });
      }

      if (willSteelTrigger) {
        mult = Number((mult * 1.5).toFixed(2));
        events.push({
          id: nextId(),
          type: 'HELD_XMULT',
          targetUid: heldCard.uid,
          vfx: 'steel_clang',
          xMultFactor: 1.5,
          currentChips: chips,
          currentMult: mult,
          label: '钢铁 ×1.5',
          tone: 'xmult',
        });
      }

      for (const joker of jokers) {
        const def = JOKER_REGISTRY[joker.defId];
        if (!def?.onCardHeld) continue;
        const res = def.onCardHeld({
          playedCards,
          scoringCards,
          heldCards,
          handId: evalResult.handId,
          containedHands: evalResult.containedHands,
          handStats,
          fullDeck,
          discardsLeft,
          handsLeft,
          money: money + earnedMoney,
          joker,
          card: heldCard,
        });
        if (!res) continue;
        if (res.xMult) {
          mult = Number((mult * res.xMult).toFixed(2));
          events.push({
            id: nextId(),
            type: 'JOKER_XMULT',
            targetUid: joker.uid,
            secondaryTargetUid: heldCard.uid,
            vfx: 'xmult_slam',
            xMultFactor: res.xMult,
            currentChips: chips,
            currentMult: mult,
            label: res.message ?? `×${res.xMult}`,
            tone: 'xmult',
          });
        }
      }
    }
  }

  // STEP 4: Joker Slots Left-to-Right
  for (const joker of jokers) {
    const def = JOKER_REGISTRY[joker.defId];
    if (def?.onJokerScored) {
      const res = def.onJokerScored({
        playedCards,
        scoringCards,
        heldCards,
        handId: evalResult.handId,
        containedHands: evalResult.containedHands,
        handStats,
        fullDeck,
        discardsLeft,
        handsLeft,
        money: money + earnedMoney,
        joker,
      });

      if (res) {
        if (res.chips) {
          chips += res.chips;
          events.push({
            id: nextId(),
            type: 'JOKER_CHIPS',
            targetUid: joker.uid,
            vfx: 'chips_pulse',
            chipsDelta: res.chips,
            currentChips: chips,
            currentMult: mult,
            label: res.message ?? `+${res.chips}`,
            tone: 'chips',
          });
        }
        if (res.mult) {
          mult += res.mult;
          events.push({
            id: nextId(),
            type: 'JOKER_MULT',
            targetUid: joker.uid,
            vfx: 'mult_flame',
            multDelta: res.mult,
            currentChips: chips,
            currentMult: mult,
            label: res.message ?? `+${res.mult}`,
            tone: 'mult',
          });
        }
        if (res.xMult) {
          mult = Number((mult * res.xMult).toFixed(2));
          events.push({
            id: nextId(),
            type: 'JOKER_XMULT',
            targetUid: joker.uid,
            vfx: 'xmult_slam',
            xMultFactor: res.xMult,
            currentChips: chips,
            currentMult: mult,
            label: res.message ?? `×${res.xMult}`,
            tone: 'xmult',
          });
        }
      }
    }

    // Joker Edition effects (Foil / Holo / Polychrome)
    const jEd = EDITIONS[joker.edition];
    if (jEd.chips) {
      chips += jEd.chips;
      events.push({
        id: nextId(),
        type: 'JOKER_CHIPS',
        targetUid: joker.uid,
        vfx: 'foil_flash',
        chipsDelta: jEd.chips,
        currentChips: chips,
        currentMult: mult,
        label: `闪箔 +${jEd.chips}`,
        tone: 'chips',
      });
    }
    if (jEd.mult) {
      mult += jEd.mult;
      events.push({
        id: nextId(),
        type: 'JOKER_MULT',
        targetUid: joker.uid,
        vfx: 'holo_rainbow',
        multDelta: jEd.mult,
        currentChips: chips,
        currentMult: mult,
        label: `全息 +${jEd.mult}`,
        tone: 'mult',
      });
    }
    if (jEd.xMult) {
      mult = Number((mult * jEd.xMult).toFixed(2));
      events.push({
        id: nextId(),
        type: 'JOKER_XMULT',
        targetUid: joker.uid,
        vfx: 'poly_prism',
        xMultFactor: jEd.xMult,
        currentChips: chips,
        currentMult: mult,
        label: `多彩 ×${jEd.xMult}`,
        tone: 'xmult',
      });
    }
  }

  // Observatory Voucher check
  if (vouchers.includes('observatory')) {
    for (const cons of consumables) {
      if (cons.type === 'planet' && ALL_CONSUMABLES[cons.defId]?.handId === evalResult.handId) {
        mult = Number((mult * 1.5).toFixed(2));
        events.push({
          id: nextId(),
          type: 'JOKER_XMULT',
          vfx: 'xmult_slam',
          xMultFactor: 1.5,
          currentChips: chips,
          currentMult: mult,
          label: '天文台 ×1.5',
          tone: 'xmult',
        });
      }
    }
  }

  // STEP 5: Final Chips × Mult Burst
  const handScore = Math.round(chips * mult);
  events.push({
    id: nextId(),
    type: 'FINAL_BURST',
    vfx: 'final_clash',
    currentChips: chips,
    currentMult: mult,
    handScore,
    label: `${handScore.toLocaleString('en-US')}`,
    tone: 'xmult',
  });

  return {
    events,
    finalChips: chips,
    finalMult: mult,
    handScore,
    earnedMoney,
    shatteredCardUids,
  };
}
