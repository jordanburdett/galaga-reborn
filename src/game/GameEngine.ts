import { GameScreen, GameMode, Direction, EnemyType } from './types.ts'
import type { GameState } from './types.ts'
import {
  CANVAS_W,
  PLAYER_SPEED,
  PLAYER_W,
  PLAYER_H,
  PLAYER_START_X,
  PLAYER_START_Y,
  BULLET_SPEED,
  BULLET_W,
  BULLET_H,
  FORMATION_DRIFT_AMPLITUDE,
  FORMATION_DRIFT_FREQUENCY,
  FRAME_MS,
} from './constants.ts'
import { createStarField, updateStars, drawStars } from './starField.ts'
import { createEnemies, updateEnemyEntry, drawEnemy } from './enemies.ts'
import type { Star } from './types.ts'

export class GameEngine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private rafId: number | null = null
  private lastTimestamp = 0
  private accumulator = 0
  private frameCount = 0

  // Mutable game state (useRef pattern — not React state)
  state: GameState

  // Star field (kept separate for easy testing access)
  stars: Star[]

  // Input state
  private keysDown = new Set<string>()
  private shootPressed = false

  // Bound event handlers (stored for cleanup)
  private handleKeyDown: (e: KeyboardEvent) => void
  private handleKeyUp: (e: KeyboardEvent) => void

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Failed to get 2D context')
    this.ctx = ctx

    this.stars = createStarField()

    this.state = this.createInitialState()

    this.handleKeyDown = (e: KeyboardEvent) => {
      this.keysDown.add(e.code)
      if (e.code === 'KeyZ' || e.code === 'Space') {
        e.preventDefault()
        this.shootPressed = true
      }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault()
      }
    }

    this.handleKeyUp = (e: KeyboardEvent) => {
      this.keysDown.delete(e.code)
    }

    window.addEventListener('keydown', this.handleKeyDown)
    window.addEventListener('keyup', this.handleKeyUp)
  }

  private createInitialState(): GameState {
    return {
      screen: GameScreen.MODE_SELECT,
      mode: null,
      score: 0,
      lives: 3,
      wave: 1,
      player: {
        x: PLAYER_START_X,
        y: PLAYER_START_Y,
      },
      bullet: { x: 0, y: 0, active: false },
      enemies: [],
      formationOffsetX: 0,
      formationTime: 0,
      allEnemiesEntered: false,
    }
  }

  startGame(mode: GameMode): void {
    this.state = {
      ...this.createInitialState(),
      screen: GameScreen.PLAYING,
      mode,
      enemies: createEnemies(),
    }
    this.frameCount = 0
    this.stars = createStarField()
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    window.removeEventListener('keydown', this.handleKeyDown)
    window.removeEventListener('keyup', this.handleKeyUp)
  }

  start(): void {
    this.lastTimestamp = performance.now()
    this.loop(this.lastTimestamp)
  }

  private loop = (timestamp: number): void => {
    this.rafId = requestAnimationFrame(this.loop)

    const elapsed = timestamp - this.lastTimestamp
    this.lastTimestamp = timestamp

    // Cap delta to avoid spiral of death on tab switch
    const delta = Math.min(elapsed, 100)
    this.accumulator += delta

    // Fixed-step update at 60fps
    while (this.accumulator >= FRAME_MS) {
      this.update()
      this.accumulator -= FRAME_MS
    }

    this.render()
  }

  // ---- UPDATE ----

  private update(): void {
    if (this.state.screen !== GameScreen.PLAYING) return

    this.frameCount++
    this.updatePlayer()
    this.updateBullet()
    this.updateEnemies()
    this.updateFormation()
    updateStars(this.stars)

    // Reset shoot pressed after consuming it
    this.shootPressed = false
  }

  private updatePlayer(): void {
    const { player } = this.state
    let direction: Direction = Direction.NONE

    if (this.keysDown.has('ArrowLeft')) direction = Direction.LEFT
    else if (this.keysDown.has('ArrowRight')) direction = Direction.RIGHT

    if (direction === Direction.LEFT) {
      player.x = Math.max(PLAYER_W / 2, player.x - PLAYER_SPEED)
    } else if (direction === Direction.RIGHT) {
      player.x = Math.min(CANVAS_W - PLAYER_W / 2, player.x + PLAYER_SPEED)
    }

    // Shoot
    if (this.shootPressed && !this.state.bullet.active) {
      this.state.bullet = {
        x: player.x,
        y: player.y - PLAYER_H / 2,
        active: true,
      }
    }
  }

  private updateBullet(): void {
    const { bullet } = this.state
    if (!bullet.active) return

    bullet.y -= BULLET_SPEED

    // Despawn when off-screen
    if (bullet.y + BULLET_H < 0) {
      bullet.active = false
      return
    }

    // Check enemy collision
    for (const enemy of this.state.enemies) {
      if (!enemy.alive) continue
      const ex = enemy.entryComplete ? enemy.x + this.state.formationOffsetX : enemy.x
      const ey = enemy.y
      const dx = bullet.x - ex
      const dy = bullet.y - ey
      const hitRadius = 14
      if (Math.abs(dx) < hitRadius && Math.abs(dy) < hitRadius) {
        enemy.alive = false
        bullet.active = false
        this.addScore(enemy.type)
        break
      }
    }
  }

  private addScore(type: EnemyType): void {
    switch (type) {
      case EnemyType.BEE: this.state.score += 50; break
      case EnemyType.BUTTERFLY: this.state.score += 80; break
      case EnemyType.BOSS: this.state.score += 150; break
      default: this.state.score += 10
    }
  }

  private updateEnemies(): void {
    let livingCount = 0
    let allIn = true
    for (const enemy of this.state.enemies) {
      if (!enemy.alive) continue
      livingCount++
      if (!enemy.entryComplete) {
        updateEnemyEntry(enemy, this.frameCount)
        if (!enemy.entryComplete) allIn = false
      }
    }
    // Only mark all-entered when at least one enemy is alive and all living ones have completed entry
    this.state.allEnemiesEntered = livingCount > 0 && allIn
  }

  private updateFormation(): void {
    this.state.formationTime += FRAME_MS
    this.state.formationOffsetX =
      FORMATION_DRIFT_AMPLITUDE *
      Math.sin(this.state.formationTime * FORMATION_DRIFT_FREQUENCY)
  }

  // ---- RENDER ----

  private render(): void {
    const { ctx, canvas } = this
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Background
    ctx.fillStyle = '#000010'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    drawStars(ctx, this.stars)

    if (this.state.screen === GameScreen.PLAYING) {
      this.renderPlayer()
      this.renderBullet()
      this.renderEnemies()
      // HUD is rendered by the React overlay (HUD.tsx)
    }
  }

  private renderPlayer(): void {
    const { player } = this.state
    const x = Math.floor(player.x)
    const y = Math.floor(player.y)

    // Cyan pixel-art silhouette
    ctx_drawPlayer(this.ctx, x, y)
  }

  private renderBullet(): void {
    const { bullet } = this.state
    if (!bullet.active) return

    this.ctx.fillStyle = '#FFFF00'
    this.ctx.fillRect(
      Math.floor(bullet.x - BULLET_W / 2),
      Math.floor(bullet.y),
      BULLET_W,
      BULLET_H,
    )
  }

  private renderEnemies(): void {
    for (const enemy of this.state.enemies) {
      drawEnemy(this.ctx, enemy, this.state.formationOffsetX)
    }
  }
}

/**
 * Draw the player ship as a cyan pixel-art silhouette.
 * Extracted as a standalone function for testability.
 */
function ctx_drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const hw = PLAYER_W / 2
  const hh = PLAYER_H / 2

  ctx.fillStyle = '#00FFFF'  // cyan

  // Main fuselage (center column)
  ctx.fillRect(x - 3, y - hh, 6, PLAYER_H)

  // Wing spread
  ctx.fillRect(x - hw, y, PLAYER_W, 8)

  // Wing tips (upswept)
  ctx.fillRect(x - hw, y - 4, 6, 8)
  ctx.fillRect(x + hw - 6, y - 4, 6, 8)

  // Nose
  ctx.fillRect(x - 2, y - hh - 4, 4, 6)

  // Engine glow
  ctx.fillStyle = '#00CCFF'
  ctx.fillRect(x - 6, y + hh - 4, 5, 4)
  ctx.fillRect(x + 1, y + hh - 4, 5, 4)
}
