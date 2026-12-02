import Link from 'next/link';

export default function Home() {
  return (
    <main className="landing">
      <div className="landing-glow" aria-hidden="true" />
      <header className="landing-header"><Link className="brand" href="/"><span className="brand-mark">N</span>Nexa<span className="brand-muted">Network</span></Link><nav className="landing-nav" aria-label="Public navigation"><Link href="/academy">Academy</Link><Link className="button button-outline" href="/login">Sign in <span aria-hidden="true">↗</span></Link></nav></header>
      <section className="hero">
        <div className="eyebrow"><span className="live-dot" /> ISP operations, made clear</div>
        <h1>One calm workspace<br />for your <span>whole network.</span></h1>
        <p>Manage customers, hotspot vouchers and router operations with a platform built for independent internet providers.</p>
        <div className="hero-actions"><Link className="button button-primary" href="/login">Open your workspace <span aria-hidden="true">→</span></Link><span className="hero-note">Built for teams that keep people connected.</span></div>
      </section>
      <section className="preview" aria-label="Platform overview preview">
        <div className="preview-top"><div className="preview-dots"><i /><i /><i /></div><span>WORKSPACE OVERVIEW</span><span className="preview-date">TODAY</span></div>
        <div className="preview-content"><div className="preview-sidebar"><span className="mini-brand">N</span><b className="active-icon">▦</b><b>⌁</b><b>◉</b><b>▤</b><b>⚙</b></div><div className="preview-main"><div className="preview-heading"><div><small>YOUR NETWORK</small><h2>A clearer view of your business.</h2></div><div className="preview-pill"><span className="live-dot" /> LIVE</div></div><div className="preview-cards"><div><small>CUSTOMERS</small><strong>Customer data</strong><em>Tenant scoped</em></div><div><small>ROUTERS</small><strong>Router status</strong><em>Hardware linked</em></div><div><small>VOUCHERS</small><strong>Voucher inventory</strong><em>Live database</em></div><div><small>ACTIVITY</small><strong>Recent operations</strong><em>Audit tracked</em></div></div><div className="preview-chart"><div><small>NETWORK ACTIVITY</small><span>Connect Supabase to load live data</span></div><svg viewBox="0 0 680 125" preserveAspectRatio="none" role="img" aria-label="Decorative network activity line"><path d="M0 101 C45 99 42 70 88 82 S130 108 166 76 S213 60 244 82 S291 91 327 50 S373 72 410 59 S457 85 492 37 S538 58 571 44 S624 72 680 13" /></svg></div></div></div>
      </section>
      <footer className="landing-footer"><span>NEXA NETWORK</span><span>Internet operations, in sync.</span><Link href="/academy">Learn the basics <span aria-hidden="true">→</span></Link></footer>
    </main>
  );
}
