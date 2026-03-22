import type { Enemy, Vec2 } from './types.ts'
import { EnemyType } from './types.ts'
import {
  CANVAS_W,
  FORMATION_COLS,
  FORMATION_ROWS,
  FORMATION_CELL_W,
  FORMATION_CELL_H,
  FORMATION_TOP,
  FORMATION_LEFT,
  ENTRY_STAGGER_FRAMES,
  BEE_SIZE,
  BUTTERFLY_SIZE,
  BOSS_SIZE,
} from './constants.ts'

/**
 * Return the canonical formation grid position (world coords) for a slot,
 * before any sinusoidal drift is applied.
 */
export function getFormationSlotPos(row: number, col: number): Vec2 {
  return {
    x: FORMATION_LEFT + col * FORMATION_CELL_W,
    y: FORMATION_TOP + row * FORMATION_CELL_H,
  }
}

/**
 * Catmull-Rom spline evaluation between two points with tension.
 * We use a simple lerp-based bezier for entry paths.
 */
function cubicBezier(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const mt = 1 - t
  const mt2 = mt * mt
  const mt3 = mt2 * mt
  const t2 = t * t
  const t3 = t2 * t
  return {
    x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y,
  }
}

/**
 * Return the 4 bezier control points for an enemy's entry path.
 * Enemies enter from the top-left or top-right in a swooping arc.
 */
function getEntryPath(row: number, col: number): [Vec2, Vec2, Vec2, Vec2] {
  const target = getFormationSlotPos(row, col)
  const fromLeft = col < FORMATION_COLS / 2

  // Start off-screen
  const p0: Vec2 = fromLeft
    ? { x: -40, y: -40 }
    : { x: CANVAS_W + 40, y: -40 }

  // Control point 1: sweep to upper area
  const p1: Vec2 = fromLeft
    ? { x: CANVAS_W * 0.25, y: -60 }
    : { x: CANVAS_W * 0.75, y: -60 }

  // Control point 2: arc toward slot
  const p2: Vec2 = {
    x: target.x + (fromLeft ? -80 : 80),
    y: target.y - 80,
  }

  // End at formation slot
  const p3: Vec2 = { ...target }

  return [p0, p1, p2, p3]
}

/**
 * Build the initial enemy roster for wave 1.
 * Row layout (top to bottom): row 0 = BOSS (1 row), rows 1-2 = BUTTERFLY, rows 3-4 = BEE
 */
export function createEnemies(): Enemy[] {
  const enemies: Enemy[] = []
  let id = 0

  // Assign types by row
  const rowType = (row: number): EnemyType => {
    if (row === 0) return EnemyType.BOSS
    if (row <= 2) return EnemyType.BUTTERFLY
    return EnemyType.BEE
  }

  // Entry order: enemies enter column by column, inner cols first
  // We stagger by entry index so they don't all appear at once
  let entryIdx = 0

  for (let row = 0; row < FORMATION_ROWS; row++) {
    for (let col = 0; col < FORMATION_COLS; col++) {
      enemies.push({
        id: id++,
        type: rowType(row),
        x: -100,
        y: -100,
        alive: true,
        row,
        col,
        entryComplete: false,
        pathT: 0,
        entryDelay: entryIdx * ENTRY_STAGGER_FRAMES,
      })
      entryIdx++
    }
  }

  return enemies
}

/**
 * Advance an enemy along its entry bezier path.
 * Returns whether entry is now complete.
 */
export function updateEnemyEntry(enemy: Enemy, frameCount: number): boolean {
  if (enemy.entryComplete) return true
  if (frameCount < enemy.entryDelay) return false

  const progress = frameCount - enemy.entryDelay
  // ~120 frames = 2 seconds to complete entry
  enemy.pathT = Math.min(1, progress / 120)

  const [p0, p1, p2, p3] = getEntryPath(enemy.row, enemy.col)
  const pos = cubicBezier(p0, p1, p2, p3, enemy.pathT)
  enemy.x = pos.x
  enemy.y = pos.y

  if (enemy.pathT >= 1) {
    enemy.entryComplete = true
    const slot = getFormationSlotPos(enemy.row, enemy.col)
    enemy.x = slot.x
    enemy.y = slot.y
    return true
  }
  return false
}

/**
 * Draw a single enemy to the canvas.
 */
export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  formationOffsetX: number,
): void {
  if (!enemy.alive) return

  const x = Math.floor(enemy.entryComplete ? enemy.x + formationOffsetX : enemy.x)
  const y = Math.floor(enemy.y)

  switch (enemy.type) {
    case EnemyType.BEE:
      drawBee(ctx, x, y)
      break
    case EnemyType.BUTTERFLY:
      drawButterfly(ctx, x, y)
      break
    case EnemyType.BOSS:
      drawBoss(ctx, x, y)
      break
  }
}

function drawBee(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const s = BEE_SIZE
  ctx.fillStyle = '#FFBF00'  // amber
  // Diamond shape
  ctx.beginPath()
  ctx.moveTo(x, y - s)
  ctx.lineTo(x + s, y)
  ctx.lineTo(x, y + s)
  ctx.lineTo(x - s, y)
  ctx.closePath()
  ctx.fill()
  // Accent dot
  ctx.fillStyle = '#FF6B00'
  ctx.fillRect(x - 2, y - 2, 4, 4)
}

function drawButterfly(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const s = BUTTERFLY_SIZE
  ctx.fillStyle = '#FFD700'  // gold
  // Wide body: two wing rectangles + center body
  // Left wing
  ctx.fillRect(x - s, y - s / 2, s - 2, s)
  // Right wing
  ctx.fillRect(x + 2, y - s / 2, s - 2, s)
  // Body
  ctx.fillStyle = '#FFA500'
  ctx.fillRect(x - 3, y - s / 2 - 2, 6, s + 4)
}

function drawBoss(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const s = BOSS_SIZE
  // Outer amber diamond
  ctx.fillStyle = '#FFBF00'
  ctx.beginPath()
  ctx.moveTo(x, y - s)
  ctx.lineTo(x + s, y)
  ctx.lineTo(x, y + s)
  ctx.lineTo(x - s, y)
  ctx.closePath()
  ctx.fill()
  // Inner gold diamond
  const inner = s * 0.6
  ctx.fillStyle = '#FFD700'
  ctx.beginPath()
  ctx.moveTo(x, y - inner)
  ctx.lineTo(x + inner, y)
  ctx.lineTo(x, y + inner)
  ctx.lineTo(x - inner, y)
  ctx.closePath()
  ctx.fill()
  // Center accent
  ctx.fillStyle = '#FF4500'
  ctx.fillRect(x - 3, y - 3, 6, 6)
}

/**
 * Return the pixel size of an enemy type (used for collision detection).
 */
export function getEnemyRadius(type: EnemyType): number {
  switch (type) {
    case EnemyType.BEE:
      return BEE_SIZE
    case EnemyType.BUTTERFLY:
      return BUTTERFLY_SIZE
    case EnemyType.BOSS:
      return BOSS_SIZE
  }
}
