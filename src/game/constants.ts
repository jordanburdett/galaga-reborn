export const CANVAS_W = 800
export const CANVAS_H = 600

// Player
export const PLAYER_SPEED = 4
export const PLAYER_W = 32
export const PLAYER_H = 24
export const PLAYER_Y_OFFSET = 60  // distance from bottom
export const PLAYER_START_X = CANVAS_W / 2
export const PLAYER_START_Y = CANVAS_H - PLAYER_Y_OFFSET

// Bullet
export const BULLET_SPEED = 8
export const BULLET_W = 3
export const BULLET_H = 12

// Star field
export const SLOW_STAR_COUNT = 80
export const FAST_STAR_COUNT = 30
export const SLOW_STAR_SPEED_MIN = 0.3
export const SLOW_STAR_SPEED_MAX = 0.8
export const FAST_STAR_SPEED_MIN = 1.5
export const FAST_STAR_SPEED_MAX = 3.0

// Formation grid
export const FORMATION_COLS = 8
export const FORMATION_ROWS = 5
export const FORMATION_CELL_W = 56
export const FORMATION_CELL_H = 40
export const FORMATION_TOP = 60       // y of first row
export const FORMATION_LEFT = 104     // x of first col

// Formation drift
export const FORMATION_DRIFT_AMPLITUDE = 30
export const FORMATION_DRIFT_FREQUENCY = 0.0008   // radians per ms

// Enemy sizes
export const BEE_SIZE = 10
export const BUTTERFLY_SIZE = 14
export const BOSS_SIZE = 18

// Entry path timing
export const ENTRY_STAGGER_FRAMES = 6  // frames between enemy entry starts

// Target frame rate
export const TARGET_FPS = 60
export const FRAME_MS = 1000 / TARGET_FPS
