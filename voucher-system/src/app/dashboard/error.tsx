'use client';

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="config-state"><section className="auth-card" role="alert"><div className="eyebrow">WORKSPACE ERROR</div><h1>We couldn’t load this view.</h1><p>Your data is safe. Check your connection and try again.</p><button className="button button-primary" onClick={reset}>Try again <span aria-hidden="true">↻</span></button></section></main>;
}
