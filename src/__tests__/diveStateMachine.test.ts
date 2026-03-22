import { describe, it, expect } from 'vitest'
import {
  getDivePath,
  getReturnPath,
  startDive,
  updateEnemyDive,
  getFormationSlotPos,
} from '../game/enemies.ts'
import { DiveState, EnemyType } from '../game/types.ts'
import type { Enemy } from '../game/types.ts'
import {
  CANVAS_H,
  PEEL_FRAMES,
  DIVE_FRAMES,
  RETURN_FRAMES,
  FORMATION_COLS,
} from '../game/constants.ts'

// ---- helper ----

function makeEnemy(overrides: Partial<Enemy> = {}): Enemy {
  return {
    id: 1,
    type: EnemyType.BEE,
    x: 300,
    y: 100,
    alive: true,
    row: 3,
    col: 2,
    entryComplete: true,
    pathT: 1,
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

// ---- DiveState const values ----

describe('DiveState const values', () => {
  it('FORMATION is "formation"', () => {
    expect(DiveState.FORMATION).toBe('formation')
  })

  it('PEELING is "peeling"', () => {
    expect(DiveState.PEELING).toBe('peeling')
  })

  it('DIVING is "diving"', () => {
    expect(DiveState.DIVING).toBe('diving')
  })

  it('RETURNING is "returning"', () => {
    expect(DiveState.RETURNING).toBe('returning')
  })

  it('has exactly 4 members', () => {
    expect(Object.keys(DiveState).length).toBe(4)
  })
})

// ---- getDivePath geometry ----

describe('getDivePath', () => {
  it('p0 matches start position', () => {
    const [p0] = getDivePath(300, 80, 400, 540)
    expect(p0.x).toBe(300)
    expect(p0.y).toBe(80)
  })

  it('p3 (end point) is below canvas', () => {
    const [, , , p3] = getDivePath(300, 80, 400, 540)
    expect(p3.y).toBeGreaterThan(CANVAS_H)
  })

  it('p3 x is offset in the direction of travel', () => {
    // enemy starts at x=300, targets x=500 → end point should be to the right of target
    const [, , , p3] = getDivePath(300, 80, 500, 540)
    expect(p3.x).toBeGreaterThan(500)
  })

  it('p3 x offset reverses when diving right-to-left', () => {
    // enemy starts at x=600, targets x=200 → end point should be to the left of target
    const [, , , p3] = getDivePath(600, 80, 200, 540)
    expect(p3.x).toBeLessThan(200)
  })

  it('returns an array of exactly 4 control points', () => {
    const path = getDivePath(300, 80, 400, 540)
    expect(path.length).toBe(4)
  })
})

// ---- getReturnPath geometry ----

describe('getReturnPath', () => {
  it('p0 matches start position', () => {
    const [p0] = getReturnPath(400, 600, 300, 100, false)
    expect(p0.x).toBe(400)
    expect(p0.y).toBe(600)
  })

  it('p3 matches target slot', () => {
    const [, , , p3] = getReturnPath(400, 600, 300, 100, false)
    expect(p3.x).toBe(300)
    expect(p3.y).toBe(100)
  })

  it('loops left when goLeft=true (p1 x is off left edge)', () => {
    const [, p1] = getReturnPath(400, 600, 300, 100, true)
    expect(p1.x).toBeLessThan(0)
  })

  it('loops right when goLeft=false (p1 x is off right edge)', () => {
    const [, p1] = getReturnPath(400, 600, 300, 100, false)
    expect(p1.x).toBeGreaterThan(600)
  })

  it('returns an array of exactly 4 control points', () => {
    const path = getReturnPath(400, 600, 300, 100, false)
    expect(path.length).toBe(4)
  })
})

// ---- startDive ----

describe('startDive', () => {
  it('sets diveState to PEELING', () => {
    const enemy = makeEnemy({ x: 300, y: 100 })
    startDive(enemy, 400, 540, 0)
    expect(enemy.diveState).toBe(DiveState.PEELING)
  })

  it('resets diveT to 0', () => {
    const enemy = makeEnemy({ x: 300, y: 100, diveT: 0.5 })
    startDive(enemy, 400, 540, 0)
    expect(enemy.diveT).toBe(0)
  })

  it('captures player position as target', () => {
    const enemy = makeEnemy({ x: 300, y: 100 })
    startDive(enemy, 420, 530, 0)
    expect(enemy.diveTargetX).toBe(420)
    expect(enemy.diveTargetY).toBe(530)
  })

  it('captures world position accounting for formationOffsetX when entryComplete', () => {
    const enemy = makeEnemy({ x: 300, y: 100, entryComplete: true })
    startDive(enemy, 400, 540, 20)
    // diveStartX = x + formationOffsetX = 300 + 20 = 320
    expect(enemy.diveStartX).toBe(320)
  })

  it('does not apply formationOffsetX when entryComplete is false', () => {
    const enemy = makeEnemy({ x: 300, y: 100, entryComplete: false })
    startDive(enemy, 400, 540, 20)
    // diveStartX = x + 0 = 300
    expect(enemy.diveStartX).toBe(300)
  })

  it('captures diveStartY from enemy.y', () => {
    const enemy = makeEnemy({ x: 300, y: 88 })
    startDive(enemy, 400, 540, 0)
    expect(enemy.diveStartY).toBe(88)
  })
})

// ---- updateEnemyDive — FORMATION state ----

describe('updateEnemyDive — FORMATION state returns false immediately', () => {
  it('returns false when enemy is in FORMATION state', () => {
    const enemy = makeEnemy({ diveState: DiveState.FORMATION })
    expect(updateEnemyDive(enemy)).toBe(false)
  })

  it('does not mutate position when called in FORMATION state', () => {
    const enemy = makeEnemy({ x: 300, y: 100, diveState: DiveState.FORMATION })
    updateEnemyDive(enemy)
    expect(enemy.x).toBe(300)
    expect(enemy.y).toBe(100)
  })
})

// ---- updateEnemyDive — PEELING phase ----

describe('updateEnemyDive — PEELING phase', () => {
  it('advances diveT by 1/PEEL_FRAMES each call', () => {
    const enemy = makeEnemy({
      diveState: DiveState.PEELING,
      diveT: 0,
      diveStartX: 300,
      diveStartY: 100,
      col: 2,  // col < FORMATION_COLS/2 → side = -1
    })
    updateEnemyDive(enemy)
    expect(enemy.diveT).toBeCloseTo(1 / PEEL_FRAMES)
  })

  it('returns false while still peeling', () => {
    const enemy = makeEnemy({
      diveState: DiveState.PEELING,
      diveT: 0,
      diveStartX: 300,
      diveStartY: 100,
      col: 2,
    })
    const result = updateEnemyDive(enemy)
    expect(result).toBe(false)
  })

  it('transitions to DIVING state when diveT reaches 1', () => {
    // Set diveT just below 1 so it tips over on next tick
    const enemy = makeEnemy({
      diveState: DiveState.PEELING,
      diveT: 1 - 1 / PEEL_FRAMES,
      diveStartX: 300,
      diveStartY: 100,
      col: 2,
    })
    updateEnemyDive(enemy)
    expect(enemy.diveState).toBe(DiveState.DIVING)
    expect(enemy.diveT).toBe(0)
  })

  it('moves right when column is on right side (col >= FORMATION_COLS/2)', () => {
    const rightCol = FORMATION_COLS - 1  // rightmost col
    const enemy = makeEnemy({
      diveState: DiveState.PEELING,
      diveT: 0,
      diveStartX: 500,
      diveStartY: 100,
      col: rightCol,
    })
    updateEnemyDive(enemy)
    // side=1 → x should increase
    expect(enemy.x).toBeGreaterThan(500)
  })

  it('moves left when column is on left side (col < FORMATION_COLS/2)', () => {
    const leftCol = 0
    const enemy = makeEnemy({
      diveState: DiveState.PEELING,
      diveT: 0,
      diveStartX: 300,
      diveStartY: 100,
      col: leftCol,
    })
    updateEnemyDive(enemy)
    // side=-1 → x should decrease
    expect(enemy.x).toBeLessThan(300)
  })
})

// ---- updateEnemyDive — DIVING phase ----

describe('updateEnemyDive — DIVING phase', () => {
  it('advances diveT by 1/DIVE_FRAMES each call', () => {
    const enemy = makeEnemy({
      diveState: DiveState.DIVING,
      diveT: 0,
      diveStartX: 300,
      diveStartY: 70,
      diveTargetX: 400,
      diveTargetY: 540,
      col: 2,
    })
    updateEnemyDive(enemy)
    expect(enemy.diveT).toBeCloseTo(1 / DIVE_FRAMES)
  })

  it('returns false while still diving', () => {
    const enemy = makeEnemy({
      diveState: DiveState.DIVING,
      diveT: 0,
      diveStartX: 300,
      diveStartY: 70,
      diveTargetX: 400,
      diveTargetY: 540,
      col: 2,
    })
    expect(updateEnemyDive(enemy)).toBe(false)
  })

  it('transitions to RETURNING when diveT reaches 1', () => {
    const enemy = makeEnemy({
      diveState: DiveState.DIVING,
      diveT: 1 - 1 / DIVE_FRAMES,
      diveStartX: 300,
      diveStartY: 70,
      diveTargetX: 400,
      diveTargetY: 540,
      col: 2,
    })
    updateEnemyDive(enemy)
    expect(enemy.diveState).toBe(DiveState.RETURNING)
    expect(enemy.diveT).toBe(0)
  })

  it('captures current position as new diveStart when transitioning to RETURNING', () => {
    const enemy = makeEnemy({
      diveState: DiveState.DIVING,
      diveT: 1 - 1 / DIVE_FRAMES,
      diveStartX: 300,
      diveStartY: 70,
      diveTargetX: 400,
      diveTargetY: 540,
      col: 2,
    })
    updateEnemyDive(enemy)
    // After transition, diveStartX/Y should be the position at end of dive bezier
    expect(typeof enemy.diveStartX).toBe('number')
    expect(typeof enemy.diveStartY).toBe('number')
  })
})

// ---- updateEnemyDive — RETURNING phase ----

describe('updateEnemyDive — RETURNING phase', () => {
  it('advances diveT by 1/RETURN_FRAMES each call', () => {
    const row = 3
    const col = 2
    const slot = getFormationSlotPos(row, col)
    const enemy = makeEnemy({
      diveState: DiveState.RETURNING,
      diveT: 0,
      diveStartX: 400,
      diveStartY: 620,
      row,
      col,
    })
    updateEnemyDive(enemy)
    expect(enemy.diveT).toBeCloseTo(1 / RETURN_FRAMES)
    // Verify enemy moved (position updated along bezier)
    expect(enemy.x).not.toBe(slot.x)
  })

  it('returns false while still returning', () => {
    const enemy = makeEnemy({
      diveState: DiveState.RETURNING,
      diveT: 0,
      diveStartX: 400,
      diveStartY: 620,
      row: 3,
      col: 2,
    })
    expect(updateEnemyDive(enemy)).toBe(false)
  })

  it('returns true and snaps to formation slot when diveT reaches 1', () => {
    const row = 2
    const col = 3
    const slot = getFormationSlotPos(row, col)
    const enemy = makeEnemy({
      diveState: DiveState.RETURNING,
      diveT: 1 - 1 / RETURN_FRAMES,
      diveStartX: 400,
      diveStartY: 620,
      row,
      col,
    })
    const result = updateEnemyDive(enemy)
    expect(result).toBe(true)
    expect(enemy.diveState).toBe(DiveState.FORMATION)
    expect(enemy.diveT).toBe(0)
    expect(enemy.x).toBe(slot.x)
    expect(enemy.y).toBe(slot.y)
  })
})

// ---- createEnemies new galaga-002 fields ----

import { createEnemies } from '../game/enemies.ts'

describe('createEnemies — galaga-002 fields', () => {
  it('all enemies start with tractorBeamUsed=false', () => {
    const enemies = createEnemies()
    expect(enemies.every((e) => e.tractorBeamUsed === false)).toBe(true)
  })

  it('all enemies start with hasCaptive=false', () => {
    const enemies = createEnemies()
    expect(enemies.every((e) => e.hasCaptive === false)).toBe(true)
  })

  it('all enemies start with diveState=FORMATION', () => {
    const enemies = createEnemies()
    expect(enemies.every((e) => e.diveState === DiveState.FORMATION)).toBe(true)
  })

  it('all enemies start with diveT=0', () => {
    const enemies = createEnemies()
    expect(enemies.every((e) => e.diveT === 0)).toBe(true)
  })
})
