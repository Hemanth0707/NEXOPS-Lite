interface PreviewService {
  name: string
  health: 'Healthy' | 'Degraded'
}

interface PreviewDeployment {
  service: string
  version: string
}

interface ServicesPreviewProps {
  items: PreviewService[]
  query: string
}

export function ServicesPreview({ items, query }: ServicesPreviewProps) {
  const normalized = query.trim().toLowerCase()
  const filtered = items.filter((item) =>
    `${item.name} ${item.health}`.toLowerCase().includes(normalized)
  )

  return (
    <section className="panel">
      <div className="panel__header">
        <div className="panel__titles">
          <h2 className="panel__title">Service Health</h2>
          <p className="panel__subtitle">Static read-only sample data</p>
        </div>
        <span className="preview-chip">Preview</span>
      </div>
      <div className="panel__body">
        {filtered.length === 0 ? (
          <p className="panel__subtitle">No matching preview services.</p>
        ) : (
          <div className="list-rows">
            {filtered.map((item) => (
              <div className="list-row" key={item.name}>
                <span className="list-row__name">{item.name}</span>
                <span
                  className={`health-status ${
                    item.health === 'Healthy'
                      ? 'health-status--healthy'
                      : 'health-status--degraded'
                  }`}
                >
                  <span className="health-status__dot" aria-hidden="true" />
                  {item.health}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

interface DeploymentsPreviewProps {
  items: PreviewDeployment[]
  query: string
}

export function DeploymentsPreview({ items, query }: DeploymentsPreviewProps) {
  const normalized = query.trim().toLowerCase()
  const filtered = items.filter((item) =>
    `${item.service} ${item.version}`.toLowerCase().includes(normalized)
  )

  return (
    <section className="panel">
      <div className="panel__header">
        <div className="panel__titles">
          <h2 className="panel__title">Deployment History</h2>
          <p className="panel__subtitle">Static read-only sample data</p>
        </div>
        <span className="preview-chip">Preview</span>
      </div>
      <div className="panel__body">
        {filtered.length === 0 ? (
          <p className="panel__subtitle">No matching preview deployments.</p>
        ) : (
          <div className="list-rows">
            {filtered.map((item) => (
              <div className="list-row" key={item.service}>
                <span className="list-row__name">{item.service}</span>
                <span className="list-row__meta">{item.version}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
