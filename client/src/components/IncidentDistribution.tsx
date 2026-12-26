import { BarChart3 } from 'lucide-react'
import { type Incident, SEVERITY_OPTIONS, STATUS_OPTIONS } from '../api/incidents'

interface IncidentDistributionProps {
  incidents: Incident[]
  loading: boolean
}

const STATUS_COLORS: Record<string, string> = {
  Open: 'var(--state-amber-dot)',
  Investigating: 'var(--state-cobalt-dot)',
  Resolved: 'var(--state-green-dot)',
}

const SEVERITY_COLORS: Record<string, string> = {
  Critical: 'var(--state-critical-dot)',
  High: 'var(--state-amber-dot)',
  Medium: 'var(--state-cobalt-dot)',
  Low: 'var(--state-neutral-dot)',
}

export function IncidentDistribution({ incidents, loading }: IncidentDistributionProps) {
  const total = incidents.length

  return (
    <section className="panel">
      <div className="panel__header">
        <div className="panel__titles">
          <h2 className="panel__title">Distribution</h2>
          <p className="panel__subtitle">Status and severity breakdown from live records</p>
        </div>
        {!loading && total > 0 && (
          <span className="panel__count">{total} {total === 1 ? 'record' : 'records'}</span>
        )}
      </div>

      {loading ? (
        <div className="skeleton-stack" aria-label="Loading breakdown">
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-line--short" />
          <div className="skeleton-line" />
        </div>
      ) : total === 0 ? (
        <div className="state-empty">
          <div className="state-empty__icon" aria-hidden="true">
            <BarChart3 size={17} />
          </div>
          <p className="state-empty__title">No records to analyze yet</p>
          <p className="state-empty__desc">
            Create an incident to populate status and severity breakdowns.
          </p>
        </div>
      ) : (
        <div className="panel__body distribution distribution--split">
          <div className="distribution__section">
            <div className="distribution__head">
              <span className="distribution__label">By status</span>
              <span className="distribution__total">{total} total</span>
            </div>
            <div className="segmented-bar" role="img" aria-label="Incident status distribution">
              {STATUS_OPTIONS.map((status) => {
                const count = incidents.filter((item) => item.status === status).length
                if (count === 0) return null
                const pct = (count / total) * 100
                return (
                  <span
                    key={status}
                    className="segmented-bar__seg"
                    title={`${status}: ${count} (${Math.round(pct)}%)`}
                    style={{ width: `${pct}%`, background: STATUS_COLORS[status] }}
                  />
                )
              })}
            </div>
            <div className="distribution__legend">
              {STATUS_OPTIONS.map((status) => {
                const count = incidents.filter((item) => item.status === status).length
                const pct = total > 0 ? Math.round((count / total) * 100) : 0
                return (
                  <div className="legend-item" key={status}>
                    <span
                      className="legend-item__dot"
                      style={{ background: STATUS_COLORS[status] }}
                      aria-hidden="true"
                    />
                    <span className="legend-item__name">{status}</span>
                    <span className="legend-item__count">{count}</span>
                    <span className="legend-item__pct">{pct}%</span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="distribution__section distribution__section--divided">
            <div className="distribution__head">
              <span className="distribution__label">By severity</span>
              <span className="distribution__total">All logged</span>
            </div>
            <div className="severity-bars">
              {SEVERITY_OPTIONS.map((severity) => {
                const count = incidents.filter((item) => item.severity === severity).length
                const pct = total > 0 ? (count / total) * 100 : 0
                return (
                  <div className="severity-bar-row" key={severity}>
                    <span className="severity-bar-row__label">{severity}</span>
                    <span className="severity-bar-row__track">
                      <span
                        className="severity-bar-row__fill"
                        style={{
                          width: `${pct}%`,
                          background: SEVERITY_COLORS[severity],
                        }}
                      />
                    </span>
                    <span className="severity-bar-row__count">{count}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
