import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { Card, Modal, Notice, Page, Table } from './components.jsx';
import { StatusChip, defineStatuses } from '@/components/ui/status-chip.jsx';
import { TwoStepButton } from '@/components/ui/two-step-button.jsx';
import { Deadline } from '@/components/ui/deadline.jsx';
import { AmountInput } from '@/components/ui/amount-input.jsx';
import {
  Globe,
  CheckCircle2,
  AlertTriangle,
  Gavel,
  Search as SearchIcon,
  Server,
  ArrowRight,
  TrendingUp,
  Clock,
  Plus,
  RefreshCw,
  Coins
} from 'lucide-react';

const toUtcIso = (v) => {
  if (!v) return v;
  const s = String(v);
  return s.includes('T') || s.endsWith('Z') || /^\d{4}-\d{2}-\d{2}$/.test(s)
    ? s
    : `${s.replace(' ', 'T')}Z`;
};

export const APP_STATUSES = defineStatuses({
  ACTIVE: { label: 'Active', tone: 'success', meaning: 'Domain is active and resolving DNS records.' },
  EXPIRING: { label: 'Expiring Soon', tone: 'warning', meaning: 'Expires within 30 days. Renew to prevent lapse.' },
  GRACE: { label: 'Grace Period', tone: 'warning', meaning: 'Expired within 30 days. Still renewable.' },
  EXPIRED: { label: 'Expired', tone: 'danger', meaning: 'Lapsed over 30 days ago. Not renewable.' },
  PENDING: { label: 'Pending', tone: 'progress', meaning: 'Awaiting recipient response.' },
  ACCEPTED: { label: 'Accepted', tone: 'success', meaning: 'Ownership transferred.' },
  REJECTED: { label: 'Rejected', tone: 'danger', meaning: 'Transfer request was rejected.' },
  LIVE: { label: 'Live', tone: 'progress', meaning: 'Auction is actively accepting bids.' },
  CLOSED: { label: 'Closed', tone: 'success', meaning: 'Auction finished and winner was settled.' },
  UNSOLD: { label: 'Unsold', tone: 'neutral', meaning: 'Auction finished with zero bids.' },
  COMPLETED: { label: 'Completed', tone: 'success', meaning: 'Order processed successfully.' },
  FAILED: { label: 'Failed', tone: 'danger', meaning: 'Order or simulated payment failed.' },
  SUCCESS: { label: 'Demo payment', tone: 'success', meaning: 'A simulated payment was recorded; no money was charged.' },
});

