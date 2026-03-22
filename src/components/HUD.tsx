interface HUDProps {
  score: number
  lives: number
  wave: number
}

// Small ship icon rendered as an SVG for each life
function ShipIcon() {
  return (
    <svg
      width="20"
      height="16"
      viewBox="0 0 20 16"
      aria-hidden="true"
      style={{ display: 'inline-block' }}
    >
      <polygon points="10,0 14,16 10,12 6,16" fill="#00FFFF" />
    </svg>
  )
}

export function HUD({ score, lives, wave }: HUDProps) {
  return (
    <div
      className="hud"
      aria-label="Game HUD"
      aria-live="polite"
      aria-atomic="false"
    >
      {/* Score — top left */}
      <div className="hud__score">
        <span className="hud__label">SCORE</span>
        <span className="hud__value">{String(score).padStart(6, '0')}</span>
      </div>

      {/* Wave — top right */}
      <div className="hud__wave">
        <span className="hud__label">WAVE</span>
        <span className="hud__value">{String(wave).padStart(2, '0')}</span>
      </div>

      {/* Lives — bottom left */}
      <div className="hud__lives" aria-label={`${lives} lives remaining`}>
        {Array.from({ length: lives }).map((_, i) => (
          <ShipIcon key={i} />
        ))}
      </div>
    </div>
  )
}
