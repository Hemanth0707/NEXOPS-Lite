import { type FormEvent, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import {
  type CreateIncidentPayload,
  type IncidentSeverity,
  type IncidentStatus,
  SEVERITY_OPTIONS,
  STATUS_OPTIONS,
} from '../api/incidents'
import { extractApiErrorMessage } from '../api/client'
import { StatusBanner } from './StatusBanner'

interface ReportIncidentDialogProps {
  open: boolean
  onClose: () => void
  onCreate: (payload: CreateIncidentPayload) => Promise<void>
  onSuccess: (message: string) => void
}

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

export function ReportIncidentDialog({
  open,
  onClose,
  onCreate,
  onSuccess,
}: ReportIncidentDialogProps) {
  const [title, setTitle] = useState('')
  const [service, setService] = useState('')
  const [severity, setSeverity] = useState<IncidentSeverity>('Medium')
  const [status, setStatus] = useState<IncidentStatus>('Open')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [invalidFields, setInvalidFields] = useState<{ title?: boolean; service?: boolean }>({})

  const dialogRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    submittingRef.current = submitting
  }, [submitting])

  useEffect(() => {
    if (!open) return

    previousFocusRef.current = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const rafId = requestAnimationFrame(() => {
      titleInputRef.current?.focus()
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!submittingRef.current) {
          event.preventDefault()
          onClose()
        }
        return
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        )
        if (focusable.length === 0) return

        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement

        if (event.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            event.preventDefault()
            last.focus()
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      cancelAnimationFrame(rafId)
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [open, onClose])

  if (!open) {
    return null
  }

  const resetForm = () => {
    setTitle('')
    setService('')
    setSeverity('Medium')
    setStatus('Open')
    setError('')
    setInvalidFields({})
  }

  const handleClose = () => {
    if (submitting) return
    setError('')
    setInvalidFields({})
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setInvalidFields({})

    const trimmedTitle = title.trim()
    const trimmedService = service.trim()

    if (!trimmedTitle || !trimmedService) {
      setInvalidFields({
        title: !trimmedTitle,
        service: !trimmedService,
      })
      setError('Title and affected service are required.')
      return
    }

    setSubmitting(true)
    try {
      await onCreate({
        title: trimmedTitle,
        service: trimmedService,
        severity,
        status,
      })
      resetForm()
      onSuccess('Incident logged to MongoDB.')
      onClose()
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not create incident.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="drawer-layer" role="presentation">
      <div
        className="drawer-backdrop"
        aria-hidden="true"
        onClick={handleClose}
      />
      <div
        ref={dialogRef}
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-incident-title"
        aria-describedby="report-incident-desc"
      >
        <div className="drawer-header">
          <div className="drawer-header__copy">
            <h2 id="report-incident-title" className="drawer-title">
              Report incident
            </h2>
            <p id="report-incident-desc" className="drawer-subtitle">
              Log an operational issue with severity and initial status.
            </p>
          </div>
          <button
            type="button"
            className="drawer-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close report incident panel"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form
          id="report-incident-form"
          className="drawer-body"
          onSubmit={handleSubmit}
          aria-busy={submitting}
          noValidate
        >
          {error && (
            <StatusBanner
              variant="error"
              message={error}
              onDismiss={() => setError('')}
            />
          )}

          <label className="field">
            <span className="field__label">Incident title</span>
            <input
              ref={titleInputRef}
              type="text"
              name="title"
              className="input"
              placeholder="e.g. Elevated payment latency"
              maxLength={120}
              disabled={submitting}
              aria-invalid={Boolean(invalidFields.title)}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                if (invalidFields.title) {
                  setInvalidFields((prev) => ({ ...prev, title: false }))
                }
                if (error) setError('')
              }}
              required
            />
            <span className="field__hint">{title.length}/120 characters</span>
          </label>

          <label className="field">
            <span className="field__label">Affected service</span>
            <input
              type="text"
              name="service"
              className="input"
              placeholder="e.g. Payment Service"
              disabled={submitting}
              aria-invalid={Boolean(invalidFields.service)}
              value={service}
              onChange={(e) => {
                setService(e.target.value)
                if (invalidFields.service) {
                  setInvalidFields((prev) => ({ ...prev, service: false }))
                }
                if (error) setError('')
              }}
              required
            />
          </label>

          <div className="drawer-row">
            <label className="field">
              <span className="field__label">Severity</span>
              <select
                name="severity"
                className="select"
                disabled={submitting}
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
              >
                {SEVERITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field__label">Initial status</span>
              <select
                name="status"
                className="select"
                disabled={submitting}
                value={status}
                onChange={(e) => setStatus(e.target.value as IncidentStatus)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </form>

        <div className="drawer-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="report-incident-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Saving…
              </>
            ) : (
              'Create incident'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
