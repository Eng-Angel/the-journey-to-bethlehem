export interface Snowflake {
  id: number;
  left: string;
  width: string;
  height: string;
  duration: string;
  delay: string;
  opacity: number;
}

/** Small deterministic PRNG (mulberry32) so flakes are stable across renders. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSnowflakes(count: number): Snowflake[] {
  const rand = seededRandom(0xbe7a1e);
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: `${rand() * 100}%`,
    width: `${rand() * 5 + 2}px`,
    height: `${rand() * 5 + 2}px`,
    duration: `${rand() * 8 + 6}s`,
    delay: `${rand() * 12}s`,
    opacity: rand() * 0.6 + 0.2,
  }));
}
