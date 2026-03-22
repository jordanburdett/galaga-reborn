import type { Enemy, Vec2 } from './types.ts'
import { EnemyType, DiveState } from './types.ts'
import {
  CANVAS_W,
  CANVAS_H,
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
  DIVE_FRAMES,
  PEEL_FRAMES,
  RETURN_FRAMES,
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
 * Build the dive bezier path from (startX, startY) toward (targetX, targetY).
 * Arc dips below targetY then flies off the bottom of screen.
 */
export function getDivePath(
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
): [Vec2, Vec2, Vec2, Vec2] {
  const p0: Vec2 = { x: startX, y: startY }
  // Control 1: sweep sideways toward target
  const p1: Vec2 = {
    x: (startX + targetX) / 2,
    y: startY + (targetY - startY) * 0.3,
  }
  // Control 2: past target and below
  const p2: Vec2 = {
    x: targetX,
    y: targetY + 60,
  }
  // End: fly off bottom of screen
  const p3: Vec2 = { x: targetX + (targetX - startX) * 0.2, y: CANVAS_H + 80 }
  return [p0, p1, p2, p3]
}

/**
 * Build return path from (startX, startY) looping back to the formation slot.
 */
export function getReturnPath(
  startX: number,
  startY: number,
  slotX: number,
  slotY: number,
  goLeft: boolean,
): [Vec2, Vec2, Vec2, Vec2] {
  const p0: Vec2 = { x: startX, y: startY }
  // Loop up and to the side, then come back into formation from above
  const loopX = goLeft ? -100 : CANVAS_W + 100
  const p1: Vec2 = { x: loopX, y: CANVAS_H * 0.6 }
  const p2: Vec2 = { x: loopX, y: -80 }
  const p3: Vec2 = { x: slotX, y: slotY }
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
        diveState: DiveState.FORMATION,
        diveT: 0,
        diveTargetX: 0,
        diveTargetY: 0,
        diveStartX: 0,
        diveStartY: 0,
        tractorBeamUsed: false,
        hasCaptive: false,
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
 * Start a dive-bomb run for an enemy.
 * Records current position and player position at dive start.
 */
export function startDive(
  enemy: Enemy,
  playerX: number,
  playerY: number,
  formationOffsetX: number,
): void {
  enemy.diveState = DiveState.PEELING
  enemy.diveT = 0
  // Capture world position at dive start
  enemy.diveStartX = enemy.x + (enemy.entryComplete ? formationOffsetX : 0)
  enemy.diveStartY = enemy.y
  enemy.diveTargetX = playerX
  enemy.diveTargetY = playerY
}

/**
 * Advance an enemy through its dive-bomb state machine.
 * Returns true when the enemy has returned to formation.
 */
export function updateEnemyDive(
  enemy: Enemy,
): boolean {
  if (enemy.diveState === DiveState.FORMATION) return false

  if (enemy.diveState === DiveState.PEELING) {
    enemy.diveT += 1 / PEEL_FRAMES
    // Capture peel fraction BEFORE the transition check so the position
    // update always uses the incremented value, not the reset-to-zero value.
    // Without this the enemy snaps back to diveStartX/Y for one frame.
    const peel = Math.min(1, enemy.diveT)
    if (enemy.diveT >= 1) {
      enemy.diveT = 0
      enemy.diveState = DiveState.DIVING
    }
    // During peel: move slightly above current position and to the side
    const side = enemy.col < FORMATION_COLS / 2 ? -1 : 1
    enemy.x = enemy.diveStartX + side * peel * 40
    enemy.y = enemy.diveStartY - peel * 30
    return false
  }

  if (enemy.diveState === DiveState.DIVING) {
    enemy.diveT += 1 / DIVE_FRAMES
    const [p0, p1, p2, p3] = getDivePath(
      enemy.diveStartX,
      enemy.diveStartY - 30,
      enemy.diveTargetX,
      enemy.diveTargetY,
    )
    const pos = cubicBezier(p0, p1, p2, p3, Math.min(1, enemy.diveT))
    enemy.x = pos.x
    enemy.y = pos.y
    if (enemy.diveT >= 1) {
      // Start return path from current position
      enemy.diveT = 0
      enemy.diveState = DiveState.RETURNING
      enemy.diveStartX = enemy.x
      enemy.diveStartY = enemy.y
    }
    return false
  }

  if (enemy.diveState === DiveState.RETURNING) {
    enemy.diveT += 1 / RETURN_FRAMES
    const slot = getFormationSlotPos(enemy.row, enemy.col)
    const goLeft = enemy.col >= FORMATION_COLS / 2
    const [p0, p1, p2, p3] = getReturnPath(
      enemy.diveStartX,
      enemy.diveStartY,
      slot.x,
      slot.y,
      goLeft,
    )
    const pos = cubicBezier(p0, p1, p2, p3, Math.min(1, enemy.diveT))
    enemy.x = pos.x
    enemy.y = pos.y
    if (enemy.diveT >= 1) {
      // Snap to formation
      enemy.x = slot.x
      enemy.y = slot.y
      enemy.diveState = DiveState.FORMATION
      enemy.diveT = 0
      return true
    }
    return false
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

  let x: number
  let y: number
  if (enemy.diveState !== DiveState.FORMATION) {
    // Diving enemies move in world space — no formation offset applied
    x = Math.floor(enemy.x)
    y = Math.floor(enemy.y)
  } else {
    x = Math.floor(enemy.entryComplete ? enemy.x + formationOffsetX : enemy.x)
    y = Math.floor(enemy.y)
  }

  switch (enemy.type) {
    case EnemyType.BEE:
      drawBee(ctx, x, y)
      break
    case EnemyType.BUTTERFLY:
      drawButterfly(ctx, x, y)
      break
    case EnemyType.BOSS:
      drawBoss(ctx, x, y, enemy.hasCaptive)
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

function drawBoss(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hasCaptive: boolean,
): void {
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

  // Draw captive ship below the boss
  if (hasCaptive) {
    drawCaptiveShip(ctx, x, y + s + 14)
  }
}

function drawCaptiveShip(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#00FFFF'
  // Simple mini ship silhouette
  ctx.fillRect(x - 3, y - 8, 6, 14)
  ctx.fillRect(x - 10, y, 20, 6)
  ctx.fillRect(x - 10, y - 4, 6, 6)
  ctx.fillRect(x + 4, y - 4, 6, 6)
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

/**
 * Get the world X of an enemy (accounting for formation drift and dive state).
 */
export function getEnemyWorldX(enemy: Enemy, formationOffsetX: number): number {
  if (enemy.diveState !== DiveState.FORMATION) return enemy.x
  return enemy.entryComplete ? enemy.x + formationOffsetX : enemy.x
}
