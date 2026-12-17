export const REVIEW_BPM = 120;
export const BEATS_PER_WINDOW = 8;
export const BEAT_SECONDS = 60 / REVIEW_BPM;
export const WINDOW_SECONDS = BEAT_SECONDS * BEATS_PER_WINDOW;
export const REVIEW_AUDIO_PATH = 'audio/sigduel-rhythm-review.mp3';
export const PREF_KEY = 'sigduel.rhythm-review.preferences.v1';
export type RhythmPreferences = { muted: boolean; volume: number; reduced: boolean };
export function beatAt(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) return 0;
  return Math.floor((seconds % WINDOW_SECONDS) / BEAT_SECONDS);
}
export function preferences(raw: string | null, prefersReduced: boolean): RhythmPreferences {
  const defaults = { muted: false, volume: 0.45, reduced: prefersReduced };
  if (!raw) return defaults;
  try {
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return defaults;
    return { muted: typeof p.muted === 'boolean' ? p.muted : defaults.muted,
      volume: typeof p.volume === 'number' && Number.isFinite(p.volume) ? Math.max(0, Math.min(1, p.volume)) : defaults.volume,
      reduced: prefersReduced || p.reduced === true };
  } catch { return defaults; }
}
export function cueFor(location: string): string {
  if (/^\/(submit|create)(\/|$)/.test(location)) return 'Stage 1 motion-card guide: four seconds, eight beats. Rhythm does not alter contestant footage.';
  if (/^\/(gallery|create-still|still-cards|leaderboard)(\/|$)/.test(location)) return 'Stage 2 still-card presentation: music does not count as a vote.';
  if (/^\/(championship|bracket|qualification|qualified-cards|matchup|championship-vote-review|final-showdown)(\/|$)/.test(location)) return 'Stage 3 introduction and celebration: human judges retain official authority.';
  if (/^\/merch(\/|$)/.test(location)) return 'Merchandise runway music cue.';
  return 'Elk Rat and Lil Darrl introduction. Optional show rhythm.';
}
