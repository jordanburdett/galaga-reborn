import { useState, useCallback, useRef, useEffect } from 'react'
import { GameScreen, GameMode } from './game/types.ts'
import type { GameEngine } from './game/GameEngine.ts'
import { AudioEngine } from './game/audio.ts'
import {
  getDailyResult,
  saveDailyResult,
  getTodayDateString,
} from './game/daily.ts'
import type { DailyResult } from './game/daily.ts'
import { GameCanvas } from './components/GameCanvas.tsx'
import { ModeSelector } from './components/ModeSelector.tsx'
import { HUD } from './components/HUD.tsx'
import { MuteButton } from './components/MuteButton.tsx'
import { DailyResultCard } from './components/DailyResultCard.tsx'
import './App.css'

function App() {
  const [screen, setScreen] = useState<GameScreen>(GameScreen.MODE_SELECT)
  const [mode, setMode] = useState<GameMode | null>(null)
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [wave, setWave] = useState(1)
  const [muted, setMuted] = useState(false)
  // null = not played yet; DailyResult = already played today
  const [dailyResult, setDailyResult] = useState<DailyResult | null>(null)
  // Track if daily was just completed this session (to show result card)
  const [showDailyResult, setShowDailyResult] = useState(false)
  // The result for just-finished daily game
  const [currentDailyResult, setCurrentDailyResult] = useState<DailyResult | null>(null)

  // Audio engine (singleton across the session — useState(() => ...) avoids re-creation)
  const [audioEngine] = useState<AudioEngine>(() => new AudioEngine())

  // Store the live engine instance so the polling interval can read from it
  const hudIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const engineRef = useRef<GameEngine | null>(null)

  // M key = mute toggle
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        const nowMuted = audioEngine.toggle()
        setMuted(nowMuted)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [audioEngine])

  const handleEngineReady = useCallback((engine: GameEngine) => {
    engineRef.current = engine
  }, [])

  const handleModeSelect = useCallback((selectedMode: GameMode) => {
    // For daily mode: check if already played today
    if (selectedMode === GameMode.DAILY) {
      const existing = getDailyResult()
      if (existing) {
        setDailyResult(existing)
        setShowDailyResult(true)
        return
      }
    }

    setMode(selectedMode)
    setScreen(GameScreen.PLAYING)
    setScore(0)
    setLives(3)
    setWave(1)
    setShowDailyResult(false)

    // Poll engine state for HUD updates
    if (hudIntervalRef.current) clearInterval(hudIntervalRef.current)
    hudIntervalRef.current = setInterval(() => {
      const eng = engineRef.current
      if (eng) {
        setScore(eng.state.score)
        setLives(eng.state.lives)
        setWave(eng.state.wave)
      }
    }, 100)
  }, [])

  const handleGameEnd = useCallback((finalScore: number, diedOnWave: number | null) => {
    if (hudIntervalRef.current) clearInterval(hudIntervalRef.current)
    setScore(finalScore)
    // Read high score from engine state
    const eng = engineRef.current
    if (eng) {
      setHighScore(eng.state.highScore)
    }

    // If daily mode: save result and show result card
    if (mode === GameMode.DAILY) {
      const completedWave = eng?.state.wave ?? 1
      // wavesCompleted = waves fully cleared before dying
      // If diedOnWave is null, all 20 waves cleared
      const wavesCompleted = diedOnWave === null ? 20 : completedWave - 1

      const waveEmojis = Array.from({ length: 20 }, (_, i) => {
        const waveNum = i + 1
        if (waveNum === diedOnWave) return '💀'
        if (waveNum <= wavesCompleted) return '⭐'
        return '⬛'
      })

      const result: DailyResult = {
        date: getTodayDateString(),
        wavesCompleted,
        diedOnWave,
        score: finalScore,
        waveEmojis,
      }

      saveDailyResult(result)
      setCurrentDailyResult(result)
      setShowDailyResult(true)
      setScreen(GameScreen.MODE_SELECT)
      setMode(null)
      return
    }

    setScreen(GameScreen.GAME_OVER)
  }, [mode])

  const handlePlayAgain = useCallback(() => {
    // Restart with same mode
    const currentMode = mode
    setScreen(GameScreen.MODE_SELECT)
    setMode(null)
    // Brief reset then re-select same mode
    if (currentMode !== null) {
      setTimeout(() => {
        setMode(currentMode)
        setScreen(GameScreen.PLAYING)
        setScore(0)
        setLives(3)
        setWave(1)
        // Restart the HUD polling interval so it doesn't freeze on the
        // second play-through with stale values from the previous game.
        if (hudIntervalRef.current) clearInterval(hudIntervalRef.current)
        hudIntervalRef.current = setInterval(() => {
          const eng = engineRef.current
          if (eng) {
            setScore(eng.state.score)
            setLives(eng.state.lives)
            setWave(eng.state.wave)
          }
        }, 100)
      }, 0)
    }
  }, [mode])

  const handleMainMenu = useCallback(() => {
    setScreen(GameScreen.MODE_SELECT)
    setMode(null)
    setShowDailyResult(false)
  }, [])

  const handleMuteToggle = useCallback(() => {
    const nowMuted = audioEngine.toggle()
    setMuted(nowMuted)
  }, [audioEngine])

  const handlePlayClassicFromResult = useCallback(() => {
    setShowDailyResult(false)
    setDailyResult(null)
    handleModeSelect(GameMode.CLASSIC)
  }, [handleModeSelect])

  // Determine which daily result to show (just-finished or pre-existing)
  const resultToShow = currentDailyResult ?? dailyResult

  return (
    <div className="app" aria-label="Galaga Reborn">
      {/* Daily result card — shown when daily already played or just finished */}
      {showDailyResult && resultToShow && (
        <DailyResultCard
          result={resultToShow}
          onPlayClassic={handlePlayClassicFromResult}
        />
      )}

      {!showDailyResult && screen === GameScreen.MODE_SELECT && (
        <ModeSelector onSelect={handleModeSelect} />
      )}

      {screen === GameScreen.PLAYING && mode !== null && (
        <div className="game-wrapper">
          <div className="canvas-container">
            <GameCanvas
              mode={mode}
              audio={audioEngine}
              onGameEnd={handleGameEnd}
              onEngineReady={handleEngineReady}
            />
            <HUD score={score} lives={lives} wave={wave} />
            <MuteButton muted={muted} onToggle={handleMuteToggle} />
          </div>
        </div>
      )}

      {screen === GameScreen.GAME_OVER && !showDailyResult && (
        <div className="game-over" role="dialog" aria-label="Game Over" aria-modal="true">
          <div className="game-over__inner">
            <h1 className="game-over__title">GAME OVER</h1>
            <p className="game-over__score">SCORE: {String(score).padStart(6, '0')}</p>
            <p className="game-over__high-score">
              BEST: {String(highScore).padStart(6, '0')}
            </p>
            <div className="game-over__buttons">
              <button className="game-over__btn" onClick={handlePlayAgain}>
                PLAY AGAIN
              </button>
              <button className="game-over__btn game-over__btn--secondary" onClick={handleMainMenu}>
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
