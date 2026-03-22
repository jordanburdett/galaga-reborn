import { describe, it, expect } from 'vitest'
import { BULLET_SPEED, BULLET_H } from '../game/constants.ts'
import type { Bullet } from '../game/types.ts'

/**
 * Bullet creation: bullet spawns at player center top.
 */
function createBullet(playerX: number, playerY: number, playerH: number): Bullet {
  return {
    x: playerX,
    y: playerY - playerH / 2,
    active: true,
  }
}

/**
 * Bullet update: moves upward by BULLET_SPEED, deactivates when off-screen.
 */
function updateBullet(bullet: Bullet): Bullet {
  if (!bullet.active) return bullet
  const nextY = bullet.y - BULLET_SPEED
  if (nextY + BULLET_H < 0) {
    return { ...bullet, active: false }
  }
  return { ...bullet, y: nextY }
}

describe('Bullet creation', () => {
  it('creates bullet at top of player', () => {
    const bullet = createBullet(400, 540, 24)
    expect(bullet.x).toBe(400)
    expect(bullet.y).toBe(528)
    expect(bullet.active).toBe(true)
  })

  it('creates bullet centered on player x', () => {
    const bullet = createBullet(200, 300, 20)
    expect(bullet.x).toBe(200)
  })
})

describe('Bullet movement and despawn', () => {
  it('moves upward each tick', () => {
    const bullet = createBullet(400, 540, 24)
    const updated = updateBullet(bullet)
    expect(updated.y).toBe(bullet.y - BULLET_SPEED)
  })

  it('remains active while on screen', () => {
    const bullet: Bullet = { x: 400, y: 100, active: true }
    const updated = updateBullet(bullet)
    expect(updated.active).toBe(true)
  })

  it('deactivates when off top of screen', () => {
    const bullet: Bullet = { x: 400, y: -BULLET_H + 1, active: true }
    const updated = updateBullet(bullet)
    expect(updated.active).toBe(false)
  })

  it('deactivates when fully above canvas', () => {
    // bullet.y such that nextY + BULLET_H < 0
    const bullet: Bullet = { x: 400, y: -BULLET_H + BULLET_SPEED - 1, active: true }
    const updated = updateBullet(bullet)
    expect(updated.active).toBe(false)
  })

  it('does not update an inactive bullet', () => {
    const bullet: Bullet = { x: 400, y: 300, active: false }
    const updated = updateBullet(bullet)
    expect(updated.y).toBe(300)
    expect(updated.active).toBe(false)
  })
})
