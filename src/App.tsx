import { useState, useCallback, useRef } from 'react'
import { GameScreen, GameMode } from './game/types.ts'
import type { GameEngine } from './game/GameEngine.ts'
import { GameCanvas } from './components/GameCanvas.tsx'
import { ModeSelector } from './components/ModeSelector.tsx'
import { HUD } from './components/HUD.tsx'
import './App.css'

function App() {
  const [screen, setScreen] = useState<GameScreen>(GameScreen.MODE_SELECT)
  const [mode, setMode] = useState<GameMode | null>(null)
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [wave, setWave] = useState(1)

  // Store the live engine instance so the polling interval can read from it
  const hudIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const engineRef = useRef<GameEngine | null>(null)

  const handleEngineReady = useCallback((engine: GameEngine) => {
    engineRef.current = engine
  }, [])

  const handleModeSelect = useCallback((selectedMode: GameMode) => {
    setMode(selectedMode)
    setScreen(GameScreen.PLAYING)
    setScore(0)
    setLives(3)
    setWave(1)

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

  const handleGameEnd = useCallback((finalScore: number) => {
    if (hudIntervalRef.current) clearInterval(hudIntervalRef.current)
    setScore(finalScore)
    // Read high score from engine state
    const eng = engineRef.current
    if (eng) {
      setHighScore(eng.state.highScore)
    }
    setScreen(GameScreen.GAME_OVER)
  }, [])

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
  }, [])

  return (
    <div className="app" aria-label="Galaga Reborn">
      {screen === GameScreen.MODE_SELECT && (
        <ModeSelector onSelect={handleModeSelect} />
      )}

      {screen === GameScreen.PLAYING && mode !== null && (
        <div className="game-wrapper">
          <div className="canvas-container">
            <GameCanvas mode={mode} onGameEnd={handleGameEnd} onEngineReady={handleEngineReady} />
            <HUD score={score} lives={lives} wave={wave} />
          </div>
        </div>
      )}

      {screen === GameScreen.GAME_OVER && (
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
