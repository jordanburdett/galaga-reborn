import { useEffect, useRef } from 'react'
import { GameEngine } from '../game/GameEngine.ts'
import { GameMode } from '../game/types.ts'
import { CANVAS_W, CANVAS_H } from '../game/constants.ts'
import type { AudioEngine } from '../game/audio.ts'
import { TouchControls } from './TouchControls.tsx'

interface GameCanvasProps {
  mode: GameMode
  audio: AudioEngine | null
  onGameEnd?: (score: number, diedOnWave: number | null) => void
  onEngineReady?: (engine: GameEngine) => void
}

export function GameCanvas({ mode, audio, onGameEnd, onEngineReady }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GameEngine | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const engine = new GameEngine(canvas)
    engineRef.current = engine

    // Wire audio engine
    engine.audio = audio

    // Wire game-over callback into engine
    if (onGameEnd) {
      engine.onGameEnd = onGameEnd
    }

    engine.startGame(mode)
    engine.start()
    onEngineReady?.(engine)

    return () => {
      engine.destroy()
      engineRef.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const handleTouchDelta = (dx: number) => {
    engineRef.current?.applyTouchDelta(dx)
  }

  const handleFire = () => {
    engineRef.current?.touchFire()
  }

  return (
    <div style={{ position: 'relative', display: 'inline-block', lineHeight: 0 }}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        aria-label="Galaga Reborn game board"
        role="img"
        style={{
          display: 'block',
          imageRendering: 'pixelated',
          maxWidth: '100%',
          maxHeight: '100vh',
        }}
      />
      <TouchControls onDelta={handleTouchDelta} onFire={handleFire} />
    </div>
  )
}
