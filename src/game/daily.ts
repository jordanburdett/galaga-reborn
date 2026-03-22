import { mulberry32 } from './prng.ts'

// --- Types ---

export interface WaveConfig {
  bossCount: number
  butterflyCount: number
  beeCount: number
  divePatternSeed: number
}

export interface DailyResult {
  date: string            // YYYYMMDD
  wavesCompleted: number  // 0..20 (waves fully cleared before game over)
  diedOnWave: number | null  // wave number player died on, or null if survived all
  score: number
  waveEmojis: string[]   // per-wave emoji: ⭐ | 💀 | ⬛
}

// --- Daily key helpers ---

export function getTodayDateString(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}${m}${d}`
}

export function getDailySeed(): number {
  const now = new Date()
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()
}

export function getDailyKey(): string {
  return `galaga-daily-${getTodayDateString()}`
}

// --- LocalStorage helpers ---

export function getDailyResult(): DailyResult | null {
  try {
    const raw = localStorage.getItem(getDailyKey())
    if (!raw) return null
    return JSON.parse(raw) as DailyResult
  } catch {
    return null
  }
}

export function saveDailyResult(result: DailyResult): void {
  try {
    localStorage.setItem(getDailyKey(), JSON.stringify(result))
  } catch {
    // Storage unavailable — silently ignore
  }
}

// --- Wave config generation ---

const TOTAL_DAILY_WAVES = 20

/**
 * Generate the 20-wave config for today using the daily seed.
 * Every player worldwide gets the exact same sequence for a given date.
 */
export function generateDailyWaves(): WaveConfig[] {
  const rand = mulberry32(getDailySeed())
  const configs: WaveConfig[] = []

  for (let i = 0; i < TOTAL_DAILY_WAVES; i++) {
    // Vary enemy mix ratios: bees (25–40), butterflies (16–32), bosses (8–16)
    const beeCount = 25 + Math.floor(rand() * 16)
    const butterflyCount = 16 + Math.floor(rand() * 17)
    const bossCount = 8 + Math.floor(rand() * 9)
    const divePatternSeed = Math.floor(rand() * 0xFFFFFF)

    configs.push({ bossCount, butterflyCount, beeCount, divePatternSeed })
  }

  return configs
}

// --- Emoji grid helpers ---

const TOTAL_WAVES = 20

/**
 * Build a 4×5 emoji grid (20 cells) for the result card.
 * ⭐ = cleared without dying, 💀 = died that wave, ⬛ = not reached
 */
export function buildEmojiGrid(result: DailyResult): string[] {
  return Array.from({ length: TOTAL_WAVES }, (_, i) => {
    const waveNum = i + 1  // 1-indexed
    if (waveNum === result.diedOnWave) return '💀'
    if (waveNum <= result.wavesCompleted) return '⭐'
    return '⬛'
  })
}

/**
 * Build the share text: emoji grid rows + score line.
 */
export function buildShareText(result: DailyResult): string {
  const emojis = buildEmojiGrid(result)
  const rows: string[] = []
  // 4 columns × 5 rows
  for (let row = 0; row < 5; row++) {
    rows.push(emojis.slice(row * 4, row * 4 + 4).join(''))
  }
  const gridText = rows.join('\n')
  const date = result.date
  const formatted = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`
  return `Galaga Reborn Daily ${formatted}\nWave ${result.wavesCompleted}/${TOTAL_WAVES}\nScore: ${result.score}\n\n${gridText}`
}