function DemoCheckout({ checkout, busy, error, onClose, onConfirm }) {
  const close = () => {
    if (!busy) onClose();
  };

  return (
    <Modal isOpen={Boolean(checkout)} onClose={close} title="Demo checkout">
      {checkout && (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-foreground">{checkout.domain}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {checkout.kind === 'renewal' ? 'One-year renewal' : 'Domain registration'}
              </p>
            </div>
            <strong className="font-mono text-lg text-foreground">
              ${Number(checkout.amount).toFixed(2)}
            </strong>
          </div>

          <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3.5 text-xs leading-relaxed text-amber-100/80" role="note">
            Demo payment only. Confirming records a simulated payment in this app. No card details are collected and no money is charged.
          </div>

          {error && <div className="dark-notice dark-notice-error" role="alert">{error}</div>}

          <div className="flex justify-end gap-2.5 pt-1">
            <button type="button" className="dark-btn" onClick={close} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="dark-btn dark-btn-primary" onClick={onConfirm} disabled={busy}>
              {busy ? 'Recording demo payment…' : 'Confirm demo payment'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function Dashboard() {
  const [data, set] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/dashboard')
      .then(set)
      .catch((x) => setError(x.message));
  }, []);

  return (
    <Page
      title="Dashboard"
      description="Real-time telemetry of your domain portfolio, auctions, and billing."
      actions={
        <button className="dark-btn dark-btn-primary" onClick={() => navigate('/search')}>
          <SearchIcon className="size-4" /> Find new domain
        </button>
      }
    >
      {error && <Notice message={error} type="error" close={() => setError('')} />}

      <div className="dark-metrics-grid">
        <Card
          title="Total Domains"
          value={data?.totalDomains}
          sub="Registered in your portfolio"
          icon={Globe}
        />
        <Card
          title="Active Domains"
          value={data?.activeDomains}
          sub="Healthy & resolving DNS"
          icon={CheckCircle2}
        />
        <Card
          title="Expiring Soon"
          value={data?.expiringDomains}
          sub="Within 30 calendar days"
          icon={AlertTriangle}
        />
        <Card
          title="Live Auctions"
          value={data?.liveAuctions}
          sub="Bidding currently active"
          icon={Gavel}
        />
      </div>

      <div className="dark-quick-links mt-6">
        <div className="dark-quick-card" onClick={() => navigate('/search')}>
          <div className="dark-quick-icon bg-blue-500/10 text-blue-400">
            <SearchIcon className="size-5" />
          </div>
          <div>
            <strong>Register Domains</strong>
            <p>Search available TLDs with transparent annual pricing</p>
          </div>
          <ArrowRight className="size-4 ml-auto text-muted-foreground" />
        </div>

        <div className="dark-quick-card" onClick={() => navigate('/dns')}>
          <div className="dark-quick-icon bg-emerald-500/10 text-emerald-400">
            <Server className="size-5" />
          </div>
          <div>
            <strong>Manage DNS</strong>
            <p>Route A, CNAME, MX, TXT and custom name server records</p>
          </div>
          <ArrowRight className="size-4 ml-auto text-muted-foreground" />
        </div>

        <div className="dark-quick-card" onClick={() => navigate('/auctions')}>
          <div className="dark-quick-icon bg-amber-500/10 text-amber-400">
            <TrendingUp className="size-5" />
          </div>
          <div>
            <strong>Live Marketplace</strong>
            <p>Participate in active auctions with automated settlement</p>
          </div>
          <ArrowRight className="size-4 ml-auto text-muted-foreground" />
        </div>
      </div>

      <section className="dark-section mt-8">
        <div className="dark-section-header">
          <h2>Recent Orders & Settlements</h2>
          <button className="dark-btn dark-btn-ghost" onClick={() => navigate('/orders')}>
            View all orders →
          </button>
        </div>
        <Table
          rows={data?.recentOrders}
          columns={[
            { label: 'Order ID', render: (r) => <span className="font-mono text-xs text-muted-foreground">#{r.id}</span> },
            {
              label: 'Domain',
              render: (r) =>
                r.name ? (
                  <span className="font-semibold text-foreground">
                    {r.name}
                    <span className="text-muted-foreground">{r.extension}</span>
                  </span>
                ) : (
                  '-'
                ),
            },
            {
              label: 'Type',
              render: (r) => <span className="dark-tag">{r.order_type.replace('_', ' ')}</span>,
            },
            {
              label: 'Amount',
              render: (r) => <span className="font-mono font-medium">${Number(r.amount).toFixed(2)}</span>,
            },
            {
              label: 'Status',
              render: (r) => <StatusChip status={r.payment_status || 'PENDING'} statuses={APP_STATUSES} />,
            },
          ]}
          empty="No transactions recorded yet."
        />
      </section>
    </Page>
  );
}

export function Search() {
  const location = useLocation();
  const [value, setValue] = useState(location.state?.domain || '');
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [checkout, setCheckout] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');

  useEffect(() => {
    if (location.state?.domain) {
      api.get('/search', { params: { domain: location.state.domain } })
        .then(setRows)
        .catch((x) => setError(x.message));
    }
  }, [location.state?.domain]);

  async function runSearch(clearMsg = true) {
    setError('');
    if (clearMsg) setMsg('');
    try {
      const data = await api.get('/search', { params: { domain: value } });
      setRows(data);
    } catch (x) {
      setError(x.message);
      setRows([]);
    }
  }

  async function search(e) {
    e?.preventDefault();
    await runSearch(true);
  }

  function buy(d) {
    setCheckoutError('');
    setCheckout({ kind: 'registration', domain: `${d.name}${d.extension}`, amount: d.registrationPrice });
  }

  async function completePurchase() {
    if (!checkout || busy) return;
    setBusy(true);
    setCheckoutError('');
    try {
      const result = await api.post('/domains/register', { domain: checkout.domain });
      setMsg(`Successfully registered ${result.domain}! Ownership and DNS are now active.`);
      setCheckout(null);
      await runSearch(false);
    } catch (x) {
      setCheckoutError(x.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Search Domains" description="Check availability and review the demo checkout before registering.">
      <Notice message={error} type="error" close={() => setError('')} />
      <Notice message={msg} type="success" close={() => setMsg('')} />
      <div className="dark-panel mb-5 p-4 text-xs leading-relaxed text-muted-foreground">
        Payments are simulated for this demo. You will not enter card details or be charged.
      </div>

      <form className="dark-searchbar" onSubmit={search}>
        <div className="dark-searchbar-input-wrap">
          <SearchIcon className="dark-searchbar-icon" />
          <input
            aria-label="Domain name"
            placeholder="Search domain name (e.g. startup.com or mybrand)"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
          />
        </div>
        <button className="dark-btn dark-btn-primary" type="submit">
          Search
        </button>
      </form>

      <div className="dark-results-list mt-6">
        {rows.map((r, i) => (
          <article className="dark-result-row" key={i}>
            <div className="flex items-center gap-3">
              <div className="dark-domain-avatar">
                <Globe className="size-4" />
              </div>
              <div>
                <strong className="text-base text-foreground">
                  {r.name}
                  <span className="text-blue-400">{r.extension}</span>
                </strong>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {r.available && r.renewalPrice != null
                    ? `Annual renewal: $${Number(r.renewalPrice).toFixed(2)}/yr`
                    : 'Already registered in this workspace'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {r.available ? (
                <span className="dark-badge-emerald">Available</span>
              ) : (
                <span className="dark-badge-muted">Taken</span>
              )}

              {r.available && r.registrationPrice != null && (
                <span className="font-mono font-semibold text-foreground text-sm">
                  ${Number(r.registrationPrice).toFixed(2)}
                </span>
              )}

              {r.available && (
                <button
                  className="dark-btn dark-btn-lime dark-btn-sm"
                  disabled={busy}
                  onClick={() => buy(r)}
                >
                  {busy ? 'Registering…' : 'Register Now'}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      <DemoCheckout
        checkout={checkout}
        busy={busy}
        error={checkoutError}
        onClose={() => { setCheckout(null); setCheckoutError(''); }}
        onConfirm={completePurchase}
      />
    </Page>
  );
}

export function Domains() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [renewing, setRenewing] = useState(null);
  const [checkout, setCheckout] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');
  const navigate = useNavigate();

  const load = () =>
    api.get('/domains')
      .then(setRows)
      .catch((x) => setError(x.message));

  useEffect(() => {
    load();
  }, []);

  function renew(d) {
    setCheckoutError('');
    setCheckout({ kind: 'renewal', id: d.id, domain: `${d.name}${d.extension}`, amount: d.renewalPrice });
  }

  async function completeRenewal() {
    if (!checkout || renewing !== null) return;
    setRenewing(checkout.id);
    setCheckoutError('');
    const key = crypto.randomUUID();
    try {
      await api.post(`/domains/${checkout.id}/renew`, null, { headers: { 'Idempotency-Key': key } });
      setNotice(`Extended registration for ${checkout.domain} by 1 year.`);
      setCheckout(null);
      await load();
    } catch (x) {
      setCheckoutError(x.message);
    } finally {
      setRenewing(null);
    }
  }

  return (
    <Page
      title="My Domains"
      description="Manage active registrations, lifecycle renewals, DNS configurations, and ownership transfers."
      actions={
        <button className="dark-btn dark-btn-primary" onClick={() => navigate('/search')}>
          <Plus className="size-4" /> Register Domain
        </button>
      }
    >
      <Notice message={notice} type="success" close={() => setNotice('')} />
      <Notice message={error} type="error" close={() => setError('')} />
      <div className="dark-panel mb-5 p-4 text-xs leading-relaxed text-muted-foreground">
        Renewals use the same simulated checkout. No card details are collected and no money is charged.
      </div>

      <Table
        rows={rows}
        columns={[
          {
            label: 'Domain Name',
            render: (d) => (
              <div className="flex items-center gap-2.5">
                <Globe className="size-4 text-blue-400" />
                <span className="font-semibold text-foreground">
                  {d.name}
                  <span className="text-muted-foreground">{d.extension}</span>
                </span>
              </div>
            ),
          },
          {
            label: 'Lifecycle Status',
            render: (d) => <StatusChip status={d.status} statuses={APP_STATUSES} />,
          },
          {
            label: 'Expiration Date',
            render: (d) => (
              <span className="font-mono text-xs text-foreground/90">
                {d.expires_at}
              </span>
            ),
          },
          {
            label: 'Renewal Fee',
            render: (d) => <span className="font-mono font-medium">${Number(d.renewalPrice).toFixed(2)}</span>,
          },
          {
            label: 'Actions',
            render: (d) => (
              <div className="dark-actions-group">
                <button
                  className="dark-btn dark-btn-sm"
                  disabled={renewing !== null || d.status === 'EXPIRED'}
                  onClick={() => renew(d)}
                >
                  {renewing === d.id ? 'Renewing…' : 'Renew'}
                </button>
                <button
                  className="dark-btn dark-btn-sm"
                  onClick={() => navigate(`/dns?domain=${d.id}`)}
                >
                  DNS
                </button>
                <button
                  className="dark-btn dark-btn-sm"
                  onClick={() => navigate(`/transfers?domain=${d.id}`)}
                >
                  Transfer
                </button>
                <button
                  className="dark-btn dark-btn-sm"
                  onClick={() => navigate(`/listings?domain=${d.id}`)}
                >
                  List Auction
                </button>
              </div>
            ),
          },
        ]}
        empty="You do not own any domains yet. Search for a domain name to get started."
      />
      <DemoCheckout
        checkout={checkout}
        busy={renewing !== null}
        error={checkoutError}
        onClose={() => { setCheckout(null); setCheckoutError(''); }}
        onConfirm={completeRenewal}
      />
    </Page>
  );
}

export function Auctions({ kind }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [biddingAuction, setBiddingAuction] = useState(null);
  const [bidAmount, setBidAmount] = useState('');
  const [bidBusy, setBidBusy] = useState(false);
  const [bidError, setBidError] = useState('');
  const endpoint = kind === 'live' ? 'live' : kind;

  const loadAuctions = () => {
    return api.get(`/auctions/${endpoint}`).then(setRows).catch((x) => setError(x.message));
  };

  useEffect(() => {
    loadAuctions();
  }, [endpoint]);

  const minNextBid = (a) =>
    a.highest_bid
      ? Number(a.highest_bid) + Number(a.min_increment || 0)
      : Number(a.starting_price);

  function openBidModal(auction) {
    setBiddingAuction(auction);
    setBidAmount(String(minNextBid(auction)));
    setBidError('');
  }

  async function submitBid(e) {
    e.preventDefault();
    if (!biddingAuction) return;
    setBidBusy(true);
    setBidError('');
    try {
      await api.post(`/auctions/${biddingAuction.id}/bids`, { amount: bidAmount });
      setBiddingAuction(null);
      await loadAuctions();
    } catch (err) {
      setBidError(err.message);
    } finally {
      setBidBusy(false);
    }
  }

  const titles = {
    live: 'Live Domain Auctions',
    bids: 'My Active Bids',
    won: 'Won Domain Auctions',
  };

  return (
    <Page
      title={titles[kind] || 'Auctions'}
      description="Place bids during the listing window. The highest valid bid wins when the auction closes."
    >
      <Notice message={error} type="error" close={() => setError('')} />
      <div className="dark-panel mb-5 p-4 text-xs leading-relaxed text-muted-foreground">
        Demo auction: bids do not reserve or charge money. At closing, the highest bid is recorded as a simulated payment and ownership transfers automatically. Auctions without bids close as unsold.
      </div>

      <Table
        rows={rows}
        columns={[
          {
            label: 'Domain',
            render: (r) => (
              <div className="flex items-center gap-2">
                <Gavel className="size-4 text-amber-400" />
                <span className="font-semibold text-foreground">
                  {r.name}
                  <span className="text-muted-foreground">{r.extension}</span>
                </span>
              </div>
            ),
          },
          {
            label: kind === 'bids' ? 'Your Bid' : 'Current High Bid',
            render: (r) => (
              <span className="font-mono font-semibold text-emerald-400">
                ${Number(r.highest_bid || r.bid_amount || r.starting_price).toFixed(2)}
              </span>
            ),
          },
          {
            label: 'Time Remaining / Deadline',
            render: (r) => (
              <Deadline
                due={toUtcIso(r.ends_at)}
                ownerTimeZone="UTC"
                className="max-w-[240px] text-xs py-1"
                dueText="{relative}"
                overdueText="Ended {relative}"
              />
            ),
          },
          {
            label: 'Status',
            render: (r) => <StatusChip status={r.status} statuses={APP_STATUSES} />,
          },
          ...(kind === 'live'
            ? [
                {
                  label: 'Action',
                  render: (r) => (
                    <button
                      className="dark-btn dark-btn-lime dark-btn-sm"
                      onClick={() => openBidModal(r)}
                    >
                      Place Bid
                    </button>
                  ),
                },
              ]
            : []),
        ]}
        empty="No auctions found in this view."
      />

      <Modal
        isOpen={Boolean(biddingAuction)}
        onClose={() => setBiddingAuction(null)}
        title={`Place Bid on ${biddingAuction?.name}${biddingAuction?.extension}`}
      >
        {biddingAuction && (
          <form onSubmit={submitBid} className="space-y-4">
            <div className="p-3.5 rounded-lg bg-surface border border-white/5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {biddingAuction.highest_bid ? 'Current Highest Bid:' : 'Starting Price:'}
                </span>
                <span className="font-mono font-semibold text-foreground">
                  ${Number(biddingAuction.highest_bid || biddingAuction.starting_price).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Minimum Increment:</span>
                <span className="font-mono text-muted-foreground">
                  +${Number(biddingAuction.min_increment).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/5 pt-2 font-medium">
                <span className="text-foreground">Minimum Acceptable Bid:</span>
                <span className="font-mono text-emerald-400">
                  ${minNextBid(biddingAuction).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3.5 text-xs leading-relaxed text-amber-100/80" role="note">
              Placing this bid does not charge or reserve funds. If it is the highest valid bid at closing, the demo records a simulated payment and transfers the domain to you.
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Quick add:</span>
              {[5, 10, 25, 50].map((step) => {
                const target = minNextBid(biddingAuction) + step;
                return (
                  <button
                    key={step}
                    type="button"
                    className="dark-btn dark-btn-sm text-xs py-1 px-2.5"
                    onClick={() => setBidAmount(String(target))}
                  >
                    +${step}
                  </button>
                );
              })}
            </div>

            <AmountInput
              label="Your Bid Amount ($ USD)"
              value={bidAmount}
              onValueChange={(val) => setBidAmount(val == null ? '' : String(val))}
              currency="USD"
              locale="en-US"
              typical={minNextBid(biddingAuction)}
              className="w-full max-w-none"
              placeholder="Enter bid amount"
            />

            {bidError && <div className="dark-notice dark-notice-error">{bidError}</div>}

            <div className="flex justify-end gap-2.5 pt-3">
              <button
                type="button"
                className="dark-btn"
                onClick={() => setBiddingAuction(null)}
                disabled={bidBusy}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="dark-btn dark-btn-primary"
                disabled={bidBusy}
              >
                {bidBusy ? 'Submitting Bid…' : `Confirm Bid ($${bidAmount || '0'})`}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </Page>
  );
}

export function Listings() {
  const location = useLocation();
  const [rows, setRows] = useState([]);
  const [domains, setDomains] = useState([]);
  const [domainId, setDomainId] = useState(new URLSearchParams(location.search).get('domain') || '');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    api.get('/auctions/listings').then(setRows).catch((x) => setError(x.message));
    api.get('/domains').then(setDomains).catch((x) => setError(x.message));
  };

  useEffect(() => {
    load();
  }, []);

  async function create(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    try {
      const startsAt = new Date(f.starts_at);
      const endsAt = new Date(f.ends_at);
      if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime())) {
        throw new Error('Choose valid auction start and end times');
      }
      await api.post(`/domains/${f.domain_id}/auctions`, {
        starting_price: f.price,
        min_increment: f.increment,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
      });
      await load();
      form.reset();
      setDomainId('');
      setMessage('Auction listing created successfully.');
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="My Listings" description="Set a start price, minimum bid increase, and closing time for a domain.">
      <Notice message={error} type="error" close={() => setError('')} />
      <Notice message={message} type="success" close={() => setMessage('')} />

      <div className="dark-panel mb-5 p-4 text-xs leading-relaxed text-muted-foreground">
        When the closing time passes, the auction settles automatically. The highest valid bid wins; with no bids, the domain remains with its owner and the listing closes as unsold. Demo bids do not reserve money.
      </div>

      <form className="dark-panel p-5 space-y-4 mb-6" onSubmit={create}>
        <h3 className="text-sm font-semibold text-foreground">Create New Auction Listing</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Select Domain</label>
            <select
              name="domain_id"
              required
              value={domainId}
              onChange={(e) => setDomainId(e.target.value)}
              className="dark-input w-full"
            >
              <option value="" disabled>
                Select domain to auction
              </option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                  {d.extension}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Starting Price ($)</label>
            <input
              name="price"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="e.g. 50.00"
              required
              className="dark-input w-full"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Min Increment ($)</label>
            <input
              name="increment"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="e.g. 5.00"
              required
              className="dark-input w-full"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Starts At</label>
            <input name="starts_at" type="datetime-local" required className="dark-input w-full" />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Ends At</label>
            <input name="ends_at" type="datetime-local" required className="dark-input w-full" />
          </div>
        </div>

        <button className="dark-btn dark-btn-primary" disabled={busy}>
          {busy ? 'Creating listing…' : 'Publish Listing'}
        </button>
      </form>

      <Table
        rows={rows}
        columns={[
          {
            label: 'Domain',
            render: (r) => (
              <span className="font-semibold text-foreground">
                {r.name}
                <span className="text-muted-foreground">{r.extension}</span>
              </span>
            ),
          },
          {
            label: 'Starting Price',
            render: (r) => <span className="font-mono">${Number(r.starting_price).toFixed(2)}</span>,
          },
          {
            label: 'Highest Bid',
            render: (r) => (
              <span className="font-mono text-emerald-400">
                {r.highest_bid ? `$${Number(r.highest_bid).toFixed(2)}` : 'None yet'}
              </span>
            ),
          },
          {
            label: 'Scheduled End',
            render: (r) => (
              <Deadline
                due={toUtcIso(r.ends_at)}
                ownerTimeZone="UTC"
                className="max-w-[240px] text-xs py-1"
                dueText="{relative}"
                overdueText="Ended {relative}"
              />
            ),
          },
          {
            label: 'Status',
            render: (r) => <StatusChip status={r.status} statuses={APP_STATUSES} />,
          },
        ]}
        empty="No listings created yet."
      />
    </Page>
  );
}

export function DNS() {
  const location = useLocation();
  const [domains, setDomains] = useState([]);
  const [domain, setDomain] = useState(new URLSearchParams(location.search).get('domain') || '');
  const [recordType, setRecordType] = useState('A');
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [editName, setEditName] = useState('');
  const [editValue, setEditValue] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editTtl, setEditTtl] = useState('3600');
  const [editBusy, setEditBusy] = useState(false);

  useEffect(() => {
    api.get('/domains').then(setDomains).catch((x) => setError(x.message));
  }, []);

  const loadDNS = () => {
    if (!domain) return setRows([]);
    return api.get(`/domains/${domain}/dns`).then(setRows).catch((x) => setError(x.message));
  };

  useEffect(() => {
    loadDNS();
  }, [domain]);

  async function addRecord(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    try {
      await api.post(`/domains/${domain}/dns`, f);
      await loadDNS();
      form.reset();
      setRecordType('A');
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteRecord(id) {
    setError('');
    try {
      await api.delete(`/dns/${id}`);
      await loadDNS();
    } catch (x) {
      setError(x.message);
    }
  }

  async function saveEditRecord(e) {
    e.preventDefault();
    if (!editRecord) return;
    setEditBusy(true);
    try {
      await api.put(`/dns/${editRecord.id}`, {
        record_type: editRecord.record_type,
        name: editName,
        value: editValue,
        priority: editPriority === '' ? null : editPriority,
        ttl: editTtl,
      });
      setEditRecord(null);
      await loadDNS();
    } catch (x) {
      setError(x.message);
    } finally {
      setEditBusy(false);
    }
  }

  return (
    <Page title="DNS Manager" description="Manage authoritative DNS records with strict domain verification.">
      <Notice message={error} type="error" close={() => setError('')} />

      <div className="dark-panel p-4 mb-6">
        <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
          Select Domain to Configure
        </label>
        <select
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          className="dark-input max-w-md w-full"
        >
          <option value="">-- Choose a domain --</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
              {d.extension}
            </option>
          ))}
        </select>
      </div>

      {domain && (
        <>
          <form className="dark-panel p-4 mb-6" onSubmit={addRecord}>
            <h3 className="text-sm font-semibold text-foreground mb-3">Add DNS Record</h3>
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Type</label>
                <select
                  name="record_type"
                  value={recordType}
                  onChange={(e) => setRecordType(e.target.value)}
                  className="dark-input w-full"
                >
                  <option>A</option>
                  <option>AAAA</option>
                  <option>CNAME</option>
                  <option>MX</option>
                  <option>TXT</option>
                  <option>NS</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-muted-foreground block mb-1">Hostname / Name (@)</label>
                <input name="name" placeholder="@, www, api" className="dark-input w-full" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-muted-foreground block mb-1">Value / Target</label>
                <input name="value" placeholder="e.g. 192.0.2.1" required className="dark-input w-full" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">
                  Priority {recordType === 'MX' ? '(MX *)' : '(opt)'}
                </label>
                <input
                  name="priority"
                  type="number"
                  min="0"
                  placeholder={recordType === 'MX' ? '10' : '-'}
                  required={recordType === 'MX'}
                  className="dark-input w-full"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">TTL (seconds)</label>
                <input name="ttl" type="number" min="60" defaultValue="3600" className="dark-input w-full" />
              </div>
            </div>

            <button className="dark-btn dark-btn-primary mt-3" disabled={busy}>
              {busy ? 'Saving…' : 'Add Record'}
            </button>
          </form>

          <Table
            rows={rows}
            columns={[
              {
                label: 'Type',
                render: (r) => <span className="dark-tag font-mono font-bold text-xs">{r.record_type}</span>,
              },
              { label: 'Name', render: (r) => <span className="font-mono text-xs">{r.name}</span> },
              {
                label: 'Value',
                render: (r) => <span className="font-mono text-xs text-muted-foreground">{r.value}</span>,
              },
              {
                label: 'Priority',
                render: (r) => <span className="font-mono text-xs">{r.priority ?? '-'}</span>,
              },
              { label: 'TTL', render: (r) => <span className="font-mono text-xs">{r.ttl}s</span> },
              {
                label: 'Actions',
                render: (r) => (
                  <div className="dark-actions-group">
                    <button
                      className="dark-btn dark-btn-sm"
                      onClick={() => {
                        setEditRecord(r);
                        setEditName(r.name || '@');
                        setEditValue(r.value || '');
                        setEditPriority(r.priority ?? '');
                        setEditTtl(String(r.ttl ?? 3600));
                      }}
                    >
                      Edit
                    </button>
                    {/* Bollard TwoStepButton Guardrail eliminates window.confirm() */}
                    <TwoStepButton
                      size="sm"
                      variant="destructive"
                      armedLabel="Click to confirm delete"
                      pendingLabel="Deleting…"
                      confirmedLabel="Deleted"
                      onConfirm={() => deleteRecord(r.id)}
                    >
                      Delete
                    </TwoStepButton>
                  </div>
                ),
              },
            ]}
            empty="No DNS records configured for this domain."
          />

          {/* Edit DNS Record Modal */}
          <Modal
            isOpen={Boolean(editRecord)}
            onClose={() => setEditRecord(null)}
            title={`Edit ${editRecord?.record_type} Record`}
          >
            {editRecord && (
              <form onSubmit={saveEditRecord} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">Host Name</label>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="dark-input w-full"
                    placeholder="@"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">Record Value</label>
                  <input
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    required
                    className="dark-input w-full"
                    placeholder="Enter target IP, hostname, or text"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1">
                      Priority {editRecord.record_type === 'MX' ? '(required)' : '(optional)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value)}
                      required={editRecord.record_type === 'MX'}
                      className="dark-input w-full"
                      placeholder={editRecord.record_type === 'MX' ? '10' : '-'}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1">TTL (seconds)</label>
                    <input
                      type="number"
                      min="60"
                      value={editTtl}
                      onChange={(e) => setEditTtl(e.target.value)}
                      required
                      className="dark-input w-full"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    className="dark-btn"
                    onClick={() => setEditRecord(null)}
                    disabled={editBusy}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="dark-btn dark-btn-primary" disabled={editBusy}>
                    {editBusy ? 'Updating…' : 'Save Record'}
                  </button>
                </div>
              </form>
            )}
          </Modal>
        </>
      )}
    </Page>
  );
}

export function Transfers({ userId }) {
  const location = useLocation();
  const [rows, setRows] = useState([]);
  const [domains, setDomains] = useState([]);
  const [domainId, setDomainId] = useState(new URLSearchParams(location.search).get('domain') || '');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    api.get('/transfers').then(setRows).catch((x) => setError(x.message));
    api.get('/domains').then(setDomains).catch((x) => setError(x.message));
  };

  useEffect(() => {
    load();
  }, []);

  async function create(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api.post(`/domains/${f.get('domain')}/transfers`, {
        receiverEmail: f.get('email'),
      });
      form.reset();
      setDomainId('');
      setNotice('Transfer request sent.');
      await load();
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function respond(id, action) {
    setError('');
    setNotice('');
    try {
      await api.post(`/transfers/${id}/${action}`);
      setNotice(action === 'accept' ? 'Transfer accepted. Domain ownership updated.' : 'Transfer request rejected.');
      await load();
    } catch (x) {
      setError(x.message);
    }
  }

  return (
    <Page title="Domain Transfers" description="Safely transfer domain ownership between verified registered users.">
      <Notice message={notice} type="success" close={() => setNotice('')} />
      <Notice message={error} type="error" close={() => setError('')} />

      <form className="dark-panel p-4 mb-6 space-y-3" onSubmit={create}>
        <h3 className="text-sm font-semibold text-foreground">Initiate Push Transfer</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Select Domain</label>
            <select
              name="domain"
              required
              value={domainId}
              onChange={(e) => setDomainId(e.target.value)}
              className="dark-input w-full"
            >
              <option value="" disabled>
                -- Select domain to transfer --
              </option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                  {d.extension}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Recipient Account Email</label>
            <input
              name="email"
              type="email"
              placeholder="recipient@example.com"
              required
              className="dark-input w-full"
            />
          </div>
        </div>
        <button className="dark-btn dark-btn-primary" disabled={busy}>
          {busy ? 'Requesting…' : 'Send Transfer Request'}
        </button>
      </form>

      <Table
        rows={rows}
        columns={[
          {
            label: 'Domain',
            render: (r) => (
              <span className="font-semibold text-foreground">
                {r.name}
                <span className="text-muted-foreground">{r.extension}</span>
              </span>
            ),
          },
          { label: 'Sender', render: (r) => <span className="font-mono text-xs">{r.sender_email}</span> },
          { label: 'Recipient', render: (r) => <span className="font-mono text-xs">{r.receiver_email}</span> },
          {
            label: 'Status',
            render: (r) => <StatusChip status={r.status} statuses={APP_STATUSES} />,
          },
          {
            label: 'Action',
            render: (r) =>
              r.status === 'PENDING' &&
              Number(r.receiver_id) === Number(userId) && (
                <div className="dark-actions-group">
                  <button
                    className="dark-btn dark-btn-lime dark-btn-sm"
                    onClick={() => respond(r.id, 'accept')}
                  >
                    Accept
                  </button>
                  {/* Bollard TwoStepButton Guardrail for safe rejection */}
                  <TwoStepButton
                    size="sm"
                    variant="destructive"
                    armedLabel="Confirm Reject"
                    onConfirm={() => respond(r.id, 'reject')}
                  >
                    Reject
                  </TwoStepButton>
                </div>
              ),
          },
        ]}
        empty="No domain transfer requests on record."
      />
    </Page>
  );
}

export function Orders({ all = false }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(all ? '/admin/orders' : '/orders')
      .then(setRows)
      .catch((x) => setError(x.message));
  }, [all]);

  return (
    <Page
      title={all ? 'All Platform Orders' : 'Order History'}
      description={
        all
          ? 'Audited ledger of all domain registrations, renewals, and auction settlements.'
          :           'Records of registrations, annual renewals, and marketplace wins in this demo.'
      }
    >
      <Notice message={error} type="error" close={() => setError('')} />

      <Table
        rows={rows}
        columns={[
          { label: 'Order #', render: (r) => <span className="font-mono text-xs text-muted-foreground">#{r.id}</span> },
          {
            label: 'Concerned Domain',
            render: (r) =>
              r.name ? (
                <span className="font-semibold text-foreground">
                  {r.name}
                  <span className="text-muted-foreground">{r.extension}</span>
                </span>
              ) : (
                '-'
              ),
          },
          {
            label: 'Order Type',
            render: (r) => <span className="dark-tag font-semibold">{r.order_type.replace('_', ' ')}</span>,
          },
          {
            label: 'Order Amount',
            render: (r) => <span className="font-mono font-medium">${Number(r.amount).toFixed(2)}</span>,
          },
          {
            label: 'Order Status',
            render: (r) => <StatusChip status={r.status} statuses={APP_STATUSES} />,
          },
          {
            label: 'Simulated Payment',
            render: (r) => <StatusChip status={r.payment_status} statuses={APP_STATUSES} />,
          },
          { label: 'Timestamp', render: (r) => <span className="font-mono text-xs">{r.created_at}</span> },
        ]}
        empty="No orders found."
      />
    </Page>
  );
}

export function Admin() {
  const [data, setData] = useState();
  const [tlds, setTlds] = useState([]);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    api.get('/admin/summary').then(setData).catch((x) => setError(x.message));
    api.get('/admin/tlds').then(setTlds).catch((x) => setError(x.message));
  };

  useEffect(load, []);

  async function updatePrice(e, id) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await api.put(`/admin/tlds/${id}`, {
        registration_price: f.get('registration_price'),
        renewal_price: f.get('renewal_price'),
      });
      setMsg('TLD pricing successfully synchronized.');
      load();
    } catch (x) {
      setError(x.message);
    }
  }

  return (
    <Page
      title="Admin Control Center"
      description="Demo payment records, auction activity, and TLD registry pricing."
    >
      <Notice message={error} type="error" close={() => setError('')} />
      <Notice message={msg} type="success" close={() => setMsg('')} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card
          title="Simulated Payment Total"
          value={data?.revenue ? `$${Number(data.revenue).toFixed(2)}` : '$0.00'}
          sub="Recorded in the demo; no money collected"
          icon={Coins}
        />
        <Card
          title="Live Auctions"
          value={data?.liveAuctions}
          sub="Actively accepting bids"
          icon={Gavel}
        />
        <Card
          title="Settled Auctions"
          value={data?.closedAuctions}
          sub="Closed or transferred"
          icon={CheckCircle2}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <section className="dark-panel p-5">
          <h2 className="text-base font-bold text-foreground mb-4">Payment Ledger Outcomes</h2>
          <Table
            rows={data?.payments || []}
            columns={[
              { label: 'Payment Outcome', render: (r) => <StatusChip status={r.status} statuses={APP_STATUSES} /> },
              { label: 'Transaction Count', render: (r) => <span className="font-mono font-semibold">{r.count}</span> },
            ]}
          />
        </section>

        <section className="dark-panel p-5">
          <h2 className="text-base font-bold text-foreground mb-4">Expiring Domains Alert</h2>
          <Table
            rows={data?.expiringDomains || []}
            columns={[
              {
                label: 'Domain',
                render: (r) => (
                  <span className="font-semibold text-foreground">
                    {r.name}
                    <span className="text-muted-foreground">{r.extension}</span>
                  </span>
                ),
              },
              { label: 'Expiry Date', render: (r) => <span className="font-mono text-xs text-amber-400">{r.expires_at}</span> },
            ]}
            empty="No domains nearing expiry."
          />
        </section>
      </div>

      <section className="dark-panel p-5 mt-6">
        <h2 className="text-base font-bold text-foreground mb-2">TLD Registry Pricing</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Control standard registration and renewal prices per domain extension.
        </p>

        <div className="space-y-3">
          {tlds.map((t) => (
            <form
              className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-surface border border-white/5"
              key={`${t.id}-${t.registration_price}-${t.renewal_price}`}
              onSubmit={(e) => updatePrice(e, t.id)}
            >
              <span className="font-mono font-bold text-blue-400 min-w-[70px] text-base">{t.extension}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Register: $</span>
                <input
                  name="registration_price"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={t.registration_price}
                  className="dark-input w-28 text-sm"
                  aria-label={`${t.extension} registration price`}
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Renew: $</span>
                <input
                  name="renewal_price"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={t.renewal_price}
                  className="dark-input w-28 text-sm"
                  aria-label={`${t.extension} renewal price`}
                />
              </div>
              <button className="dark-btn dark-btn-sm ml-auto">Save</button>
            </form>
          ))}
        </div>
      </section>
    </Page>
  );
}
