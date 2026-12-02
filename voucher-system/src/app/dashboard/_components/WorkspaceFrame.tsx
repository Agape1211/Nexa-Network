import type { ReactNode } from 'react';
import Link from 'next/link';
import { signOut } from '@/actions/auth';

const navigation = [
  { href: '/dashboard', label: 'Overview', icon: '▦' },
  { href: '/dashboard/packages', label: 'Packages', icon: '◫' },
  { href: '/dashboard/vouchers', label: 'Vouchers', icon: '▤' },
  { href: '/dashboard/sales', label: 'Sales', icon: '↗' },
] as const;

export function WorkspaceFrame({
  children,
  userEmail,
  role,
  active,
  title,
}: {
  children: ReactNode;
  userEmail: string;
  role: string;
  active: (typeof navigation)[number]['href'];
  title: string;
}) {
  return <main className="workspace">
    <aside className="sidebar">
      <Link className="brand" href="/"><span className="brand-mark">N</span><span>Nexa<small>NETWORK</small></span></Link>
      <div className="side-label">WORKSPACE</div>
      <nav aria-label="Main navigation" className="workspace-nav">
        {navigation.map((item) => <a key={item.href} className={`nav-item${active === item.href ? ' selected' : ''}`} href={item.href} aria-current={active === item.href ? 'page' : undefined} title={item.label}>
          <span aria-hidden="true">{item.icon}</span><span className="nav-label">{item.label}</span>
        </a>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="user-badge">{userEmail.slice(0, 1).toUpperCase() || 'U'}</div>
        <div className="user-info"><strong>{userEmail}</strong><small>{role.replaceAll('_', ' ')}</small></div>
        <form action={signOut}><button className="signout" aria-label="Sign out" title="Sign out">↗</button></form>
      </div>
    </aside>
    <section className="workspace-main">
      <header className="workspace-header"><div><span>WORKSPACE /</span> {title.toUpperCase()}</div><span className="header-status"><i /> Supabase connected</span></header>
      <div className="dashboard-content">{children}</div>
      <form action={signOut} className="mobile-signout"><button className="button button-outline" type="submit">Sign out</button></form>
    </section>
  </main>;
}
