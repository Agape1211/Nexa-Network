export default function DashboardLoading() {
  return <main className="workspace" aria-busy="true" aria-label="Loading workspace">
    <aside className="sidebar"><div className="skeleton skeleton-brand" /><div className="skeleton skeleton-nav" /><div className="skeleton skeleton-nav" /><div className="skeleton skeleton-nav" /></aside>
    <section className="workspace-main"><div className="workspace-header"><span>WORKSPACE / OVERVIEW</span><span>Loading</span></div><div className="dashboard-content">
      <div className="skeleton skeleton-title" /><div className="skeleton-grid">{[1, 2, 3].map((item) => <div className="skeleton skeleton-card" key={item} />)}</div>
      <p className="loading-copy">Loading your workspace data…</p>
    </div></section>
  </main>;
}
