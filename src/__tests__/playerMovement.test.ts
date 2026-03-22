import { describe, it, expect } from 'vitest'
import { CANVAS_W, PLAYER_W, PLAYER_SPEED } from '../game/constants.ts'

/**
 * Player movement clamping logic (extracted from GameEngine for unit testing).
 */
function clampedPlayerX(currentX: number, delta: number): number {
  const next = currentX + delta
  return Math.max(PLAYER_W / 2, Math.min(CANVAS_W - PLAYER_W / 2, next))
}

describe('Player movement clamping', () => {
  it('should not move past left boundary', () => {
    const x = clampedPlayerX(PLAYER_W / 2, -PLAYER_SPEED)
    expect(x).toBe(PLAYER_W / 2)
  })

  it('should not move past right boundary', () => {
    const rightEdge = CANVAS_W - PLAYER_W / 2
    const x = clampedPlayerX(rightEdge, PLAYER_SPEED)
    expect(x).toBe(rightEdge)
  })

  it('should move freely within bounds', () => {
    const x = clampedPlayerX(400, -PLAYER_SPEED)
    expect(x).toBe(400 - PLAYER_SPEED)
  })

  it('should clamp partial overshoot from left', () => {
    const x = clampedPlayerX(PLAYER_W / 2 + 2, -PLAYER_SPEED * 10)
    expect(x).toBe(PLAYER_W / 2)
  })

  it('should clamp partial overshoot from right', () => {
    const rightEdge = CANVAS_W - PLAYER_W / 2
    const x = clampedPlayerX(rightEdge - 2, PLAYER_SPEED * 10)
    expect(x).toBe(rightEdge)
  })
})
