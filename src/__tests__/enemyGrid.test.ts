import { describe, it, expect } from 'vitest'
import { getFormationSlotPos } from '../game/enemies.ts'
import { createEnemies } from '../game/enemies.ts'
import {
  FORMATION_LEFT,
  FORMATION_TOP,
  FORMATION_CELL_W,
  FORMATION_CELL_H,
  FORMATION_ROWS,
  FORMATION_COLS,
} from '../game/constants.ts'
import { EnemyType } from '../game/types.ts'

describe('getFormationSlotPos', () => {
  it('returns origin slot at expected position', () => {
    const pos = getFormationSlotPos(0, 0)
    expect(pos.x).toBe(FORMATION_LEFT)
    expect(pos.y).toBe(FORMATION_TOP)
  })

  it('offsets correctly by column', () => {
    const pos1 = getFormationSlotPos(0, 0)
    const pos2 = getFormationSlotPos(0, 1)
    expect(pos2.x - pos1.x).toBe(FORMATION_CELL_W)
  })

  it('offsets correctly by row', () => {
    const pos1 = getFormationSlotPos(0, 0)
    const pos2 = getFormationSlotPos(1, 0)
    expect(pos2.y - pos1.y).toBe(FORMATION_CELL_H)
  })

  it('calculates last cell position correctly', () => {
    const pos = getFormationSlotPos(FORMATION_ROWS - 1, FORMATION_COLS - 1)
    expect(pos.x).toBe(FORMATION_LEFT + (FORMATION_COLS - 1) * FORMATION_CELL_W)
    expect(pos.y).toBe(FORMATION_TOP + (FORMATION_ROWS - 1) * FORMATION_CELL_H)
  })
})

describe('createEnemies', () => {
  it('creates the correct total number of enemies', () => {
    const enemies = createEnemies()
    expect(enemies.length).toBe(FORMATION_ROWS * FORMATION_COLS)
  })

  it('all enemies start alive', () => {
    const enemies = createEnemies()
    expect(enemies.every((e) => e.alive)).toBe(true)
  })

  it('all enemies start with entryComplete=false', () => {
    const enemies = createEnemies()
    expect(enemies.every((e) => !e.entryComplete)).toBe(true)
  })

  it('row 0 enemies are Boss type', () => {
    const enemies = createEnemies()
    const row0 = enemies.filter((e) => e.row === 0)
    expect(row0.every((e) => e.type === EnemyType.BOSS)).toBe(true)
  })

  it('rows 1-2 enemies are Butterfly type', () => {
    const enemies = createEnemies()
    const rows12 = enemies.filter((e) => e.row === 1 || e.row === 2)
    expect(rows12.every((e) => e.type === EnemyType.BUTTERFLY)).toBe(true)
  })

  it('rows 3-4 enemies are Bee type', () => {
    const enemies = createEnemies()
    const rows34 = enemies.filter((e) => e.row === 3 || e.row === 4)
    expect(rows34.every((e) => e.type === EnemyType.BEE)).toBe(true)
  })

  it('each enemy has a unique id', () => {
    const enemies = createEnemies()
    const ids = new Set(enemies.map((e) => e.id))
    expect(ids.size).toBe(enemies.length)
  })

  it('all enemy ids are non-negative integers', () => {
    const enemies = createEnemies()
    expect(enemies.every((e) => Number.isInteger(e.id) && e.id >= 0)).toBe(true)
  })

  it('grid slots cover all rows and cols', () => {
    const enemies = createEnemies()
    for (let row = 0; row < FORMATION_ROWS; row++) {
      for (let col = 0; col < FORMATION_COLS; col++) {
        const found = enemies.find((e) => e.row === row && e.col === col)
        expect(found).toBeDefined()
      }
    }
  })
})
