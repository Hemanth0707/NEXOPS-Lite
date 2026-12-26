import { ChevronDown, Inbox, Plus, RefreshCw, SearchX } from 'lucide-react'
import { type Incident, type IncidentStatus, STATUS_OPTIONS } from '../api/incidents'
import { StatusBanner } from './StatusBanner'

interface IncidentsTableProps {
  title: string
  subtitle?: string
  incidents: Incident[]
  totalCount: number
  searchQuery?: string
  loading: boolean
  error: string
  statusMessage: string
  updatingId: string | null
  onRefresh: () => void
  onStatusChange: (id: string, status: IncidentStatus) => void
  onDismissStatus: () => void
  onDismissError: () => void
  onReportIncident?: () => void
  onClearSearch?: () => void
  headerAction?: React.ReactNode
}

const formatDate = (value?: string) => {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const statusSelectClass = (status: IncidentStatus) =>
  `status-select status-select--${status.toLowerCase()}`

export function IncidentsTable({
  title,
  subtitle,
  incidents,
  totalCount,
  searchQuery = '',
  loading,
  error,
  statusMessage,
  updatingId,
  onRefresh,
  onStatusChange,
  onDismissStatus,
  onDismissError,
  onReportIncident,
  onClearSearch,
  headerAction,
}: IncidentsTableProps) {
  const isFiltering = searchQuery.trim().length > 0

  return (
    <section className="panel panel--table">
      <div className="panel__header">
        <div className="panel__titles">
          <div className="panel__title-row">
            <h2 className="panel__title">{title}</h2>
            {!loading && totalCount > 0 && (
              <span className="panel__count">
                {isFiltering ? `${incidents.length} of ${totalCount}` : totalCount}
              </span>
            )}
          </div>
          {subtitle && <p className="panel__subtitle">{subtitle}</p>}
        </div>
        <div className="panel__header-actions">
          {headerAction}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRefresh}
            disabled={loading || updatingId !== null}
          >
            <RefreshCw size={13} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {(statusMessage || error) && (
        <div className="panel__alerts">
          {statusMessage && (
            <StatusBanner variant="success" message={statusMessage} onDismiss={onDismissStatus} />
          )}
          {error && (
            <StatusBanner
              variant="error"
              message={error}
              onRetry={onRefresh}
              onDismiss={onDismissError}
            />
          )}
        </div>
      )}

      {loading ? (
        <div className="skeleton-stack" aria-label="Loading incidents">
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-line--short" />
        </div>
      ) : !error && totalCount === 0 ? (
        <div className="state-empty">
          <div className="state-empty__icon" aria-hidden="true">
            <Inbox size={18} />
          </div>
          <p className="state-empty__title">No incidents logged</p>
          <p className="state-empty__desc">
            Reported incidents appear here ordered newest first.
          </p>
          {onReportIncident && (
            <button
              type="button"
              className="btn btn-primary btn-sm state-empty__action"
              onClick={onReportIncident}
            >
              <Plus size={14} aria-hidden="true" />
              Report incident
            </button>
          )}
        </div>
      ) : totalCount > 0 && incidents.length === 0 ? (
        <div className="state-empty">
          <div className="state-empty__icon" aria-hidden="true">
            <SearchX size={18} />
          </div>
          <p className="state-empty__title">No matching incidents</p>
          <p className="state-empty__desc">
            No records match &ldquo;{searchQuery.trim()}&rdquo;.
          </p>
          {onClearSearch && (
            <button
              type="button"
              className="btn btn-secondary btn-sm state-empty__action"
              onClick={onClearSearch}
            >
              Clear search
            </button>
          )}
        </div>
      ) : incidents.length > 0 ? (
        <>
          <div className="table-desktop">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="col-title">Incident</th>
                  <th className="col-service">Service</th>
                  <th className="col-severity">Severity</th>
                  <th className="col-status">Status</th>
                  <th className="col-date">Logged</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((item) => (
                  <tr key={item._id}>
                    <td className="cell-title">{item.title}</td>
                    <td className="cell-service">{item.service}</td>
                    <td>
                      <span className={`sev-label sev-label--${item.severity.toLowerCase()}`}>
                        <span className="sev-label__dot" aria-hidden="true" />
                        {item.severity}
                      </span>
                    </td>
                    <td>
                      <span className="status-control">
                        <span className="status-select-wrap">
                          <select
                            aria-label={`Status for ${item.title}`}
                            className={statusSelectClass(item.status)}
                            value={item.status}
                            disabled={updatingId === item._id}
                            onChange={(e) =>
                              onStatusChange(item._id, e.target.value as IncidentStatus)
                            }
                          >
                            {STATUS_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="status-select-chevron"
                            size={13}
                            aria-hidden="true"
                          />
                        </span>
                        {updatingId === item._id && (
                          <span className="spinner" aria-label="Saving status" />
                        )}
                      </span>
                    </td>
                    <td className="cell-date">{formatDate(item.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="table-mobile">
            {incidents.map((item) => (
              <div className="mobile-row" key={item._id}>
                <div className="mobile-row__top">
                  <span className="cell-title">{item.title}</span>
                  <span className={`sev-label sev-label--${item.severity.toLowerCase()}`}>
                    <span className="sev-label__dot" aria-hidden="true" />
                    {item.severity}
                  </span>
                </div>
                <div className="mobile-row__meta">
                  <span>{item.service}</span>
                  <span className="cell-date">{formatDate(item.createdAt)}</span>
                </div>
                <div className="mobile-row__foot">
                  <span className="field__label">Status</span>
                  <span className="status-control">
                    <span className="status-select-wrap">
                      <select
                        aria-label={`Status for ${item.title}`}
                        className={statusSelectClass(item.status)}
                        value={item.status}
                        disabled={updatingId === item._id}
                        onChange={(e) =>
                          onStatusChange(item._id, e.target.value as IncidentStatus)
                        }
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="status-select-chevron"
                        size={13}
                        aria-hidden="true"
                      />
                    </span>
                    {updatingId === item._id && (
                      <span className="spinner" aria-label="Saving status" />
                    )}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </section>
  )
}
