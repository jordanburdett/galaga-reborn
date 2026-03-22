interface MuteButtonProps {
  muted: boolean
  onToggle: () => void
}

/**
 * Mute toggle button — top-right corner overlay during gameplay.
 * Also responds to the M key (handled in App.tsx).
 */
export function MuteButton({ muted, onToggle }: MuteButtonProps) {
  return (
    <button
      className="mute-btn"
      onClick={onToggle}
      aria-label={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
      title={muted ? 'Unmute (M)' : 'Mute (M)'}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  )
}
