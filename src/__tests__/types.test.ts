import { describe, it, expect } from 'vitest'
import { EnemyType, GameScreen, GameMode, Direction } from '../game/types.ts'

/**
 * Tests for the const-object types in types.ts.
 * Ensures the values are stable (no accidental renames across the codebase).
 */

describe('EnemyType const values', () => {
  it('BEE is "bee"', () => {
    expect(EnemyType.BEE).toBe('bee')
  })

  it('BUTTERFLY is "butterfly"', () => {
    expect(EnemyType.BUTTERFLY).toBe('butterfly')
  })

  it('BOSS is "boss"', () => {
    expect(EnemyType.BOSS).toBe('boss')
  })

  it('has exactly 3 members', () => {
    expect(Object.keys(EnemyType).length).toBe(3)
  })
})

describe('GameScreen const values', () => {
  it('MODE_SELECT is "mode_select"', () => {
    expect(GameScreen.MODE_SELECT).toBe('mode_select')
  })

  it('PLAYING is "playing"', () => {
    expect(GameScreen.PLAYING).toBe('playing')
  })

  it('GAME_OVER is "game_over"', () => {
    expect(GameScreen.GAME_OVER).toBe('game_over')
  })

  it('has exactly 3 members', () => {
    expect(Object.keys(GameScreen).length).toBe(3)
  })
})

describe('GameMode const values', () => {
  it('CLASSIC is "classic"', () => {
    expect(GameMode.CLASSIC).toBe('classic')
  })

  it('DAILY is "daily"', () => {
    expect(GameMode.DAILY).toBe('daily')
  })

  it('has exactly 2 members', () => {
    expect(Object.keys(GameMode).length).toBe(2)
  })
})

describe('Direction const values', () => {
  it('LEFT is "left"', () => {
    expect(Direction.LEFT).toBe('left')
  })

  it('RIGHT is "right"', () => {
    expect(Direction.RIGHT).toBe('right')
  })

  it('NONE is "none"', () => {
    expect(Direction.NONE).toBe('none')
  })

  it('has exactly 3 members', () => {
    expect(Object.keys(Direction).length).toBe(3)
  })
})
