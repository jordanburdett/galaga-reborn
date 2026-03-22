import { describe, it, expect } from 'vitest'
import { mulberry32 } from '../game/prng.ts'

describe('mulberry32 — basic properties', () => {
  it('returns values in [0, 1)', () => {
    const rand = mulberry32(12345)
    for (let i = 0; i < 100; i++) {
      const v = rand()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('same seed produces same sequence', () => {
    const rand1 = mulberry32(99999)
    const rand2 = mulberry32(99999)
    for (let i = 0; i < 20; i++) {
      expect(rand1()).toBe(rand2())
    }
  })

  it('different seeds produce different sequences', () => {
    const rand1 = mulberry32(1)
    const rand2 = mulberry32(2)
    const seq1 = Array.from({ length: 10 }, () => rand1())
    const seq2 = Array.from({ length: 10 }, () => rand2())
    // Very unlikely to be identical
    expect(seq1).not.toEqual(seq2)
  })

  it('seed 20260321 produces deterministic first value', () => {
    const rand = mulberry32(20260321)
    const v = rand()
    // Verify determinism: call again with same seed
    const rand2 = mulberry32(20260321)
    expect(rand2()).toBe(v)
  })

  it('advances state — consecutive calls return different values', () => {
    const rand = mulberry32(42)
    const a = rand()
    const b = rand()
    expect(a).not.toBe(b)
  })
})

describe('mulberry32 — distribution check', () => {
  it('produces values spread across [0,1) not just near 0', () => {
    const rand = mulberry32(7777)
    let countAboveHalf = 0
    const N = 1000
    for (let i = 0; i < N; i++) {
      if (rand() >= 0.5) countAboveHalf++
    }
    // Roughly 50% should be above 0.5 — accept 35-65% tolerance
    expect(countAboveHalf).toBeGreaterThan(N * 0.35)
    expect(countAboveHalf).toBeLessThan(N * 0.65)
  })
})
