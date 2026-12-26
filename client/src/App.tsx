import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  LayoutDashboard,
  Menu,
  Plus,
  Rocket,
  Search,
  Server,
  X,
} from 'lucide-react'
import { type AuthUser, clearAuthSession, fetchCurrentUser } from './api/auth'
import { getStoredToken, onUnauthorized } from './api/client'
import {
  createIncident,
  extractApiErrorMessage,
  getIncidents,
  updateIncidentStatus,
  type CreateIncidentPayload,
  type Incident,
  type IncidentStatus,
} from './api/incidents'
import { AuthView } from './components/AuthView'
import { BrandMark } from './components/BrandMark'
import { IncidentDistribution } from './components/IncidentDistribution'
import { IncidentsTable } from './components/IncidentsTable'
import { DeploymentsPreview, ServicesPreview } from './components/PreviewPanel'
import { ProfileMenu } from './components/ProfileMenu'
import { ReportIncidentDialog } from './components/ReportIncidentDialog'
import { StatusBanner } from './components/StatusBanner'

const PREVIEW_SERVICES = [
  { name: 'API Gateway', health: 'Healthy' as const },
  { name: 'Payment Service', health: 'Degraded' as const },
  { name: 'Auth Service', health: 'Healthy' as const },
]

const PREVIEW_DEPLOYMENTS = [
  { service: 'API Gateway', version: 'v1.4.2' },
  { service: 'Auth Service', version: 'v2.1.0' },
]

const LIVE_PAGES = ['Overview', 'Incidents'] as const
const PREVIEW_NAV_PAGES = ['Services', 'Deployments'] as const
type Page = (typeof LIVE_PAGES)[number] | (typeof PREVIEW_NAV_PAGES)[number]

const PREVIEW_PAGES = new Set<Page>(PREVIEW_NAV_PAGES)

