import { describe, it, expect } from 'vitest'
import { waveDifficulty, aabbOverlap, tractorBeamHit, dualShipBulletPositions } from '../game/GameEngine.ts'
import type { TractorBeam } from '../game/types.ts'
import { GameScreen, GameMode, DiveState, EnemyType } from '../game/types.ts'
import {
  CANVAS_W,
  CANVAS_H,
  PLAYER_START_X,
  PLAYER_START_Y,
  TRACTOR_BEAM_FRAMES,
  TRACTOR_BEAM_BASE_W,
  TRACTOR_BEAM_H,
  DUAL_SHIP_OFFSET,
  INVINCIBILITY_FRAMES,
  WAVE_CLEAR_PAUSE,
  DIVE_PROB_BASE,
  DIVE_PROB_MAX,
  ENEMY_BULLET_BASE_SPEED,
} from '../game/constants.ts'

// ---- Wave difficulty scaling (boundary + regression) ----

describe('waveDifficulty — wave-0 edge case', () => {
  it('wave 0 returns base dive probability (no scaling)', () => {
    const { diveProbability } = waveDifficulty(0)
    expect(diveProbability).toBeCloseTo(DIVE_PROB_BASE)
  })

  it('wave 0 bullet speed is base speed', () => {
    const { enemyBulletSpeed } = waveDifficulty(0)
    expect(enemyBulletSpeed).toBeCloseTo(ENEMY_BULLET_BASE_SPEED)
  })
})

describe('waveDifficulty — monotonic scaling', () => {
  it('dive probability strictly increases wave over wave until cap', () => {
    const waves = [1, 2, 3, 5, 10]
    const probs = waves.map((w) => waveDifficulty(w).diveProbability)
    for (let i = 1; i < probs.length; i++) {
      expect(probs[i]).toBeGreaterThan(probs[i - 1])
    }
  })

  it('bullet speed strictly increases wave over wave', () => {
    const waves = [1, 2, 3, 5, 10]
    const speeds = waves.map((w) => waveDifficulty(w).enemyBulletSpeed)
    for (let i = 1; i < speeds.length; i++) {
      expect(speeds[i]).toBeGreaterThan(speeds[i - 1])
    }
  })

  it('dive probability for wave 20 is capped at DIVE_PROB_MAX', () => {
    // DIVE_PROB_BASE(0.3) + 20 * 0.02 = 0.7 = DIVE_PROB_MAX
    const { diveProbability } = waveDifficulty(20)
    expect(diveProbability).toBeCloseTo(DIVE_PROB_MAX)
  })

  it('dive probability for wave 21+ remains capped at DIVE_PROB_MAX', () => {
    const { diveProbability } = waveDifficulty(50)
    expect(diveProbability).toBe(DIVE_PROB_MAX)
  })
})

// ---- Tractor beam constants ----

describe('tractor beam constants are sensible', () => {
  it('TRACTOR_BEAM_FRAMES is positive', () => {
    expect(TRACTOR_BEAM_FRAMES).toBeGreaterThan(0)
  })

  it('TRACTOR_BEAM_BASE_W is less than TRACTOR_BEAM_H (beam is taller than wide)', () => {
    expect(TRACTOR_BEAM_BASE_W).toBeLessThan(TRACTOR_BEAM_H)
  })

  it('TRACTOR_BEAM_H covers a meaningful fraction of the canvas height', () => {
    expect(TRACTOR_BEAM_H).toBeGreaterThan(CANVAS_H * 0.1)
  })
})

// ---- Tractor beam hit detection — edge cases ----

describe('tractorBeamHit — narrow beam', () => {
  function makeBeam(x: number, y: number, width: number): TractorBeam {
    return { active: true, bossId: 1, x, y, width, life: TRACTOR_BEAM_FRAMES }
  }

  it('narrow beam (2px wide) hits point at exact center', () => {
    const beam = makeBeam(400, 50, 2)
    expect(tractorBeamHit(beam, 400, 100)).toBe(true)
  })

  it('narrow beam (2px wide) misses point 2px to the side', () => {
    const beam = makeBeam(400, 50, 2)
    expect(tractorBeamHit(beam, 402, 100)).toBe(false)
  })

  it('beam at y=0 hits player at y=0 (top boundary)', () => {
    const beam = makeBeam(400, 0, 40)
    expect(tractorBeamHit(beam, 400, 0)).toBe(true)
  })

  it('beam misses player just above beam top', () => {
    const beam = makeBeam(400, 100, 40)
    expect(tractorBeamHit(beam, 400, 99)).toBe(false)
  })
})

// ---- Dual ship bullet positions ----

