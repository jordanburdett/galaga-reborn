import { GameScreen, GameMode, EnemyType, DiveState } from './types.ts'
import type { GameState, TractorBeam } from './types.ts'
import {
  CANVAS_W,
  CANVAS_H,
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
  SCORE_BEE,
  SCORE_BUTTERFLY,
  SCORE_BOSS,
  SCORE_CHALLENGE_BONUS,
  ENEMY_BULLET_W,
  ENEMY_BULLET_H,
  ENEMY_BULLET_MAX,
  ENEMY_BULLET_BASE_SPEED,
  TRACTOR_BEAM_FRAMES,
  TRACTOR_BEAM_BASE_W,
  TRACTOR_BEAM_MAX_W,
  TRACTOR_BEAM_H,
  PARTICLE_COUNT,
  PARTICLE_LIFE,
  SCORE_POPUP_LIFE,
  INVINCIBILITY_FRAMES,
  HITBOX_SHRINK,
  DUAL_SHIP_OFFSET,
  WAVE_CLEAR_PAUSE,
  DIVE_PROB_BASE,
  DIVE_PROB_SCALE,
  DIVE_PROB_MAX,
  BEE_SIZE,
  BUTTERFLY_SIZE,
  BOSS_SIZE,
} from './constants.ts'
import { createStarField, updateStars, drawStars } from './starField.ts'
import {
  createEnemies,
  updateEnemyEntry,
  updateEnemyDive,
  startDive,
  drawEnemy,
  getEnemyWorldX,
} from './enemies.ts'
import type { Star } from './types.ts'
import type { AudioEngine } from './audio.ts'

// Maximum waves for daily challenge mode
export const DAILY_MAX_WAVES = 20

// ---- Pure utility functions (exported for testing) ----

/**
 * AABB overlap test with a shrink factor applied to both boxes.
 * Returns true if the two axis-aligned bounding boxes overlap.
 * boxA: center (ax, ay), half-size (ahw, ahh)
 * boxB: center (bx, by), half-size (bhw, bhh)
 */
export function aabbOverlap(
  ax: number, ay: number, ahw: number, ahh: number,
  bx: number, by: number, bhw: number, bhh: number,
  shrink = HITBOX_SHRINK,
): boolean {
  const saw = ahw * shrink
  const sah = ahh * shrink
  const sbw = bhw * shrink
  const sbh = bhh * shrink
  return (
    Math.abs(ax - bx) < saw + sbw &&
    Math.abs(ay - by) < sah + sbh
  )
}

/**
 * Check if a point (px, py) is inside the tractor beam rectangle.
 * Beam rect: center x = beam.x, top y = beam.y, width = beam.width, height = TRACTOR_BEAM_H
 */
export function tractorBeamHit(
  beam: TractorBeam,
  px: number,
  py: number,
): boolean {
  const halfW = beam.width / 2
  return (
    px >= beam.x - halfW &&
    px <= beam.x + halfW &&
    py >= beam.y &&
    py <= beam.y + TRACTOR_BEAM_H
  )
}

/**
 * Return bullet X positions for dual ship mode.
 * In dual mode: two ships side by side, each fires from center.
 * Returns [leftBulletX, rightBulletX]
 */
export function dualShipBulletPositions(
  playerX: number,
): [number, number] {
  return [
    playerX - DUAL_SHIP_OFFSET,
    playerX + DUAL_SHIP_OFFSET,
  ]
}

/**
 * Wave difficulty scaling: dive probability and enemy bullet speed for a given wave.
 */
export function waveDifficulty(wave: number): { diveProbability: number; enemyBulletSpeed: number } {
  const diveProbability = Math.min(DIVE_PROB_BASE + wave * DIVE_PROB_SCALE, DIVE_PROB_MAX)
  const enemyBulletSpeed = ENEMY_BULLET_BASE_SPEED + wave * 0.1
  return { diveProbability, enemyBulletSpeed }
}

// ---- GameEngine class ----

