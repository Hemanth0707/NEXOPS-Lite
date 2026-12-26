import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

interface StatusBannerProps {
  variant: 'error' | 'success' | 'neutral'
  message: string
  onRetry?: () => void
  onDismiss?: () => void
  retryLabel?: string
}

export function StatusBanner({
  variant,
  message,
  onRetry,
  onDismiss,
  retryLabel = 'Retry',
}: StatusBannerProps) {
  const Icon =
    variant === 'error' ? AlertCircle : variant === 'success' ? CheckCircle2 : Info

  return (
    <div
      className={`banner banner--${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <span className="banner__content">
        <Icon size={15} aria-hidden="true" />
        <span>{message}</span>
      </span>
      {(onRetry || onDismiss) && (
        <span className="banner__actions">
          {onRetry && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
              {retryLabel}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              className="banner__dismiss"
              onClick={onDismiss}
              aria-label="Dismiss message"
            >
              <X size={14} />
            </button>
          )}
        </span>
      )}
    </div>
  )
}
