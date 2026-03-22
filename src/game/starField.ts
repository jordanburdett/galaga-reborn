import type { Star } from './types.ts'
import {
  CANVAS_W,
  CANVAS_H,
  SLOW_STAR_COUNT,
  FAST_STAR_COUNT,
  SLOW_STAR_SPEED_MIN,
  SLOW_STAR_SPEED_MAX,
  FAST_STAR_SPEED_MIN,
  FAST_STAR_SPEED_MAX,
} from './constants.ts'

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

export function createStarField(): Star[] {
  const stars: Star[] = []

  for (let i = 0; i < SLOW_STAR_COUNT; i++) {
    stars.push({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      size: randBetween(0.5, 1.5),
      speed: randBetween(SLOW_STAR_SPEED_MIN, SLOW_STAR_SPEED_MAX),
      layer: 0,
    })
  }

  for (let i = 0; i < FAST_STAR_COUNT; i++) {
    stars.push({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      size: randBetween(1.0, 2.5),
      speed: randBetween(FAST_STAR_SPEED_MIN, FAST_STAR_SPEED_MAX),
      layer: 1,
    })
  }

  return stars
}

/**
 * Update star positions — move down, cycle back to top when off bottom.
 * Returns updated stars array (mutates in place for perf, also returns ref).
 */
export function updateStars(stars: Star[]): Star[] {
  for (const star of stars) {
    star.y += star.speed
    if (star.y > CANVAS_H) {
      star.y = 0
      star.x = Math.random() * CANVAS_W
    }
  }
  return stars
}

export function drawStars(ctx: CanvasRenderingContext2D, stars: Star[]): void {
  for (const star of stars) {
    const brightness = star.layer === 1 ? 220 : 160
    ctx.fillStyle = `rgb(${brightness},${brightness},${brightness})`
    ctx.fillRect(
      Math.floor(star.x),
      Math.floor(star.y),
      star.size < 1 ? 1 : Math.ceil(star.size),
      star.size < 1 ? 1 : Math.ceil(star.size),
    )
  }
}

/**
 * Pure function for testing — given a star at y, return new y after one tick.
 * Wraps to 0 when y exceeds CANVAS_H.
 */
export function advanceStarY(y: number, speed: number, canvasH: number): number {
  const next = y + speed
  return next > canvasH ? 0 : next
}
