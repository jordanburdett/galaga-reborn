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

// Score values
export const SCORE_BEE = 100
export const SCORE_BUTTERFLY = 160
export const SCORE_BOSS = 400
export const SCORE_CHALLENGE_BONUS = 10000

// Enemy bullet constants
export const ENEMY_BULLET_W = 2
export const ENEMY_BULLET_H = 6
export const ENEMY_BULLET_MAX = 3
export const ENEMY_BULLET_BASE_SPEED = 3

// Dive-bomb parameters
export const DIVE_FRAMES = 180        // ~3 seconds at 60fps
export const PEEL_FRAMES = 60         // ~1 second to peel off
export const RETURN_FRAMES = 240      // ~4 seconds to return

// Tractor beam
export const TRACTOR_BEAM_FRAMES = 240  // 4 seconds
export const TRACTOR_BEAM_BASE_W = 16
export const TRACTOR_BEAM_MAX_W = 48
export const TRACTOR_BEAM_H = 200       // how far beam extends downward

// Particle system
export const PARTICLE_COUNT = 8
export const PARTICLE_LIFE = 30

// Score popup
export const SCORE_POPUP_LIFE = 60

// Player invincibility frames after hit
export const INVINCIBILITY_FRAMES = 30

// Hitbox shrink factor for AABB collision (80% of sprite size)
export const HITBOX_SHRINK = 0.8

// Dual ship offset
export const DUAL_SHIP_OFFSET = 24

// Wave clear pause frames
export const WAVE_CLEAR_PAUSE = 120

// Wave difficulty: dive probability and bullet speed scaling
export const DIVE_PROB_BASE = 0.3
export const DIVE_PROB_SCALE = 0.02
export const DIVE_PROB_MAX = 0.7
