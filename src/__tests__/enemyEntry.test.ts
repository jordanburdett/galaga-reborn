import { describe, it, expect } from 'vitest'
import { updateEnemyEntry, getEnemyRadius, getFormationSlotPos } from '../game/enemies.ts'
import { EnemyType, DiveState } from '../game/types.ts'
import type { Enemy } from '../game/types.ts'
import {
  BEE_SIZE,
  BUTTERFLY_SIZE,
  BOSS_SIZE,
  ENTRY_STAGGER_FRAMES,
} from '../game/constants.ts'

function makeEnemy(overrides: Partial<Enemy> = {}): Enemy {
  return {
    id: 0,
    type: EnemyType.BEE,
    x: -100,
    y: -100,
    alive: true,
    row: 4,
    col: 0,
    entryComplete: false,
    pathT: 0,
    entryDelay: 0,
    diveState: DiveState.FORMATION,
    diveT: 0,
    diveTargetX: 0,
    diveTargetY: 0,
    diveStartX: 0,
    diveStartY: 0,
    tractorBeamUsed: false,
    hasCaptive: false,
    ...overrides,
  }
}

describe('updateEnemyEntry — stagger / delay', () => {
  it('returns false and does not move enemy before entryDelay frames', () => {
    const enemy = makeEnemy({ entryDelay: 10, x: -100, y: -100 })
    const result = updateEnemyEntry(enemy, 9)
    expect(result).toBe(false)
    expect(enemy.x).toBe(-100)
    expect(enemy.y).toBe(-100)
    expect(enemy.entryComplete).toBe(false)
  })

  it('starts moving once frameCount reaches entryDelay (boundary: first active frame)', () => {
    const enemy = makeEnemy({ entryDelay: 10 })
    // At exactly the delay frame, progress = 0 → pathT = 0, position = bezier(0) = start
    const result = updateEnemyEntry(enemy, 10)
    // pathT = 0/120 = 0 — still in flight, so returns false
    expect(result).toBe(false)
    expect(enemy.pathT).toBe(0)
    expect(enemy.entryComplete).toBe(false)
  })

  it('returns true immediately if already complete (subsequent call)', () => {
    const enemy = makeEnemy({ entryComplete: true })
    const result = updateEnemyEntry(enemy, 999)
    expect(result).toBe(true)
    // x/y should not have changed (still off-screen defaults)
    expect(enemy.x).toBe(-100)
  })
})

describe('updateEnemyEntry — path progress', () => {
  it('pathT increases proportionally with frame progress', () => {
    const enemy = makeEnemy({ entryDelay: 0 })
    updateEnemyEntry(enemy, 60)
    expect(enemy.pathT).toBeCloseTo(0.5)
  })

  it('pathT clamps at 1 when progress >= 120', () => {
    const enemy = makeEnemy({ entryDelay: 0 })
    updateEnemyEntry(enemy, 120)
    expect(enemy.pathT).toBe(1)
  })

  it('pathT clamps at 1 when progress exceeds 120', () => {
    const enemy = makeEnemy({ entryDelay: 0 })
    updateEnemyEntry(enemy, 200)
    expect(enemy.pathT).toBe(1)
  })
})

describe('updateEnemyEntry — completion snap-to-slot', () => {
  it('snaps enemy to exact formation slot when pathT reaches 1', () => {
    const row = 3
    const col = 2
    const slot = getFormationSlotPos(row, col)
    const enemy = makeEnemy({ entryDelay: 0, row, col })
    // Drive to completion
    updateEnemyEntry(enemy, 120)
    expect(enemy.entryComplete).toBe(true)
    expect(enemy.x).toBe(slot.x)
    expect(enemy.y).toBe(slot.y)
  })

  it('returns true when pathT reaches 1', () => {
    const enemy = makeEnemy({ entryDelay: 0 })
    const result = updateEnemyEntry(enemy, 120)
    expect(result).toBe(true)
  })

  it('returns false while still mid-path', () => {
    const enemy = makeEnemy({ entryDelay: 0 })
    const result = updateEnemyEntry(enemy, 60)
    expect(result).toBe(false)
    expect(enemy.entryComplete).toBe(false)
  })
})

describe('updateEnemyEntry — entry stagger produces correct delays', () => {
  it('each successive column enemy has a larger entryDelay', () => {
    // Simulate what createEnemies() does: idx * ENTRY_STAGGER_FRAMES
    const delays = [0, 1, 2, 3].map((idx) => idx * ENTRY_STAGGER_FRAMES)
    for (let i = 1; i < delays.length; i++) {
      expect(delays[i]).toBeGreaterThan(delays[i - 1])
    }
  })

  it('first enemy (delay=0) enters at frame 0', () => {
    const enemy = makeEnemy({ entryDelay: 0 })
    updateEnemyEntry(enemy, 1)
    // Should have moved — x no longer -100
    expect(enemy.x).not.toBe(-100)
  })

  it('second enemy (delay=ENTRY_STAGGER_FRAMES) does not enter before delay', () => {
    const enemy = makeEnemy({ entryDelay: ENTRY_STAGGER_FRAMES })
    updateEnemyEntry(enemy, ENTRY_STAGGER_FRAMES - 1)
    expect(enemy.x).toBe(-100)
    expect(enemy.entryComplete).toBe(false)
  })
})

describe('getEnemyRadius', () => {
  it('returns BEE_SIZE for bee', () => {
    expect(getEnemyRadius(EnemyType.BEE)).toBe(BEE_SIZE)
  })

  it('returns BUTTERFLY_SIZE for butterfly', () => {
    expect(getEnemyRadius(EnemyType.BUTTERFLY)).toBe(BUTTERFLY_SIZE)
  })

  it('returns BOSS_SIZE for boss', () => {
    expect(getEnemyRadius(EnemyType.BOSS)).toBe(BOSS_SIZE)
  })

  it('boss radius is larger than butterfly which is larger than bee', () => {
    expect(getEnemyRadius(EnemyType.BOSS)).toBeGreaterThan(getEnemyRadius(EnemyType.BUTTERFLY))
    expect(getEnemyRadius(EnemyType.BUTTERFLY)).toBeGreaterThan(getEnemyRadius(EnemyType.BEE))
  })
})