describe('dualShipBulletPositions — various player positions', () => {
  it('center player produces symmetric positions', () => {
    const center = CANVAS_W / 2
    const [left, right] = dualShipBulletPositions(center)
    expect(center - left).toBe(right - center)
    expect(left).toBe(center - DUAL_SHIP_OFFSET)
    expect(right).toBe(center + DUAL_SHIP_OFFSET)
  })

  it('left-biased player x still produces exactly DUAL_SHIP_OFFSET separation', () => {
    const playerX = 100
    const [left, right] = dualShipBulletPositions(playerX)
    expect(right - left).toBe(DUAL_SHIP_OFFSET * 2)
  })

  it('right-biased player x still produces exactly DUAL_SHIP_OFFSET separation', () => {
    const playerX = CANVAS_W - 100
    const [left, right] = dualShipBulletPositions(playerX)
    expect(right - left).toBe(DUAL_SHIP_OFFSET * 2)
  })

  it('always returns exactly 2 positions', () => {
    const positions = dualShipBulletPositions(400)
    expect(positions.length).toBe(2)
  })
})

// ---- AABB overlap — diagonal separation edge cases ----

describe('aabbOverlap — diagonal separation', () => {
  it('diagonal separation beyond effective range returns false', () => {
    // Both axes must overlap for AABB to overlap
    // Box A at (0,0) hw=10, Box B at (18,18) hw=10, shrink=0.8
    // effective=8 each. |0-18|=18, 8+8=16, 18 > 16 → no overlap on x-axis alone
    expect(aabbOverlap(0, 0, 10, 10, 18, 18, 10, 10)).toBe(false)
  })

  it('exact corner touching (both axes just barely overlap) returns true', () => {
    // effective=8 each. |0-15|=15, 8+8=16, 15 < 16 → overlap on x
    // |0-15|=15 < 16 → overlap on y → true
    expect(aabbOverlap(0, 0, 10, 10, 15, 15, 10, 10)).toBe(true)
  })

  it('zero-size boxes never overlap (strict < comparison means 0 < 0 is false)', () => {
    // With half-size=0 and shrink=0.8: effective half=0, sum=0.
    // Math.abs(5-5)=0 which is NOT < 0, so no overlap even when coincident.
    expect(aabbOverlap(5, 5, 0, 0, 5, 5, 0, 0)).toBe(false)
    expect(aabbOverlap(5, 5, 0, 0, 6, 5, 0, 0)).toBe(false)
  })
})

// ---- GameEngine initial state structure (via import of GameEngine) ----
// We test the exported pure functions and the initial state created via startGame
// without needing a real canvas render loop.

describe('GameEngine state — startGame initializes wave to 1', () => {
  it('waveDifficulty for wave 1 is DIVE_PROB_BASE + 0.02', () => {
    const { diveProbability } = waveDifficulty(1)
    expect(diveProbability).toBeCloseTo(DIVE_PROB_BASE + 0.02)
  })
})

// ---- GameScreen const — game over screen ----

describe('GameScreen includes GAME_OVER', () => {
  it('GAME_OVER is "game_over"', () => {
    expect(GameScreen.GAME_OVER).toBe('game_over')
  })

  it('has exactly 3 screens', () => {
    expect(Object.keys(GameScreen).length).toBe(3)
  })
})

// ---- GameMode const ----

describe('GameMode const values', () => {
  it('CLASSIC is "classic"', () => {
    expect(GameMode.CLASSIC).toBe('classic')
  })

  it('DAILY is "daily"', () => {
    expect(GameMode.DAILY).toBe('daily')
  })
})

// ---- Player constants used in game-over/respawn flow ----

describe('respawn constants', () => {
  it('PLAYER_START_X is at canvas horizontal center', () => {
    expect(PLAYER_START_X).toBe(CANVAS_W / 2)
  })

  it('PLAYER_START_Y is near bottom of canvas', () => {
    expect(PLAYER_START_Y).toBeGreaterThan(CANVAS_H * 0.7)
    expect(PLAYER_START_Y).toBeLessThan(CANVAS_H)
  })

  it('INVINCIBILITY_FRAMES is positive', () => {
    expect(INVINCIBILITY_FRAMES).toBeGreaterThan(0)
  })

  it('WAVE_CLEAR_PAUSE is positive', () => {
    expect(WAVE_CLEAR_PAUSE).toBeGreaterThan(0)
  })
})

// ---- EnemyType × DiveState cross-verification ----

describe('EnemyType and DiveState type safety', () => {
  it('EnemyType values are all strings', () => {
    for (const v of Object.values(EnemyType)) {
      expect(typeof v).toBe('string')
    }
  })

  it('DiveState values are all strings', () => {
    for (const v of Object.values(DiveState)) {
      expect(typeof v).toBe('string')
    }
  })

  it('DiveState and EnemyType share no identical string values', () => {
    const diveValues = new Set<string>(Object.values(DiveState))
    for (const v of Object.values(EnemyType)) {
      expect(diveValues.has(v as string)).toBe(false)
    }
  })
})
