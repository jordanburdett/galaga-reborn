import { useEffect, useRef } from 'react'
import { GameEngine } from '../game/GameEngine.ts'
import { GameMode } from '../game/types.ts'
import { CANVAS_W, CANVAS_H } from '../game/constants.ts'

interface GameCanvasProps {
  mode: GameMode
  onGameEnd?: (score: number) => void
  onEngineReady?: (engine: GameEngine) => void
}

export function GameCanvas({ mode, onGameEnd, onEngineReady }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GameEngine | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const engine = new GameEngine(canvas)
    engineRef.current = engine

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
  }, [mode, onGameEnd, onEngineReady])

  return (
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
  )
}
