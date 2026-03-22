import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  getTodayDateString,
  getDailySeed,
  getDailyKey,
  generateDailyWaves,
  buildEmojiGrid,
  buildShareText,
  getDailyResult,
  saveDailyResult,
} from '../game/daily.ts'
import type { DailyResult } from '../game/daily.ts'

// --- getTodayDateString ---

describe('getTodayDateString', () => {
  it('returns 8-digit string in YYYYMMDD format', () => {
    const s = getTodayDateString()
    expect(s).toMatch(/^\d{8}$/)
  })

  it('starts with current year', () => {
    const year = new Date().getFullYear().toString()
    expect(getTodayDateString().startsWith(year)).toBe(true)
  })
})

// --- getDailySeed ---

describe('getDailySeed', () => {
  it('returns a positive integer', () => {
    const seed = getDailySeed()
    expect(seed).toBeGreaterThan(0)
    expect(Number.isInteger(seed)).toBe(true)
  })

  it('encodes date as YYYYMMDD integer (e.g. Jan 1 2026 → 20260101)', () => {
    // Mock date to a known value
    const mockDate = new Date(2026, 0, 1)  // Jan 1 2026
    vi.setSystemTime(mockDate)
    expect(getDailySeed()).toBe(20260101)
    vi.useRealTimers()
  })

  it('March 21 2026 produces seed 20260321', () => {
    vi.setSystemTime(new Date(2026, 2, 21))  // month is 0-indexed
    expect(getDailySeed()).toBe(20260321)
    vi.useRealTimers()
  })
})

// --- getDailyKey ---

describe('getDailyKey', () => {
  it('returns string starting with galaga-daily-', () => {
    expect(getDailyKey().startsWith('galaga-daily-')).toBe(true)
  })

  it('key includes the YYYYMMDD date string', () => {
    const date = getTodayDateString()
    expect(getDailyKey()).toBe(`galaga-daily-${date}`)
  })
})

// --- generateDailyWaves ---

describe('generateDailyWaves', () => {
  it('returns exactly 20 wave configs', () => {
    const waves = generateDailyWaves()
    expect(waves).toHaveLength(20)
  })

  it('all counts are positive integers', () => {
    const waves = generateDailyWaves()
    for (const w of waves) {
      expect(w.beeCount).toBeGreaterThan(0)
      expect(w.butterflyCount).toBeGreaterThan(0)
      expect(w.bossCount).toBeGreaterThan(0)
      expect(Number.isInteger(w.beeCount)).toBe(true)
    }
  })

  it('same seed produces same wave sequence (deterministic)', () => {
    vi.setSystemTime(new Date(2026, 2, 21))
    const waves1 = generateDailyWaves()
    const waves2 = generateDailyWaves()
    expect(waves1).toEqual(waves2)
    vi.useRealTimers()
  })

  it('different dates produce different sequences', () => {
    vi.setSystemTime(new Date(2026, 2, 21))
    const waves1 = generateDailyWaves()
    vi.setSystemTime(new Date(2026, 2, 22))
    const waves2 = generateDailyWaves()
    vi.useRealTimers()
    expect(waves1).not.toEqual(waves2)
  })
})

// --- buildEmojiGrid ---

describe('buildEmojiGrid', () => {
  it('returns exactly 20 emojis', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 0,
      diedOnWave: 1,
      score: 0,
      waveEmojis: [],
    }
    expect(buildEmojiGrid(result)).toHaveLength(20)
  })

  it('cleared waves get ⭐', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 5,
      diedOnWave: 6,
      score: 1000,
      waveEmojis: [],
    }
    const grid = buildEmojiGrid(result)
    for (let i = 0; i < 5; i++) {
      expect(grid[i]).toBe('⭐')
    }
  })

  it('death wave gets 💀', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 3,
      diedOnWave: 4,
      score: 500,
      waveEmojis: [],
    }
    const grid = buildEmojiGrid(result)
    expect(grid[3]).toBe('💀')  // wave 4, index 3
  })

  it('unreached waves get ⬛', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 2,
      diedOnWave: 3,
      score: 200,
      waveEmojis: [],
    }
    const grid = buildEmojiGrid(result)
    for (let i = 3; i < 20; i++) {
      expect(grid[i]).toBe('⬛')
    }
  })

  it('surviving all 20 waves → all ⭐, no 💀', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 20,
      diedOnWave: null,
      score: 99999,
      waveEmojis: [],
    }
    const grid = buildEmojiGrid(result)
    expect(grid.every(e => e === '⭐')).toBe(true)
  })

  it('dying on wave 1 → first cell is 💀, rest ⬛', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 0,
      diedOnWave: 1,
      score: 0,
      waveEmojis: [],
    }
    const grid = buildEmojiGrid(result)
    expect(grid[0]).toBe('💀')
    for (let i = 1; i < 20; i++) {
      expect(grid[i]).toBe('⬛')
    }
  })
})

// --- buildShareText ---

describe('buildShareText', () => {
  it('includes date in formatted form', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 10,
      diedOnWave: 11,
      score: 5000,
      waveEmojis: [],
    }
    const text = buildShareText(result)
    expect(text).toContain('2026-03-21')
  })

  it('includes wave count', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 14,
      diedOnWave: 15,
      score: 8000,
      waveEmojis: [],
    }
    const text = buildShareText(result)
    expect(text).toContain('Wave 14/20')
  })

  it('includes score', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 5,
      diedOnWave: 6,
      score: 12345,
      waveEmojis: [],
    }
    const text = buildShareText(result)
    expect(text).toContain('12345')
  })

  it('contains 5 lines of emoji (4 per line × 5 rows)', () => {
    const result: DailyResult = {
      date: '20260321',
      wavesCompleted: 0,
      diedOnWave: 1,
      score: 0,
      waveEmojis: [],
    }
    const text = buildShareText(result)
    // Count lines with emoji content
    const emojiLines = text.split('\n').filter(line =>
      line.includes('⭐') || line.includes('💀') || line.includes('⬛'),
    )
    expect(emojiLines).toHaveLength(5)
    // Each line has 4 emoji
    for (const line of emojiLines) {
      const chars = [...line]  // handles multi-byte emoji correctly
      expect(chars).toHaveLength(4)
    }
  })
})

// --- getDailyResult / saveDailyResult ---

describe('getDailyResult / saveDailyResult', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('getDailyResult returns null when nothing saved', () => {
    expect(getDailyResult()).toBeNull()
  })

  it('saveDailyResult + getDailyResult round-trips correctly', () => {
    const result: DailyResult = {
      date: getTodayDateString(),
      wavesCompleted: 7,
      diedOnWave: 8,
      score: 3200,
      waveEmojis: [],
    }
    saveDailyResult(result)
    const loaded = getDailyResult()
    expect(loaded).not.toBeNull()
    expect(loaded?.wavesCompleted).toBe(7)
    expect(loaded?.score).toBe(3200)
    expect(loaded?.diedOnWave).toBe(8)
  })
})
