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
  }
  bullet: Bullet
  enemies: Enemy[]
  formationOffsetX: number
  formationTime: number
  allEnemiesEntered: boolean
}
