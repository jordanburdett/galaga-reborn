import { describe, it, expect } from 'vitest'
import { createStarField, advanceStarY } from '../game/starField.ts'
import {
  CANVAS_W,
  CANVAS_H,
  SLOW_STAR_COUNT,
  FAST_STAR_COUNT,
  SLOW_STAR_SPEED_MIN,
  SLOW_STAR_SPEED_MAX,
  FAST_STAR_SPEED_MIN,
  FAST_STAR_SPEED_MAX,
} from '../game/constants.ts'

describe('createStarField', () => {
  it('creates correct total star count', () => {
    const stars = createStarField()
    expect(stars.length).toBe(SLOW_STAR_COUNT + FAST_STAR_COUNT)
  })

  it('creates slow stars with layer=0', () => {
    const stars = createStarField()
    const slowStars = stars.filter((s) => s.layer === 0)
    expect(slowStars.length).toBe(SLOW_STAR_COUNT)
  })

  it('creates fast stars with layer=1', () => {
    const stars = createStarField()
    const fastStars = stars.filter((s) => s.layer === 1)
    expect(fastStars.length).toBe(FAST_STAR_COUNT)
  })

  it('all stars start within canvas bounds', () => {
    const stars = createStarField()
    for (const star of stars) {
      expect(star.x).toBeGreaterThanOrEqual(0)
      expect(star.x).toBeLessThan(CANVAS_W)
      expect(star.y).toBeGreaterThanOrEqual(0)
      expect(star.y).toBeLessThan(CANVAS_H)
    }
  })

  it('slow star speeds are within expected range', () => {
    const stars = createStarField()
    const slowStars = stars.filter((s) => s.layer === 0)
    for (const star of slowStars) {
      expect(star.speed).toBeGreaterThanOrEqual(SLOW_STAR_SPEED_MIN)
      expect(star.speed).toBeLessThanOrEqual(SLOW_STAR_SPEED_MAX)
    }
  })

  it('fast star speeds are within expected range', () => {
    const stars = createStarField()
    const fastStars = stars.filter((s) => s.layer === 1)
    for (const star of fastStars) {
      expect(star.speed).toBeGreaterThanOrEqual(FAST_STAR_SPEED_MIN)
      expect(star.speed).toBeLessThanOrEqual(FAST_STAR_SPEED_MAX)
    }
  })
})

describe('advanceStarY parallax math', () => {
  it('advances star downward by speed', () => {
    const next = advanceStarY(100, 1.5, CANVAS_H)
    expect(next).toBeCloseTo(101.5)
  })

  it('wraps to 0 when star exceeds canvas height', () => {
    const next = advanceStarY(CANVAS_H, 1.0, CANVAS_H)
    expect(next).toBe(0)
  })

  it('wraps to 0 when star overshoots', () => {
    const next = advanceStarY(CANVAS_H - 0.5, 2.0, CANVAS_H)
    expect(next).toBe(0)
  })

  it('does not wrap before reaching boundary', () => {
    const next = advanceStarY(CANVAS_H - 2, 1.0, CANVAS_H)
    expect(next).toBe(CANVAS_H - 1)
  })

  it('slow layer advances slower than fast layer (same y)', () => {
    const slowNext = advanceStarY(100, SLOW_STAR_SPEED_MIN, CANVAS_H)
    const fastNext = advanceStarY(100, FAST_STAR_SPEED_MIN, CANVAS_H)
    expect(fastNext).toBeGreaterThan(slowNext)
  })
})