export class GameEngine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private rafId: number | null = null
  private lastTimestamp = 0
  private accumulator = 0
  private frameCount = 0

  // Callback for game over. Second arg: wave player died on (null = completed all waves)
  onGameEnd: ((score: number, diedOnWave: number | null) => void) | null = null

  // Mutable game state (useRef pattern — not React state)
  state: GameState

  // Star field (kept separate for easy testing access)
  stars: Star[]

  // Audio engine (optional — injected from outside)
  audio: AudioEngine | null = null

  // Input state
  private keysDown = new Set<string>()
  private shootPressed = false
  // Touch-injected movement delta (pixels, applied once per frame)
  private touchDeltaX = 0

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

  private loadHighScore(): number {
    try {
      const saved = localStorage.getItem('galaga-reborn-highscore')
      return saved ? parseInt(saved, 10) : 0
    } catch {
      return 0
    }
  }

  private saveHighScore(score: number): void {
    try {
      if (score > this.state.highScore) {
        localStorage.setItem('galaga-reborn-highscore', String(score))
        this.state.highScore = score
      }
    } catch {
      // Storage unavailable — silently ignore
    }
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
        invincibleFrames: 0,
        isDual: false,
        capturedById: null,
      },
      bullet: { x: 0, y: 0, active: false },
      bullet2: { x: 0, y: 0, active: false },
      enemyBullets: [],
      enemies: [],
      formationOffsetX: 0,
      formationTime: 0,
      allEnemiesEntered: false,
      particles: [],
      scorePopups: [],
      tractorBeam: null,
      waveClearPause: 0,
      challengeBonusActive: true,
      highScore: this.loadHighScore(),
      lastWaveDiveCount: 0,
    }
  }

  startGame(mode: GameMode): void {
    const highScore = this.loadHighScore()
    this.state = {
      ...this.createInitialState(),
      screen: GameScreen.PLAYING,
      mode,
      enemies: createEnemies(),
      highScore,
    }
    this.frameCount = 0
    this.stars = createStarField()
  }

  /**
   * Inject a touch movement delta (called from TouchControls).
   * Accumulated into the next update tick.
   */
  applyTouchDelta(dx: number): void {
    this.touchDeltaX += dx
  }

  /**
   * Trigger a fire from touch input.
   */
  touchFire(): void {
    this.shootPressed = true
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

    // Wave clear pause — wait before spawning next wave
    if (this.state.waveClearPause > 0) {
      this.state.waveClearPause--
      updateStars(this.stars)
      this.updateParticles()
      this.updateScorePopups()
      if (this.state.waveClearPause === 0) {
        this.startNextWave()
      }
      return
    }

    this.updatePlayer()
    this.updateBullet()
    this.updateEnemies()
    this.updateEnemyBullets()
    this.updateFormation()
    this.updateTractorBeam()
    this.updateParticles()
    this.updateScorePopups()
    updateStars(this.stars)

    // Check wave clear
    this.checkWaveClear()

    // Reset shoot pressed after consuming it
    this.shootPressed = false
  }

  private updatePlayer(): void {
    const { player } = this.state
    const minX = player.isDual ? PLAYER_W / 2 + DUAL_SHIP_OFFSET : PLAYER_W / 2
    const maxX = player.isDual ? CANVAS_W - PLAYER_W / 2 - DUAL_SHIP_OFFSET : CANVAS_W - PLAYER_W / 2

    // Keyboard input
    if (this.keysDown.has('ArrowLeft')) {
      player.x = Math.max(minX, player.x - PLAYER_SPEED)
    } else if (this.keysDown.has('ArrowRight')) {
      player.x = Math.min(maxX, player.x + PLAYER_SPEED)
    }

    // Touch drag delta (accumulated from TouchControls)
    if (this.touchDeltaX !== 0) {
      player.x = Math.max(minX, Math.min(maxX, player.x + this.touchDeltaX))
      this.touchDeltaX = 0
    }

    // Decrement invincibility
    if (player.invincibleFrames > 0) {
      player.invincibleFrames--
    }

    // Shoot
    if (this.shootPressed) {
      if (!this.state.bullet.active) {
        this.state.bullet = {
          x: player.isDual ? player.x - DUAL_SHIP_OFFSET : player.x,
          y: player.y - PLAYER_H / 2,
          active: true,
        }
        this.audio?.playShoot()
      }
      if (player.isDual && !this.state.bullet2.active) {
        this.state.bullet2 = {
          x: player.x + DUAL_SHIP_OFFSET,
          y: player.y - PLAYER_H / 2,
          active: true,
        }
      }
    }
  }

  private updateBullet(): void {
    this.advanceBullet(this.state.bullet)
    if (this.state.player.isDual) {
      this.advanceBullet(this.state.bullet2)
    }
  }

  private advanceBullet(bullet: { x: number; y: number; active: boolean }): void {
    if (!bullet.active) return

    bullet.y -= BULLET_SPEED

    // Despawn when off-screen
    if (bullet.y + BULLET_H < 0) {
      bullet.active = false
      return
    }

    // Check enemy collision (AABB, 80% hitbox)
    for (const enemy of this.state.enemies) {
      if (!enemy.alive) continue
      const ex = getEnemyWorldX(enemy, this.state.formationOffsetX)
      const ey = enemy.y
      const halfSize = this.getEnemyHalfSize(enemy.type)

      if (aabbOverlap(
        bullet.x, bullet.y + BULLET_H / 2, BULLET_W / 2, BULLET_H / 2,
        ex, ey, halfSize, halfSize,
      )) {
        const isBossWithCaptive = enemy.type === EnemyType.BOSS && enemy.hasCaptive

        enemy.alive = false
        bullet.active = false

        // Spawn particles and score popup
        this.spawnParticles(ex, ey)
        this.audio?.playExplosion()

        // If boss had a captive, free the captive ship
        if (isBossWithCaptive) {
          this.freeCaptiveShip(enemy.id)
        }

        this.addScore(enemy.type, ex, ey)
        break
      }
    }
  }

  private getEnemyHalfSize(type: EnemyType): number {
    switch (type) {
      case EnemyType.BEE: return BEE_SIZE
      case EnemyType.BUTTERFLY: return BUTTERFLY_SIZE
      case EnemyType.BOSS: return BOSS_SIZE
    }
  }

  private freeCaptiveShip(bossId: number): void {
    // Player state was captured by this boss — free it
    if (this.state.player.capturedById === bossId) {
      this.state.player.capturedById = null
      this.state.player.isDual = true
      this.state.player.invincibleFrames = INVINCIBILITY_FRAMES
    }
  }

  private addScore(type: EnemyType, x: number, y: number): void {
    let points: number
    switch (type) {
      case EnemyType.BEE: points = SCORE_BEE; break
      case EnemyType.BUTTERFLY: points = SCORE_BUTTERFLY; break
      case EnemyType.BOSS: points = SCORE_BOSS; break
      default: points = 10
    }
    this.state.score += points
    this.spawnScorePopup(x, y, `+${points}`)

    if (this.state.score > this.state.highScore) {
      this.saveHighScore(this.state.score)
    }
  }

  private updateEnemies(): void {
    let livingCount = 0
    let allIn = true
    const { diveProbability } = waveDifficulty(this.state.wave)
    // Cache before the loop to avoid O(n²) re-filtering on every enemy iteration.
    const activeBulletCount = this.state.enemyBullets.filter(b => b.active).length

    for (const enemy of this.state.enemies) {
      if (!enemy.alive) continue
      livingCount++

      if (!enemy.entryComplete) {
        updateEnemyEntry(enemy, this.frameCount)
        if (!enemy.entryComplete) allIn = false
        continue
      }

      // Handle dive state machine
      if (enemy.diveState !== DiveState.FORMATION) {
        const returned = updateEnemyDive(enemy)
        if (returned) {
          // Enemy returned to formation — nothing extra needed
        }
        continue
      }

      // Decide if this enemy should dive (only when all enemies have entered)
      if (
        this.state.allEnemiesEntered &&
        this.state.waveClearPause === 0 &&
        this.frameCount % 60 === (enemy.id % 60)  // stagger dive decisions
      ) {
        const roll = Math.random()
        if (roll < diveProbability / 60) {
          // Boss galaga: try to fire tractor beam instead of plain dive
          if (
            enemy.type === EnemyType.BOSS &&
            !enemy.tractorBeamUsed &&
            this.state.tractorBeam === null
          ) {
            const bossX = getEnemyWorldX(enemy, this.state.formationOffsetX)
            this.state.tractorBeam = {
              active: true,
              bossId: enemy.id,
              x: bossX,
              y: enemy.y,
              width: TRACTOR_BEAM_BASE_W,
              life: TRACTOR_BEAM_FRAMES,
            }
            enemy.tractorBeamUsed = true
            this.audio?.playTractorBeamStart()
            this.state.lastWaveDiveCount++
            this.state.challengeBonusActive = false
            startDive(enemy, this.state.player.x, this.state.player.y, this.state.formationOffsetX)
          } else if (enemy.type !== EnemyType.BOSS || enemy.tractorBeamUsed) {
            // Regular dive
            this.state.lastWaveDiveCount++
            this.state.challengeBonusActive = false
            startDive(enemy, this.state.player.x, this.state.player.y, this.state.formationOffsetX)
          }
        }
      }

      // Enemy shooting (only when in formation and all entered)
      if (
        this.state.allEnemiesEntered &&
        activeBulletCount < ENEMY_BULLET_MAX &&
        this.frameCount % 90 === (enemy.id % 90) &&
        Math.random() < 0.15
      ) {
        const { enemyBulletSpeed } = waveDifficulty(this.state.wave)
        const ex = getEnemyWorldX(enemy, this.state.formationOffsetX)
        this.state.enemyBullets.push({
          x: ex,
          y: enemy.y + this.getEnemyHalfSize(enemy.type),
          active: true,
          speed: enemyBulletSpeed,
        })
      }
    }

    this.state.allEnemiesEntered = livingCount > 0 && allIn
  }

  private updateEnemyBullets(): void {
    const { player } = this.state

    for (const bullet of this.state.enemyBullets) {
      if (!bullet.active) continue
      bullet.y += bullet.speed

      // Despawn off-screen
      if (bullet.y > CANVAS_H) {
        bullet.active = false
        continue
      }

      // Check collision with player (AABB)
      if (player.invincibleFrames > 0) continue
      if (
        aabbOverlap(
          bullet.x, bullet.y + ENEMY_BULLET_H / 2, ENEMY_BULLET_W / 2, ENEMY_BULLET_H / 2,
          player.x, player.y, PLAYER_W / 2, PLAYER_H / 2,
        )
      ) {
        bullet.active = false
        this.playerHit()
      }
    }

    // Prune inactive bullets to keep array small
    if (this.state.enemyBullets.length > 20) {
      this.state.enemyBullets = this.state.enemyBullets.filter(b => b.active)
    }
  }

  private updateTractorBeam(): void {
    const beam = this.state.tractorBeam
    if (!beam || !beam.active) return

    beam.life--

    // Pulse width: expand for first half, contract for second half
    const halfLife = TRACTOR_BEAM_FRAMES / 2
    if (beam.life > halfLife) {
      const t = 1 - (beam.life - halfLife) / halfLife
      beam.width = TRACTOR_BEAM_BASE_W + (TRACTOR_BEAM_MAX_W - TRACTOR_BEAM_BASE_W) * t
    } else {
      const t = beam.life / halfLife
      beam.width = TRACTOR_BEAM_BASE_W + (TRACTOR_BEAM_MAX_W - TRACTOR_BEAM_BASE_W) * t
    }

    // Update beam position to follow the boss
    const boss = this.state.enemies.find(e => e.id === beam.bossId && e.alive)
    if (boss) {
      beam.x = getEnemyWorldX(boss, this.state.formationOffsetX)
      beam.y = boss.y
    }

    // Check if beam hits the player
    const { player } = this.state
    if (
      player.invincibleFrames === 0 &&
      player.capturedById === null &&
      tractorBeamHit(beam, player.x, player.y)
    ) {
      // Capture player
      player.capturedById = beam.bossId
      // Mark the boss as having a captive
      if (boss) boss.hasCaptive = true
      // Player loses a life and respawns
      this.state.lives--
      this.state.tractorBeam = null

      if (this.state.lives <= 0) {
        this.gameOver()
      } else {
        // Respawn player
        player.x = PLAYER_START_X
        player.y = PLAYER_START_Y
        player.invincibleFrames = INVINCIBILITY_FRAMES
        player.isDual = false
        this.state.bullet.active = false
        this.state.bullet2.active = false
      }
      return
    }

    if (beam.life <= 0) {
      this.audio?.stopTractorBeam()
      this.state.tractorBeam = null
    }
  }

  private playerHit(): void {
    const { player } = this.state

    if (player.isDual) {
      // Dual ship hit: lose dual, return to single
      player.isDual = false
      player.invincibleFrames = INVINCIBILITY_FRAMES
      this.spawnParticles(player.x, player.y)
      this.audio?.playExplosion()
      return
    }

    this.spawnParticles(player.x, player.y)
    this.audio?.playPlayerDeath()
    this.state.lives--

    if (this.state.lives <= 0) {
      this.gameOver()
      return
    }

    // Respawn
    player.x = PLAYER_START_X
    player.y = PLAYER_START_Y
    player.invincibleFrames = INVINCIBILITY_FRAMES
    player.capturedById = null
    this.state.bullet.active = false
    this.state.bullet2.active = false
  }

  private gameOver(): void {
    this.saveHighScore(this.state.score)
    this.state.screen = GameScreen.GAME_OVER
    if (this.onGameEnd) {
      this.onGameEnd(this.state.score, this.state.wave)
    }
  }

  /**
   * Called from daily mode when all 20 waves complete without game over.
   */
  private dailyComplete(): void {
    this.saveHighScore(this.state.score)
    this.state.screen = GameScreen.GAME_OVER
    if (this.onGameEnd) {
      // null diedOnWave = survived all waves
      this.onGameEnd(this.state.score, null)
    }
  }

  private checkWaveClear(): void {
    if (this.state.waveClearPause > 0) return
    const alive = this.state.enemies.filter(e => e.alive)
    if (alive.length === 0) {
      // Award challenge bonus if no enemies dived
      if (this.state.challengeBonusActive) {
        this.state.score += SCORE_CHALLENGE_BONUS
        this.spawnScorePopup(CANVAS_W / 2, CANVAS_H / 2, `CHALLENGE BONUS +${SCORE_CHALLENGE_BONUS}`)
      }
      this.audio?.playWaveClear()
      this.state.waveClearPause = WAVE_CLEAR_PAUSE
    }
  }

  private startNextWave(): void {
    // In daily mode, end game when all 20 waves are cleared
    if (this.state.mode === GameMode.DAILY && this.state.wave >= DAILY_MAX_WAVES) {
      this.dailyComplete()
      return
    }

    this.state.wave++
    this.state.enemies = createEnemies()
    this.frameCount = 0
    this.state.allEnemiesEntered = false
    this.state.tractorBeam = null
    this.state.enemyBullets = []
    this.state.challengeBonusActive = true
    this.state.lastWaveDiveCount = 0
    // Reset boss tractor beam used flag handled by new enemy roster
  }

  private updateFormation(): void {
    this.state.formationTime += FRAME_MS
    this.state.formationOffsetX =
      FORMATION_DRIFT_AMPLITUDE *
      Math.sin(this.state.formationTime * FORMATION_DRIFT_FREQUENCY)
  }

  private spawnParticles(x: number, y: number): void {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2
      const speed = 1.5 + Math.random() * 2
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: PARTICLE_LIFE,
        maxLife: PARTICLE_LIFE,
      })
    }
  }

  private updateParticles(): void {
    for (const p of this.state.particles) {
      if (p.life <= 0) continue
      p.x += p.vx
      p.y += p.vy
      p.life--
    }
    // Prune dead particles
    if (this.state.particles.length > 200) {
      this.state.particles = this.state.particles.filter(p => p.life > 0)
    }
  }

  private spawnScorePopup(x: number, y: number, text: string): void {
    this.state.scorePopups.push({ x, y, text, life: SCORE_POPUP_LIFE })
  }

  private updateScorePopups(): void {
    for (const p of this.state.scorePopups) {
      if (p.life <= 0) continue
      p.y -= 0.5
      p.life--
    }
    if (this.state.scorePopups.length > 30) {
      this.state.scorePopups = this.state.scorePopups.filter(p => p.life > 0)
    }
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
      this.renderBullets()
      this.renderEnemies()
      this.renderEnemyBullets()
      this.renderTractorBeam()
      this.renderParticles()
      this.renderScorePopups()

      if (this.state.waveClearPause > 0) {
        this.renderWaveClearMessage()
      }
    }
  }

  private renderPlayer(): void {
    const { player } = this.state

    // Invincibility blink: only render on even frames
    if (player.invincibleFrames > 0 && this.frameCount % 4 < 2) return

    const x = Math.floor(player.x)
    const y = Math.floor(player.y)

    if (player.isDual) {
      drawPlayerShip(this.ctx, x - DUAL_SHIP_OFFSET, y)
      drawPlayerShip(this.ctx, x + DUAL_SHIP_OFFSET, y)
    } else {
      drawPlayerShip(this.ctx, x, y)
    }
  }

  private renderBullets(): void {
    this.renderSingleBullet(this.state.bullet)
    if (this.state.player.isDual) {
      this.renderSingleBullet(this.state.bullet2)
    }
  }

  private renderSingleBullet(bullet: { x: number; y: number; active: boolean }): void {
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

  private renderEnemyBullets(): void {
    this.ctx.fillStyle = '#FFBF00'  // amber
    for (const bullet of this.state.enemyBullets) {
      if (!bullet.active) continue
      this.ctx.fillRect(
        Math.floor(bullet.x - ENEMY_BULLET_W / 2),
        Math.floor(bullet.y),
        ENEMY_BULLET_W,
        ENEMY_BULLET_H,
      )
    }
  }

  private renderTractorBeam(): void {
    const beam = this.state.tractorBeam
    if (!beam || !beam.active) return

    const alpha = Math.min(1, beam.life / (TRACTOR_BEAM_FRAMES * 0.2))
    this.ctx.save()
    this.ctx.globalAlpha = alpha * 0.6

    // Outer beam glow (wider, semi-transparent)
    const gradient = this.ctx.createLinearGradient(
      beam.x, beam.y,
      beam.x, beam.y + TRACTOR_BEAM_H,
    )
    gradient.addColorStop(0, '#00FF88')
    gradient.addColorStop(0.5, '#00DDFF')
    gradient.addColorStop(1, 'rgba(0,200,255,0)')

    this.ctx.fillStyle = gradient
    this.ctx.fillRect(
      Math.floor(beam.x - beam.width / 2),
      Math.floor(beam.y),
      Math.ceil(beam.width),
      TRACTOR_BEAM_H,
    )

    // Inner bright core
    this.ctx.globalAlpha = alpha * 0.9
    this.ctx.fillStyle = '#AAFFEE'
    const coreW = Math.max(2, beam.width * 0.2)
    this.ctx.fillRect(
      Math.floor(beam.x - coreW / 2),
      Math.floor(beam.y),
      Math.ceil(coreW),
      TRACTOR_BEAM_H,
    )

    this.ctx.restore()
  }

  private renderParticles(): void {
    for (const p of this.state.particles) {
      if (p.life <= 0) continue
      const alpha = p.life / p.maxLife
      this.ctx.globalAlpha = alpha
      this.ctx.fillStyle = '#FF8800'
      this.ctx.fillRect(Math.floor(p.x - 1), Math.floor(p.y - 1), 2, 2)
    }
    this.ctx.globalAlpha = 1
  }

  private renderScorePopups(): void {
    this.ctx.save()
    this.ctx.font = '10px monospace'
    this.ctx.textAlign = 'center'
    for (const p of this.state.scorePopups) {
      if (p.life <= 0) continue
      const alpha = p.life / SCORE_POPUP_LIFE
      this.ctx.globalAlpha = alpha
      this.ctx.fillStyle = '#FFFFFF'
      this.ctx.fillText(p.text, Math.floor(p.x), Math.floor(p.y))
    }
    this.ctx.restore()
  }

  private renderWaveClearMessage(): void {
    this.ctx.save()
    this.ctx.font = 'bold 24px monospace'
    this.ctx.textAlign = 'center'
    this.ctx.fillStyle = '#00FFFF'
    this.ctx.globalAlpha = 0.8
    this.ctx.fillText(`WAVE ${this.state.wave} CLEAR`, CANVAS_W / 2, CANVAS_H / 2)
    this.ctx.restore()
  }
}

/**
 * Draw the player ship as a cyan pixel-art silhouette.
 * Extracted as a standalone function for testability.
 */
function drawPlayerShip(ctx: CanvasRenderingContext2D, x: number, y: number): void {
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