const PAGE_ICONS: Record<Page, typeof LayoutDashboard> = {
  Overview: LayoutDashboard,
  Incidents: CircleAlert,
  Services: Server,
  Deployments: Rocket,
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

const OVERVIEW_RECENT_LIMIT = 6

function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checkingSession, setCheckingSession] = useState<boolean>(() =>
    Boolean(getStoredToken())
  )
  const [sessionNotice, setSessionNotice] = useState('')

  const [page, setPage] = useState<Page>('Overview')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [reportOpen, setReportOpen] = useState(false)

  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loadingIncidents, setLoadingIncidents] = useState(false)
  const [incidentsError, setIncidentsError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const resetSessionState = useCallback((notice = '') => {
    clearAuthSession()
    setUser(null)
    setIncidents([])
    setIncidentsError('')
    setStatusMessage('')
    setSearch('')
    setReportOpen(false)
    setPage('Overview')
    setMobileOpen(false)
    setSessionNotice(notice)
  }, [])

  useEffect(() => {
    onUnauthorized(() => {
      resetSessionState('Your session expired. Please sign in again.')
    })
    return () => {
      onUnauthorized(null)
    }
  }, [resetSessionState])

  useEffect(() => {
    const token = getStoredToken()
    if (!token) return

    let active = true
    const restoreSession = async () => {
      try {
        const currentUser = await fetchCurrentUser()
        if (active) {
          setUser(currentUser)
        }
      } catch {
        clearAuthSession()
        if (active) {
          setUser(null)
          setSessionNotice('Your session expired. Please sign in again.')
        }
      } finally {
        if (active) {
          setCheckingSession(false)
        }
      }
    }

    void restoreSession()
    return () => {
      active = false
    }
  }, [])

  const fetchIncidents = useCallback(async () => {
    setLoadingIncidents(true)
    setIncidentsError('')
    try {
      const data = await getIncidents()
      setIncidents(data)
    } catch (error) {
      setIncidentsError(extractApiErrorMessage(error, 'Could not load incidents.'))
    } finally {
      setLoadingIncidents(false)
    }
  }, [])

  useEffect(() => {
    if (!user) return

    let active = true
    const loadInitial = async () => {
      setLoadingIncidents(true)
      setIncidentsError('')
      try {
        const data = await getIncidents()
        if (active) {
          setIncidents(data)
        }
      } catch (error) {
        if (active) {
          setIncidentsError(extractApiErrorMessage(error, 'Could not load incidents.'))
        }
      } finally {
        if (active) {
          setLoadingIncidents(false)
        }
      }
    }

    void loadInitial()
    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    if (!mobileOpen) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false)
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [mobileOpen])

  const handleCreateIncident = async (payload: CreateIncidentPayload) => {
    setStatusMessage('')
    setIncidentsError('')
    await createIncident(payload)
    await fetchIncidents()
  }

  const handleStatusChange = async (incidentId: string, nextStatus: IncidentStatus) => {
    setIncidentsError('')
    setStatusMessage('')
    setUpdatingId(incidentId)
    try {
      await updateIncidentStatus(incidentId, nextStatus)
      await fetchIncidents()
      setStatusMessage(`Incident status updated to ${nextStatus}.`)
    } catch (error) {
      setIncidentsError(extractApiErrorMessage(error, 'Could not update incident status.'))
    } finally {
      setUpdatingId(null)
    }
  }

  const handleNavigate = (nextPage: Page) => {
    setPage(nextPage)
    setSearch('')
    setStatusMessage('')
    setMobileOpen(false)
  }

  const handleSignOut = () => {
    resetSessionState('')
  }

  const openReportDialog = useCallback(() => {
    setReportOpen(true)
  }, [])

  const closeReportDialog = useCallback(() => {
    setReportOpen(false)
  }, [])

  if (checkingSession) {
    return (
      <div className="session-check" role="status" aria-live="polite">
        <div className="session-check__inner">
          <BrandMark tone="light" />
          <span className="spinner" aria-hidden="true" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <AuthView
        initialNotice={sessionNotice}
        onClearNotice={() => setSessionNotice('')}
        onAuthenticated={(authenticatedUser) => {
          setSessionNotice('')
          setUser(authenticatedUser)
        }}
      />
    )
  }

  const normalizedSearch = search.trim().toLowerCase()
  const filteredIncidents = incidents.filter((item) =>
    [item.title, item.service, item.severity, item.status, formatDate(item.createdAt)]
      .join(' ')
      .toLowerCase()
      .includes(normalizedSearch)
  )

  const overviewIncidents = normalizedSearch
    ? filteredIncidents
    : filteredIncidents.slice(0, OVERVIEW_RECENT_LIMIT)

  const activeCount = incidents.filter((item) => item.status !== 'Resolved').length
  const criticalOpenCount = incidents.filter(
    (item) => item.severity === 'Critical' && item.status !== 'Resolved'
  ).length
  const resolvedCount = incidents.filter((item) => item.status === 'Resolved').length
  const investigatingCount = incidents.filter((item) => item.status === 'Investigating').length

  const isPreviewPage = PREVIEW_PAGES.has(page)
  const searchPlaceholder =
    page === 'Services'
      ? 'Search services…'
      : page === 'Deployments'
        ? 'Search deployments…'
        : 'Search incidents…'

  const pageSubtitle =
    page === 'Overview'
      ? 'Live operational posture derived from recorded incidents.'
      : page === 'Incidents'
        ? 'Track active issues and update triage status inline.'
        : 'Read-only preview using static sample data.'

  const shellClasses = [
    'app-shell',
    collapsed ? 'app-shell--compact' : '',
    mobileOpen ? 'app-shell--mobile-open' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const renderNavItem = (navPage: Page, isPreview = false) => {
    const Icon = PAGE_ICONS[navPage]
    const active = page === navPage
    return (
      <button
        key={navPage}
        type="button"
        title={isPreview ? `${navPage} (Preview)` : navPage}
        aria-label={isPreview ? `${navPage} (Preview)` : navPage}
        aria-current={active ? 'page' : undefined}
        className={`sidebar__item ${active ? 'sidebar__item--active' : ''} ${
          isPreview ? 'sidebar__item--preview' : ''
        }`}
        onClick={() => handleNavigate(navPage)}
      >
        <Icon size={17} aria-hidden="true" />
        {(!collapsed || mobileOpen) && (
          <span className="sidebar__item-label">{navPage}</span>
        )}
      </button>
    )
  }

  return (
    <div className={shellClasses}>
      <div
        className="sidebar-backdrop"
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
      />

      <aside className="sidebar" aria-label="Workspace navigation">
        <div className="sidebar__top">
          <BrandMark tone="dark" compact={collapsed && !mobileOpen} />
          <button
            type="button"
            className="sidebar__close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={17} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Primary navigation">
          <div className="sidebar__group-label">Operations</div>
          {LIVE_PAGES.map((navPage) => renderNavItem(navPage))}

          <div className="sidebar__divider" role="separator" />
          <div className="sidebar__group-label sidebar__group-label--muted">
            Preview · Static
          </div>
          {PREVIEW_NAV_PAGES.map((navPage) => renderNavItem(navPage, true))}
        </nav>

        <div className="sidebar__footer">
          <button
            type="button"
            className="sidebar__item"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight size={17} aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft size={17} aria-hidden="true" />
                <span className="sidebar__item-label">Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            type="button"
            className="topbar__menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={17} />
          </button>

          <div className="topbar__breadcrumb">
            <span>NEXOPS</span>
            <span className="topbar__sep" aria-hidden="true">
              /
            </span>
            <strong>{page}</strong>
          </div>

          <div className="topbar__actions">
            <label className="search-box">
              <Search size={14} aria-hidden="true" />
              <input
                type="search"
                placeholder={searchPlaceholder}
                aria-label={`Search ${page}`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="search-box__clear"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </label>

            <ProfileMenu user={user} onSignOut={handleSignOut} />
          </div>
        </header>

        <section className="content">
          <div className="page-header">
            <div>
              <div
                className={`page-header__eyebrow ${isPreviewPage ? 'page-header__eyebrow--preview' : ''}`}
              >
                {isPreviewPage ? 'Preview · Static sample data' : 'Live operations'}
              </div>
              <h1 className="page-header__title">{page}</h1>
              <p className="page-header__subtitle">{pageSubtitle}</p>
            </div>
            {!isPreviewPage && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={openReportDialog}
              >
                <Plus size={15} aria-hidden="true" />
                Report incident
              </button>
            )}
          </div>

          {page === 'Overview' && (
            <>
              <div className="summary-band" aria-label="Live incident summary">
                <article className="summary-hero">
                  <div className="summary-hero__head">
                    <span className="summary-hero__label">Active incidents</span>
                    <span className="summary-hero__live">
                      <span className="summary-hero__live-dot" aria-hidden="true" />
                      Live
                    </span>
                  </div>
                  <div className="summary-hero__metric">
                    <span className="summary-hero__value">
                      {loadingIncidents ? '—' : activeCount}
                    </span>
                    <span className="summary-hero__unit">open &amp; investigating</span>
                  </div>
                  <div className="summary-hero__foot">
                    <span>
                      {loadingIncidents
                        ? '—'
                        : `${investigatingCount} actively investigating`}
                    </span>
                    <span
                      className={`summary-hero__critical ${
                        !loadingIncidents && criticalOpenCount > 0
                          ? 'summary-hero__critical--alert'
                          : ''
                      }`}
                    >
                      {loadingIncidents ? '—' : `${criticalOpenCount} critical`}
                    </span>
                  </div>
                </article>

                <div className="summary-rail">
                  <article className="summary-stat">
                    <span className="summary-stat__label">Critical open</span>
                    <span className="summary-stat__value">
                      {loadingIncidents ? '—' : criticalOpenCount}
                    </span>
                    <span className="summary-stat__meta">
                      {loadingIncidents
                        ? 'Checking queue'
                        : criticalOpenCount === 0
                          ? 'No critical blockers'
                          : 'Highest priority triage'}
                    </span>
                  </article>

                  <article className="summary-stat">
                    <span className="summary-stat__label">Total logged</span>
                    <span className="summary-stat__value">
                      {loadingIncidents ? '—' : incidents.length}
                    </span>
                    <span className="summary-stat__meta">Persisted in MongoDB</span>
                  </article>

                  <article className="summary-stat">
                    <span className="summary-stat__label">Resolved</span>
                    <span className="summary-stat__value">
                      {loadingIncidents ? '—' : resolvedCount}
                    </span>
                    <span className="summary-stat__meta">Closed triage records</span>
                  </article>
                </div>
              </div>

              <IncidentsTable
                title="Recent incidents"
                subtitle="Ordered newest first. Update status inline."
                incidents={overviewIncidents}
                totalCount={incidents.length}
                searchQuery={search}
                loading={loadingIncidents}
                error={incidentsError}
                statusMessage={statusMessage}
                updatingId={updatingId}
                onRefresh={() => void fetchIncidents()}
                onStatusChange={(id, nextStatus) => void handleStatusChange(id, nextStatus)}
                onDismissStatus={() => setStatusMessage('')}
                onDismissError={() => setIncidentsError('')}
                onReportIncident={openReportDialog}
                onClearSearch={() => setSearch('')}
                headerAction={
                  incidents.length > OVERVIEW_RECENT_LIMIT && !normalizedSearch ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleNavigate('Incidents')}
                    >
                      View all
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  ) : undefined
                }
              />

              <IncidentDistribution incidents={incidents} loading={loadingIncidents} />
            </>
          )}

          {page === 'Incidents' && (
            <IncidentsTable
              title="All incidents"
              subtitle="Live MongoDB records ordered newest first."
              incidents={filteredIncidents}
              totalCount={incidents.length}
              searchQuery={search}
              loading={loadingIncidents}
              error={incidentsError}
              statusMessage={statusMessage}
              updatingId={updatingId}
              onRefresh={() => void fetchIncidents()}
              onStatusChange={(id, nextStatus) => void handleStatusChange(id, nextStatus)}
              onDismissStatus={() => setStatusMessage('')}
              onDismissError={() => setIncidentsError('')}
              onReportIncident={openReportDialog}
              onClearSearch={() => setSearch('')}
            />
          )}

          {page === 'Services' && (
            <>
              <StatusBanner
                variant="neutral"
                message="Services is a read-only preview displaying static sample data. Live service telemetry is not connected in this version."
              />
              <ServicesPreview items={PREVIEW_SERVICES} query={search} />
            </>
          )}

          {page === 'Deployments' && (
            <>
              <StatusBanner
                variant="neutral"
                message="Deployments is a read-only preview displaying static sample data. Live deployment tracking is not connected in this version."
              />
              <DeploymentsPreview items={PREVIEW_DEPLOYMENTS} query={search} />
            </>
          )}
        </section>
      </main>

      <ReportIncidentDialog
        open={reportOpen}
        onClose={closeReportDialog}
        onCreate={handleCreateIncident}
        onSuccess={(message) => setStatusMessage(message)}
      />
    </div>
  )
}

export default App
