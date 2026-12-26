interface BrandMarkProps {
  tone?: 'dark' | 'light'
  compact?: boolean
}

/**
 * Crisp geometric NEXOPS mark: precision "N" vector intersecting an active cobalt/ice node.
 */
export function BrandMark({ tone = 'dark', compact = false }: BrandMarkProps) {
  const strokeColor = tone === 'light' ? '#0B1020' : '#F4F7FC'
  const frameStroke = tone === 'light' ? 'rgba(11, 16, 32, 0.14)' : 'rgba(141, 203, 255, 0.28)'
  const bgFill = tone === 'light' ? '#FFFFFF' : '#111831'

  return (
    <span className={`wordmark ${tone === 'light' ? 'wordmark--light' : ''}`}>
      <span className="wordmark__glyph" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect
            x="0.75"
            y="0.75"
            width="26.5"
            height="26.5"
            rx="6.25"
            fill={bgFill}
            stroke={frameStroke}
            strokeWidth="1.25"
          />
          <path
            d="M8.5 19.5V8.5L19.5 19.5V8.5"
            stroke={strokeColor}
            strokeWidth="2.1"
            strokeLinecap="square"
            strokeLinejoin="bevel"
          />
          <circle cx="19.5" cy="8.5" r="2.35" fill="#315CFF" stroke="#8DCBFF" strokeWidth="0.9" />
        </svg>
      </span>
      {!compact && (
        <span className="wordmark__text">
          <span className="wordmark__name">NEXOPS</span>
          <span className="wordmark__tier">Lite</span>
        </span>
      )}
    </span>
  )
}
