import { GameMode } from '../game/types.ts'

interface ModeSelectorProps {
  onSelect: (mode: GameMode) => void
}

export function ModeSelector({ onSelect }: ModeSelectorProps) {
  return (
    <div
      className="mode-selector"
      role="dialog"
      aria-label="Select game mode"
      aria-modal="true"
    >
      <div className="mode-selector__inner">
        <h1 className="mode-selector__title">GALAGA REBORN</h1>
        <p className="mode-selector__subtitle">SELECT MODE</p>

        <div className="mode-selector__buttons">
          <button
            className="mode-btn mode-btn--classic"
            onClick={() => onSelect(GameMode.CLASSIC)}
            aria-label="Classic mode — infinite waves"
          >
            <span className="mode-btn__label">CLASSIC</span>
            <span className="mode-btn__desc">Infinite waves</span>
          </button>

          <button
            className="mode-btn mode-btn--daily"
            onClick={() => onSelect(GameMode.DAILY)}
            aria-label="Daily Wave Challenge — one fixed wave per day"
          >
            <span className="mode-btn__label">DAILY WAVE</span>
            <span className="mode-btn__desc">One wave · Daily challenge</span>
          </button>
        </div>

        <p className="mode-selector__controls">
          Arrow keys to move &nbsp;·&nbsp; Z or Space to shoot
        </p>
      </div>
    </div>
  )
}
