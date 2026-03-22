import { describe, it, expect } from 'vitest'
import { aabbOverlap, tractorBeamHit, dualShipBulletPositions, waveDifficulty } from '../game/GameEngine.ts'
import type { TractorBeam } from '../game/types.ts'
import {
  TRACTOR_BEAM_H,
  DUAL_SHIP_OFFSET,
  HITBOX_SHRINK,
  DIVE_PROB_BASE,
  DIVE_PROB_MAX,
  ENEMY_BULLET_BASE_SPEED,
} from '../game/constants.ts'

// ---- AABB overlap tests ----

describe('aabbOverlap — basic overlap', () => {
  it('returns true for identical centered boxes', () => {
    expect(aabbOverlap(0, 0, 10, 10, 0, 0, 10, 10)).toBe(true)
  })

  it('returns true for partially overlapping boxes', () => {
    // Box A at (0,0) half-size (10,10), Box B at (15,0) half-size (10,10)
    // With HITBOX_SHRINK=0.8: effective half = 8 each. |0-15|=15, 8+8=16, 15 < 16 → overlap
    expect(aabbOverlap(0, 0, 10, 10, 15, 0, 10, 10)).toBe(true)
  })

  it('returns false for non-overlapping boxes (x axis separation)', () => {
    // Box A at (0,0) half-size (5,5), Box B at (100,0) half-size (5,5)
    expect(aabbOverlap(0, 0, 5, 5, 100, 0, 5, 5)).toBe(false)
  })

  it('returns false for non-overlapping boxes (y axis separation)', () => {
    expect(aabbOverlap(0, 0, 5, 5, 0, 100, 5, 5)).toBe(false)
  })

  it('respects the shrink factor — boxes that would overlap without shrink may not with shrink', () => {
    // Without shrink (factor=1): half=10 each, distance=18 → 18 < 20 = overlap
    expect(aabbOverlap(0, 0, 10, 10, 18, 0, 10, 10, 1.0)).toBe(true)
    // With 80% shrink: effective=8 each, distance=18 → 18 < 16 = no overlap
    expect(aabbOverlap(0, 0, 10, 10, 18, 0, 10, 10, HITBOX_SHRINK)).toBe(false)
  })

  it('shrink=0.8 default is applied', () => {
    // distance = 20, full half-sizes = 10, effective = 8 → 8+8=16 < 20 → no overlap
    expect(aabbOverlap(0, 0, 10, 10, 20, 0, 10, 10)).toBe(false)
  })

  it('touching edges (exact boundary) returns false', () => {
    // Centers 20 apart, half-size 10 — with shrink 0.8 effective=8, 8+8=16 < 20 → no overlap
    expect(aabbOverlap(0, 0, 10, 10, 16, 0, 10, 10)).toBe(false)
  })
})

// ---- Tractor beam hit detection ----

describe('tractorBeamHit', () => {
  function makeBeam(x: number, y: number, width: number): TractorBeam {
    return {
      active: true,
      bossId: 0,
      x,
      y,
      width,
      life: 100,
    }
  }

  it('returns true when player is directly below beam center', () => {
    const beam = makeBeam(400, 100, 40)
    // Player at center of beam, within vertical range
    expect(tractorBeamHit(beam, 400, 150)).toBe(true)
  })

  it('returns false when player is to the left of beam', () => {
    const beam = makeBeam(400, 100, 40)
    // Beam spans [380, 420], player at x=300
    expect(tractorBeamHit(beam, 300, 150)).toBe(false)
  })

  it('returns false when player is to the right of beam', () => {
    const beam = makeBeam(400, 100, 40)
    expect(tractorBeamHit(beam, 500, 150)).toBe(false)
  })

  it('returns false when player is above beam (y < beam.y)', () => {
    const beam = makeBeam(400, 100, 40)
    expect(tractorBeamHit(beam, 400, 50)).toBe(false)
  })

  it('returns false when player is below beam extent (y > beam.y + TRACTOR_BEAM_H)', () => {
    const beam = makeBeam(400, 100, 40)
    expect(tractorBeamHit(beam, 400, 100 + TRACTOR_BEAM_H + 10)).toBe(false)
  })

  it('returns true at beam edge (half-width boundary)', () => {
    const beam = makeBeam(400, 100, 40)
    // Left edge: x = 400 - 20 = 380 → exactly on boundary should return true (>=)
    expect(tractorBeamHit(beam, 380, 150)).toBe(true)
  })

  it('returns true at bottom edge of beam (y == beam.y + TRACTOR_BEAM_H)', () => {
    const beam = makeBeam(400, 100, 40)
    expect(tractorBeamHit(beam, 400, 100 + TRACTOR_BEAM_H)).toBe(true)
  })
})

// ---- Dual ship bullet spread positions ----

describe('dualShipBulletPositions', () => {
  it('returns two positions offset by DUAL_SHIP_OFFSET from center', () => {
    const [left, right] = dualShipBulletPositions(400)
    expect(left).toBe(400 - DUAL_SHIP_OFFSET)
    expect(right).toBe(400 + DUAL_SHIP_OFFSET)
  })

  it('left bullet is to the left of right bullet', () => {
    const [left, right] = dualShipBulletPositions(400)
    expect(left).toBeLessThan(right)
  })

  it('positions are symmetric around player center', () => {
    const center = 300
    const [left, right] = dualShipBulletPositions(center)
    expect(center - left).toBe(right - center)
  })

  it('works for player at canvas edge', () => {
    const [left, right] = dualShipBulletPositions(50)
    expect(left).toBe(50 - DUAL_SHIP_OFFSET)
    expect(right).toBe(50 + DUAL_SHIP_OFFSET)
  })
})

// ---- Wave difficulty scaling ----

describe('waveDifficulty', () => {
  it('wave 1 has base dive probability', () => {
    const { diveProbability } = waveDifficulty(1)
    expect(diveProbability).toBeCloseTo(DIVE_PROB_BASE + 1 * 0.02)
  })

  it('dive probability increases with wave', () => {
    const w1 = waveDifficulty(1).diveProbability
    const w5 = waveDifficulty(5).diveProbability
    expect(w5).toBeGreaterThan(w1)
  })

  it('dive probability caps at DIVE_PROB_MAX', () => {
    const { diveProbability } = waveDifficulty(100)
    expect(diveProbability).toBe(DIVE_PROB_MAX)
  })

  it('dive probability never exceeds DIVE_PROB_MAX', () => {
    for (const wave of [1, 5, 10, 20, 50]) {
      const { diveProbability } = waveDifficulty(wave)
      expect(diveProbability).toBeLessThanOrEqual(DIVE_PROB_MAX)
    }
  })

  it('enemy bullet speed increases with wave', () => {
    const w1 = waveDifficulty(1).enemyBulletSpeed
    const w10 = waveDifficulty(10).enemyBulletSpeed
    expect(w10).toBeGreaterThan(w1)
  })

  it('wave 1 bullet speed equals base + 1 * 0.1', () => {
    const { enemyBulletSpeed } = waveDifficulty(1)
    expect(enemyBulletSpeed).toBeCloseTo(ENEMY_BULLET_BASE_SPEED + 0.1)
  })

  it('wave 10 bullet speed equals base + 10 * 0.1', () => {
    const { enemyBulletSpeed } = waveDifficulty(10)
    expect(enemyBulletSpeed).toBeCloseTo(ENEMY_BULLET_BASE_SPEED + 1.0)
  })
})
