// EnemyType const-object pattern (no enum keyword — erasableSyntaxOnly)
export const EnemyType = {
  BEE: 'bee',
  BUTTERFLY: 'butterfly',
  BOSS: 'boss',
} as const
export type EnemyType = (typeof EnemyType)[keyof typeof EnemyType]

// GameScreen
export const GameScreen = {
  MODE_SELECT: 'mode_select',
  PLAYING: 'playing',
  GAME_OVER: 'game_over',
} as const
export type GameScreen = (typeof GameScreen)[keyof typeof GameScreen]

// GameMode
export const GameMode = {
  CLASSIC: 'classic',
  DAILY: 'daily',
} as const
export type GameMode = (typeof GameMode)[keyof typeof GameMode]

// Direction
export const Direction = {
  LEFT: 'left',
  RIGHT: 'right',
  NONE: 'none',
} as const
export type Direction = (typeof Direction)[keyof typeof Direction]

// Enemy dive-bomb state machine
export const DiveState = {
  FORMATION: 'formation',
  PEELING: 'peeling',
  DIVING: 'diving',
  RETURNING: 'returning',
} as const
export type DiveState = (typeof DiveState)[keyof typeof DiveState]

export interface Vec2 {
  x: number
  y: number
}

export interface Star {
  x: number
  y: number
  size: number
  speed: number
  layer: 0 | 1  // 0 = slow, 1 = fast
}

export interface Bullet {
  x: number
  y: number
  active: boolean
}

export interface EnemyBullet {
  x: number
  y: number
  active: boolean
  speed: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number   // frames remaining
  maxLife: number
}

export interface ScorePopup {
  x: number
  y: number
  text: string
  life: number   // frames remaining
}

export interface TractorBeam {
  active: boolean
  bossId: number
  x: number      // center x of beam origin (boss position)
  y: number      // top y of beam (boss y)
  width: number  // current width (expands/contracts)
  life: number   // frames remaining
}

export interface Enemy {
  id: number
  type: EnemyType
  x: number
  y: number
  alive: boolean
  // Formation slot
  row: number
  col: number
  // Entry path state
  entryComplete: boolean
  pathT: number          // 0..1 progress along entry path
  entryDelay: number     // frames to wait before starting entry
  // Dive-bomb state machine
  diveState: DiveState
  diveT: number          // 0..1 progress along dive bezier
  diveTargetX: number    // player x captured at dive start
  diveTargetY: number    // player y captured at dive start
  diveStartX: number     // where dive began (world coords)
  diveStartY: number     // where dive began (world coords)
  // Whether this boss has already used its tractor beam this wave
  tractorBeamUsed: boolean
  // Whether this boss has a captured ship attached
  hasCaptive: boolean
}

export interface GameState {
  screen: GameScreen
  mode: GameMode | null
  score: number
  lives: number
  wave: number
  player: {
    x: number
    y: number
    invincibleFrames: number  // frames of post-hit invincibility remaining
    isDual: boolean           // dual ship mode (captured ship merged back)
    capturedById: number | null  // enemy id that captured this ship (-1 = none)
  }
  bullet: Bullet
  bullet2: Bullet            // second bullet for dual ship
  enemyBullets: EnemyBullet[]
  enemies: Enemy[]
  formationOffsetX: number
  formationTime: number
  allEnemiesEntered: boolean
  particles: Particle[]
  scorePopups: ScorePopup[]
  tractorBeam: TractorBeam | null
  waveClearPause: number     // countdown frames before next wave starts
  challengeBonusActive: boolean  // true if no enemies have dived this wave yet
  highScore: number
  lastWaveDiveCount: number  // how many enemies dived this wave
}
