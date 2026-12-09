import { RunStats } from '../types/game';

const STATS_KEY = 'neon_joker_run_stats_v1';

const DEFAULT_STATS: RunStats = {
  bestHandScore: 0,
  handsPlayed: 0,
  cardsDiscarded: 0,
  highestAnte: 1,
  jokersBought: 0,
};

export function loadRunStats(): RunStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveRunStats(stats: RunStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}
