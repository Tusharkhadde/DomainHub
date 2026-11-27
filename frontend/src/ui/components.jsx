import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  Globe,
  Server,
  ArrowLeftRight,
  Receipt,
  Gavel,
  TrendingUp,
  Tag,
  Trophy,
  ShieldCheck,
  Coins,
  LogOut,
  X,
  ChevronRight,
  Shield,
  Layers,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const groups = [
  [
    'Workspace',
    [
      ['/', 'Dashboard', LayoutDashboard],
      ['/search', 'Search Domains', Search],
      ['/domains', 'My Domains', Globe],
      ['/dns', 'DNS Manager', Server],
      ['/transfers', 'Transfers', ArrowLeftRight],
      ['/orders', 'Orders', Receipt],
    ],
  ],
  [
    'Auctions',
    [
      ['/auctions', 'Live Auctions', Gavel],
      ['/bids', 'My Bids', TrendingUp],
      ['/listings', 'My Listings', Tag],
      ['/won', 'Won Auctions', Trophy],
    ],
  ],
];

export function Notice({ message, close, type = 'success' }) {
  if (!message) return null;
  const isErr = type === 'error';
  return (
    <div className={`dark-notice ${isErr ? 'dark-notice-error' : 'dark-notice-success'}`} role="status">
      <div className="dark-notice-content">
        {isErr ? <AlertCircle className="size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0" />}
        <span>{message}</span>
      </div>
      {close && (
        <button onClick={close} className="dark-notice-close" aria-label="Dismiss">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function Layout({ user, onLogout, children }) {
  const location = useLocation();

  const getBreadcrumb = () => {
    const path = location.pathname;
    for (const [group, items] of groups) {
      for (const [to, label] of items) {
        if (to === path) return { group, label };
      }
    }
    if (path.startsWith('/admin')) {
      return { group: 'Administration', label: path.includes('tlds') ? 'TLD Pricing' : 'Overview' };
    }
    return { group: 'Workspace', label: 'Dashboard' };
  };

  const breadcrumb = getBreadcrumb();

  return (
    <div className="dark-layout dark">
      {/* Sidebar */}
      <aside className="dark-sidebar">
        <div className="dark-brand">
          <div className="dark-brand-mark">
            <span>D</span>
            <i />
          </div>
          <div className="dark-brand-text">
            <strong>Domain Hub</strong>
            <small>SaaS Registry</small>
          </div>
        </div>

        <nav className="dark-nav">
          {groups.map(([group, items]) => (
            <div key={group} className="dark-nav-group">
              <span className="dark-nav-label">{group}</span>
              {items.map(([to, label, Icon]) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) => `dark-nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon className="dark-nav-icon" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}

          {user.role === 'ADMIN' && (
            <div className="dark-nav-group">
              <span className="dark-nav-label">Administration</span>
              <NavLink
                to="/admin"
                end
                className={({ isActive }) => `dark-nav-link ${isActive ? 'active' : ''}`}
              >
                <ShieldCheck className="dark-nav-icon" />
                <span>Admin Overview</span>
              </NavLink>
              <NavLink
                to="/admin/tlds"
                className={({ isActive }) => `dark-nav-link ${isActive ? 'active' : ''}`}
              >
                <Coins className="dark-nav-icon" />
                <span>TLD Pricing</span>
              </NavLink>
            </div>
          )}
        </nav>

        <div className="dark-sidebar-footer">
          <div className="dark-user-chip">
            <div className="dark-avatar">
              {user.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="dark-user-info">
              <strong>{user.name}</strong>
              <span className="dark-role-badge">
                {user.role === 'ADMIN' ? (
                  <>
                    <Shield className="size-2.5" /> Admin
                  </>
                ) : (
                  'Member'
                )}
              </span>
            </div>
          </div>
          <button className="dark-logout-btn" onClick={onLogout} title="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="dark-content">
        <header className="dark-topbar">
          <div className="dark-breadcrumbs">
            <span className="dark-breadcrumb-group">{breadcrumb.group}</span>
            <ChevronRight className="size-3.5 text-muted-foreground opacity-40" />
            <span className="dark-breadcrumb-active">{breadcrumb.label}</span>
          </div>

          <div className="dark-topbar-actions">
            <div className="dark-status-indicator">
              <span className="dark-live-pulse" />
              <span>Network Active</span>
            </div>
            <span className="dark-user-email">{user.email}</span>
          </div>
        </header>

        <div className="dark-page-container">{children}</div>
      </main>
    </div>
  );
}

export function Card({ title, value, sub, icon: Icon = Layers }) {
  return (
    <article className="dark-metric-card">
      <div className="dark-metric-header">
        <span className="dark-metric-title">{title}</span>
        <div className="dark-metric-icon">
          <Icon className="size-4" />
        </div>
      </div>
      <strong className="dark-metric-value">{value ?? '-'}</strong>
      {sub && <span className="dark-metric-sub">{sub}</span>}
    </article>
  );
}

export function Table({ columns, rows, empty = 'Nothing to show yet' }) {
  return rows?.length ? (
    <div className="dark-table-wrap">
      <table className="dark-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id !== undefined ? `${r.id}-${i}` : i}>
              {columns.map((c) => (
                <td key={c.label}>{c.render ? c.render(r) : r[c.key] ?? '-'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="dark-empty-state">
      <div className="dark-empty-icon">
        <Layers className="size-6" />
      </div>
      <p>{empty}</p>
    </div>
  );
}

export function Page({ title, description, actions, children }) {
  return (
    <div className="dark-page">
      <div className="dark-page-header">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="dark-page-actions">{actions}</div>}
      </div>
      <div className="dark-page-body">{children}</div>
    </div>
  );
}

export function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;

  return (
    <div className="dark-modal-backdrop" onClick={onClose}>
      <div className="dark-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="dark-modal-header">
          <h3>{title}</h3>
          <button className="dark-modal-close" onClick={onClose} aria-label="Close modal">
            <X className="size-4" />
          </button>
        </div>
        <div className="dark-modal-body">{children}</div>
      </div>
    </div>
  );
}
