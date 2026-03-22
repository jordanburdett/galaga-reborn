import { useState } from 'react'
import type { DailyResult } from '../game/daily.ts'
import { buildEmojiGrid, buildShareText } from '../game/daily.ts'

interface DailyResultCardProps {
  result: DailyResult
  onPlayClassic: () => void
}

/**
 * Shown when the player has already completed today's Daily Wave Challenge.
 * Displays waves completed, score, emoji grid, and a share button.
 */
export function DailyResultCard({ result, onPlayClassic }: DailyResultCardProps) {
  const [copied, setCopied] = useState(false)
  const emojis = buildEmojiGrid(result)

  const handleShare = async () => {
    const text = buildShareText(result)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for browsers without clipboard API
      const el = document.createElement('textarea')
      el.value = text
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const date = result.date
  const formattedDate = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`

  return (
    <div
      className="daily-result"
      role="dialog"
      aria-label="Daily Wave Challenge Result"
      aria-modal="true"
    >
      <div className="daily-result__inner">
        <h1 className="daily-result__title">DAILY WAVE</h1>
        <p className="daily-result__date">{formattedDate}</p>

        <div className="daily-result__stats">
          <div className="daily-result__stat">
            <span className="daily-result__stat-label">WAVES</span>
            <span className="daily-result__stat-value">
              {result.wavesCompleted}/20
            </span>
          </div>
          <div className="daily-result__stat">
            <span className="daily-result__stat-label">SCORE</span>
            <span className="daily-result__stat-value">
              {String(result.score).padStart(6, '0')}
            </span>
          </div>
        </div>

        {/* 4×5 emoji grid */}
        <div className="daily-result__grid" aria-label="Wave results grid" role="img">
          {Array.from({ length: 5 }, (_, row) => (
            <div key={row} className="daily-result__grid-row">
              {emojis.slice(row * 4, row * 4 + 4).map((emoji, col) => (
                <span
                  key={col}
                  className="daily-result__grid-cell"
                  aria-label={
                    emoji === '⭐' ? `Wave ${row * 4 + col + 1}: cleared`
                    : emoji === '💀' ? `Wave ${row * 4 + col + 1}: died`
                    : `Wave ${row * 4 + col + 1}: not reached`
                  }
                >
                  {emoji}
                </span>
              ))}
            </div>
          ))}
        </div>

        <div className="daily-result__buttons">
          <button
            className="daily-result__btn daily-result__btn--share"
            onClick={handleShare}
          >
            {copied ? 'COPIED!' : 'SHARE'}
          </button>
          <button
            className="daily-result__btn daily-result__btn--classic"
            onClick={onPlayClassic}
          >
            PLAY CLASSIC
          </button>
        </div>
      </div>
    </div>
  )
}
