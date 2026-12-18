import AdminPage from './AdminPage.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  Award,
  Bell,
  Home,
  LayoutDashboard,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Compass,
  FilePlus2,
  HeartHandshake,
  LogOut,
  Menu,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import ItemCard from './ItemCard.jsx';
import {
  AuthModal,
  ClaimModal,
  ContactSettingsModal,
  DetailModal,
  HandoverContactModal,
  LeadHandoverModal,
  LeadModal,
  LeadsModal,
  PasswordResetModal,
  ReportModal,
  ReviewClaimsModal,
} from './Modals.jsx';
import {
  createReport,
  getMyActivity,
  getNotifications,
  getFounditImpact,
  getFounditPublicReviews,
  getFounditAdminAccess,
  markAllNotificationsRead,
  markNotificationRead,
  getReports,
  signInUser,
  signOutUser,
  submitLead,
  subscribeToAuth,
  subscribeToNotifications,
  subscribeToReports,
} from './api.js';

const WORKFLOW_NOTIFICATION_TYPES = new Set([
  'message_received',
  'claim_started',
  'claim_ready_for_review',
  'claim_verified',
  'claim_manual_review',
  'claim_approved',
  'claim_rejected',
  'claimant_declined',
  'contact_consent_requested',
  'contact_consent_withdrawn',
  'contact_exchange_ready',
  'handover_progress',
  'finder_marked_handover',
  'claimant_marked_handover',
  'handover_completed',
  'review_received',
  'lead_connection_accepted',
  'lead_connection_declined',
  'lead_contact_consent_requested',
  'lead_contact_consent_withdrawn',
  'lead_contact_exchange_ready',
  'lead_handover_progress',
  'lead_handover_confirmation_needed',
  'lead_handover_completed',
  'lead_review_received',
]);

function Logo({ onClick }) {
  return (
    <button className="brand" onClick={onClick} aria-label="FoundIt home">
      <span className="brand-symbol"><Search size={18} strokeWidth={2.7} /><i /></span>
      <span>found<span>it</span><b>.</b></span>
    </button>
  );
}

function Header({ user, adminAccess, page, onNavigate, onAuth, onReport, onSignOut, unreadCount }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navItems = [
    { id: 'home', label: 'Home', icon: <Home size={17} /> },
    { id: 'browse', label: 'Discover', icon: <Compass size={17} /> },
    { id: 'alerts', label: 'Alerts', icon: <Bell size={17} />, count: unreadCount },
    { id: 'dashboard', label: 'My activity', icon: <LayoutDashboard size={17} /> },
    { id: 'impact', label: 'Impact & reviews', icon: <Award size={17} /> },
  ];
  function navigate(next) {
    setMenuOpen(false);
    onNavigate(next);
  }
  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo onClick={() => navigate('home')} />
        <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`} aria-label="Main navigation">
          {navItems.map((item) => (
            <button key={item.id} className={page === item.id ? 'nav-active' : ''} onClick={() => navigate(item.id)} type="button">
              {item.icon}<span>{item.label}</span>
              {item.count > 0 && <span className="nav-notification-count">{item.count > 99 ? '99+' : item.count}</span>}
            </button>
          ))}
        </nav>
        <div className="header-actions">
          {user && adminAccess?.allowed && (
            <button
              className={`button button-outline header-admin-button ${page === 'admin' ? 'is-active' : ''}`}
              onClick={() => navigate('admin')}
              type="button"
              aria-label="Open FoundIt Admin Panel"
            >
              <ShieldCheck size={16} /> Admin
            </button>
          )}
          {user ? (
            <div className="user-menu">
              <span className="user-avatar">{(user.displayName || user.email || 'F').slice(0, 1).toUpperCase()}</span>
              <span className="user-name">{user.displayName || 'My account'}</span>
              <button className="icon-button signout-button" onClick={onSignOut} title="Sign out" type="button"><LogOut size={16} /></button>
            </div>
          ) : <button className="button button-quiet sign-in-button" onClick={onAuth} type="button">Sign in</button>}
          <button className="button button-primary header-report" onClick={onReport} type="button"><FilePlus2 size={16} /> Report an item</button>
        </div>
        <button className="mobile-menu-button" onClick={() => setMenuOpen((value) => !value)} aria-label="Toggle navigation" type="button">
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

function Hero({ onSearch, search, onBrowse }) {
  return (
    <section className="hero-section">
      <div className="hero-glow hero-glow-one" /><div className="hero-glow hero-glow-two" />
      <div className="hero-grid">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-pulse" /> A community that looks out for each other</div>
          <h1>Lost something?<br /><em>Let’s bring it home.</em></h1>
          <p className="hero-subtitle">One small connection can make someone’s day. Find what’s missing, return what’s found, and make every handover a little safer.</p>
          <form className="hero-search" onSubmit={(event) => { event.preventDefault(); onBrowse(); }}>
            <Search size={20} />
            <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search for an item, place or category…" aria-label="Search reports" />
            <button type="submit">Search <ArrowRight size={16} /></button>
          </form>
          <div className="hero-actions">
            <button className="button button-lime" onClick={onBrowse}>Explore recent reports <ArrowUpRight size={17} /></button>
            <button className="hero-text-button" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>See how it works <ArrowDown size={16} /></button>
          </div>
          <div className="hero-proof"><div className="avatar-stack"><span>AS</span><span>MK</span><span>RP</span><span>+</span></div><span><b>Good people, good finds.</b><small>Every item deserves a way back.</small></span></div>
        </div>
        <div className="hero-art-wrap" aria-label="Illustration of a found item card">
          <div className="hero-orbit orbit-large" /><div className="hero-orbit orbit-small" />
          <div className="hero-art-card hero-art-main">
            <div className="art-card-top"><span className="art-card-icon"><PackageCheck size={18} /></span><span className="art-card-status"><i /> FOUND</span></div>
            <div className="hero-backpack">🎒</div>
            <div className="art-card-title">A little something<br />found its way here.</div>
            <div className="art-card-bottom"><span><MapPinMini /> Main library</span><span className="art-card-link"><ArrowUpRight size={16} /></span></div>
          </div>
          <div className="floating-note note-top"><span className="note-icon note-green"><Check size={15} /></span><span><b>Owner verified</b><small>Private by design</small></span></div>
          <div className="floating-note note-bottom"><span className="note-icon note-orange"><HeartHandshake size={16} /></span><span><b>One happy reunion</b><small>That’s what it’s all about</small></span></div>
          <div className="hero-sparkle sparkle-one">✳</div><div className="hero-sparkle sparkle-two">✦</div>
        </div>
      </div>
      <div className="hero-bottomline"><span>MADE FOR MOMENTS THAT MATTER</span><div><i /> TRUST FIRST <i /> COMMUNITY ALWAYS <i /> SAFE HANDOVERS</div></div>
    </section>
  );
}

function MapPinMini() {
  return <span className="mini-pin">⌖</span>;
}

function SectionHeading({ eyebrow, title, subtitle, action, onAction }) {
  return (
    <div className="section-heading">
      <div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{subtitle && <p className="section-subtitle">{subtitle}</p>}</div>
      {action && <button className="button button-outline" onClick={onAction}>{action} <ArrowUpRight size={16} /></button>}
    </div>
  );
}

function FilterBar({ filter, onFilter, search, onSearch, count }) {
  return (
    <div className="filter-toolbar">
      <div className="filter-pills">
        {[['all', 'All reports'], ['found', 'Found items'], ['lost', 'Lost items']].map(([value, label]) => (
          <button key={value} className={filter === value ? 'filter-active' : ''} onClick={() => onFilter(value)}>{label}</button>
        ))}
      </div>
      <div className="filter-right">
        <label className="compact-search"><Search size={15} /><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search reports" /></label>
        <span className="result-count">{count} reports</span>
      </div>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { number: '01', icon: <FilePlus2 size={20} />, title: 'Report an item', body: 'Share the public details. If you found it, add private clues for ownership verification.', tone: 'step-blue' },
    { number: '02', icon: <Search size={20} />, title: 'Find a possible match', body: 'Browse recent reports or receive an alert when a matching category is reported.', tone: 'step-green' },
    { number: '03', icon: <ShieldCheck size={20} />, title: 'Verify ownership', body: 'Answer 4–8 item-specific MCQs. You get up to three attempts; the finder makes the final decision.', tone: 'step-orange' },
    { number: '04', icon: <HeartHandshake size={20} />, title: 'Connect safely', body: 'After approval, both people separately agree before either phone number is shared.', tone: 'step-blue' },
    { number: '05', icon: <PackageCheck size={20} />, title: 'Confirm the return', body: 'Both people confirm the physical handover. Then they can leave verified reviews.', tone: 'step-green' },
  ];
  return (
    <section className="how-section" id="how-it-works">
      <SectionHeading eyebrow="SIMPLE, THOUGHTFUL, SECURE" title="From report to safe return." subtitle="Five clear steps. Both people stay informed at every stage." />
      <div className="steps-grid">{steps.map((step) => <article className="step-card" key={step.number}><div className="step-top"><span className={`step-icon ${step.tone}`}>{step.icon}</span><span>{step.number}</span></div><h3>{step.title}</h3><p>{step.body}</p></article>)}</div>
    </section>
  );
}

function TrustStrip() {
  const features = [
    { icon: <ShieldCheck size={19} />, title: 'Private verification', text: 'Ownership answers stay protected.' },
    { icon: <Bell size={19} />, title: 'Useful notifications', text: 'Get alerts for relevant matches.' },
    { icon: <HeartHandshake size={19} />, title: 'Safer handovers', text: 'The finder makes the final decision.' },
  ];
  return (
    <div className="trust-strip trust-features">
      {features.map((feature) => (
        <div className="trust-stat" key={feature.title}>
          <span className="trust-feature-icon">{feature.icon}</span>
          <span><strong>{feature.title}</strong><small>{feature.text}</small></span>
        </div>
      ))}
    </div>
  );
}

function FounderSection() {
  const team = [
    { initials: 'KJ', name: 'Kunjal Jawalkar' },
    { initials: 'SW', name: 'Sneha Wahval' },
    { initials: 'VV', name: 'Vaibhavi Vakarekar' },
  ];
  return (
    <section className="about-team-section page-container" id="about-foundit">
      <div className="about-team-shell">
        <div className="about-team-heading">
          <span className="about-team-pill">ABOUT FOUNDIT</span>
          <h2>Meet the FoundIt Team</h2>
          <p>Built to help lost belongings find their way home.</p>
        </div>
        <article className="about-founder-card">
          <div className="about-initial-avatar about-founder-avatar">PM</div>
          <h3>Paras Mohite</h3>
        </article>
        <div className="about-project-grid">
          {team.map((member) => (
            <article className="about-member-card" key={member.initials}>
              <div className="about-initial-avatar">{member.initials}</div>
              <h3>{member.name}</h3>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomePage({ reports, search, setSearch, filter, setFilter, onOpen, onBrowse, onReport }) {
  const filtered = useMemo(() => filterReports(reports, filter, search).slice(0, 3), [reports, filter, search]);
  return (
    <>
      <Hero search={search} onSearch={setSearch} onBrowse={onBrowse} />
      <TrustStrip />
      <section className="community-section page-container">
        <SectionHeading eyebrow="THE COMMUNITY BOARD" title="A few things looking for home." subtitle="Browse recent reports from people in your community." action="See all reports" onAction={onBrowse} />
        <FilterBar filter={filter} onFilter={setFilter} search={search} onSearch={setSearch} count={filterReports(reports, filter, search).length} />
        {filtered.length ? <div className="item-grid">{filtered.map((item) => <ItemCard key={item.id} item={item} onOpen={onOpen} />)}</div> : <EmptyReports />}
      </section>
      <HowItWorks />
      <section className="closing-cta page-container"><div className="closing-cta-inner"><div className="closing-spark">✳</div><p className="eyebrow">A LITTLE KINDNESS GOES A LONG WAY</p><h2>Be the reason it<br /><em>gets back home.</em></h2><p>Whether you’ve lost something or found it, there’s a place to start right here.</p></div></section>
      <FounderSection />
    </>
  );
}

function BrowsePage({ reports, search, setSearch, filter, setFilter, onOpen }) {
  const filtered = useMemo(() => filterReports(reports, filter, search), [reports, filter, search]);
  return (
    <main className="page-container browse-page">
      <div className="browse-intro"><div><p className="eyebrow">COMMUNITY BOARD</p><h1>Discover what’s<br /><em>out there.</em></h1><p>Every report is a chance to make a connection. Search, browse, and help something find its way home.</p></div><div className="browse-orb"><Compass size={42} /><span>Find your<br />way back</span></div></div>
      <FilterBar filter={filter} onFilter={setFilter} search={search} onSearch={setSearch} count={filtered.length} />
      {filtered.length ? <div className="item-grid browse-grid">{filtered.map((item) => <ItemCard key={item.id} item={item} onOpen={onOpen} />)}</div> : <EmptyReports />}
    </main>
  );
}

function filterReports(reports, filter, search) {
  const term = search.trim().toLowerCase();
  return reports.filter((item) => {
    const matchesType = filter === 'all' || item.type === filter;
    const haystack = `${item.title || ''} ${item.description || ''} ${item.category || ''} ${item.location || ''}`.toLowerCase();
    return matchesType && (!term || haystack.includes(term));
  }).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

function EmptyReports() {
  return <div className="empty-state"><span className="empty-icon"><Search size={25} /></span><h3>No matching reports just yet</h3><p>Try another search or switch the report filter. New finds are added by the community every day.</p></div>;
}

function DashboardPage({ user, activity, loading, tab, setTab, onReport, onOpen, onReview, onManageContact, onViewContact }) {
  const reports = activity.reports || [];
  const submittedClaims = activity.claims || [];
  const receivedClaims = activity.receivedClaims || [];
  const reportCount = reports.length;
  const submittedCount = submittedClaims.length;
  const receivedCount = receivedClaims.length;

  function statusText(status, verificationPassed) {
    if (status === 'approved') return 'Approved';
    if (status === 'rejected') return 'Declined';
    if (status === 'manual_review') return 'Manual review';
    if (verificationPassed) return 'Ready for finder review';
    return 'Verification in progress';
  }

  return (
    <main className="page-container dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <p className="eyebrow">YOUR FOUNDIT SPACE</p>
          <h1>Good to have you,<br /><em>{(user?.displayName || 'friend').split(' ')[0]}.</em></h1>
          <p>Here’s where your reports and ownership claims come together.</p>
        </div>
        <div className="dashboard-welcome-art"><span>✳</span><HeartHandshake size={43} /></div>
      </div>

      <div className="dashboard-stats">
        <div><span className="dash-stat-icon stat-indigo"><FilePlus2 size={17} /></span><span><b>{reportCount}</b><small>My reports</small></span></div>
        <div><span className="dash-stat-icon stat-green"><ShieldCheck size={17} /></span><span><b>{submittedCount}</b><small>Claims submitted</small></span></div>
        <div><span className="dash-stat-icon stat-orange"><Bell size={17} /></span><span><b>{receivedCount}</b><small>Claims received</small></span></div>
      </div>

      <div className="dashboard-contact-action">
        <button className="button button-outline" onClick={onManageContact}>Manage private contact sharing</button>
      </div>

      <div className="dashboard-content-head">
        <div><p className="eyebrow">YOUR ACTIVITY</p><h2>Keep track of the little things.</h2></div>
        <button className="button button-primary" onClick={onReport}><FilePlus2 size={16} /> New report</button>
      </div>

      <div className="dashboard-tabs">
        <button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>My reports <span>{reportCount}</span></button>
        <button className={tab === 'submitted' ? 'active' : ''} onClick={() => setTab('submitted')}>Claims submitted <span>{submittedCount}</span></button>
        <button className={tab === 'received' ? 'active' : ''} onClick={() => setTab('received')}>Claims received <span>{receivedCount}</span></button>
      </div>

      {loading ? (
        <div className="loading-state"><span className="spinner" />Loading your activity…</div>
      ) : tab === 'reports' ? (
        reportCount ? (
          <div className="activity-list">
            {reports.map((item) => (
              <div className="activity-row" key={item.id}>
                <div className={`activity-item-icon art-${item.tone || 'blue'}`}>{item.emoji || '📦'}</div>
                <div className="activity-main">
                  <b>{item.title}</b>
                  <span>{item.type === 'found' ? 'Found item' : 'Lost item'} · {item.location}</span>
                </div>
                <span className={`status-chip ${item.status === 'open' ? 'status-open' : ''}`}>{item.status || 'Open'}</span>
                <button className="icon-button" onClick={() => item.type === 'found' ? onReview(item) : onOpen(item)} aria-label={item.type === 'found' ? 'Review claims' : 'View report'}><ArrowUpRight size={18} /></button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state"><span className="empty-icon"><FilePlus2 size={24} /></span><h3>Your first report starts here.</h3><p>Post a lost or found item and keep an eye on updates from this page.</p><button className="button button-primary" onClick={onReport}>Create a report <ArrowRight size={16} /></button></div>
        )
      ) : tab === 'submitted' ? (
        submittedCount ? (
          <div className="activity-list">
            {submittedClaims.map((claim) => (
              <div className="activity-row" key={claim.id}>
                <div className="activity-item-icon art-green"><ShieldCheck size={20} /></div>
                <div className="activity-main">
                  <b>{claim.reportTitle || 'Ownership claim'}</b>
                  <span>Submitted {claim.createdAt ? new Date(claim.createdAt).toLocaleDateString() : 'recently'}</span>
                </div>
                <span className="status-chip">{statusText(claim.status, claim.verificationPassed)}</span>
                {claim.status === 'approved' && <button className="button button-quiet button-small" onClick={() => onViewContact(claim.id)}>Handover contact</button>}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state"><span className="empty-icon"><ShieldCheck size={24} /></span><h3>No claims submitted yet.</h3><p>When you recognise an item, start an ownership claim from its report.</p><button className="button button-outline" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Explore reports <ArrowUpRight size={16} /></button></div>
        )
      ) : (
        receivedCount ? (
          <div className="activity-list">
            {receivedClaims.map((claim) => (
              <div className="activity-row" key={claim.id}>
                <div className="activity-item-icon art-orange"><Bell size={20} /></div>
                <div className="activity-main">
                  <b>{claim.reportTitle || 'Your found item'}</b>
                  <span>Claim received · {claim.createdAt ? new Date(claim.createdAt).toLocaleDateString() : 'recently'}</span>
                </div>
                <span className="status-chip">{statusText(claim.status, claim.verificationPassed)}</span>
                {claim.report && (claim.verificationPassed || claim.status === 'manual_review' || claim.status === 'approved' || claim.status === 'rejected') && (
                  <button className="button button-quiet button-small" onClick={() => onReview(claim.report)}>Review claim</button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state"><span className="empty-icon"><Bell size={24} /></span><h3>No claims received yet.</h3><p>When someone starts an ownership claim on one of your found-item reports, it will appear here.</p></div>
        )
      )}

      <div className="dashboard-security"><span><ShieldCheck size={19} /></span><div><b>Your privacy matters.</b><p>Private ownership clues and expected answers are never displayed in your public reports or claim history.</p></div></div>
    </main>
  );
}

function NotificationsPage({ notifications, loading, onOpen, onMarkAll }) {
  const unread = notifications.filter((item) => !item.is_read).length;
  return (
    <main className="page-container notifications-page">
      <div className="notifications-heading">
        <div><p className="eyebrow">YOUR UPDATES</p><h1>Notifications</h1><p>Relevant item matches, messages and claim updates in one place.</p></div>
        {unread > 0 && <button className="button button-outline" onClick={onMarkAll} type="button">Mark all as read</button>}
      </div>
      {loading ? <div className="loading-state"><span className="spinner" />Loading notifications…</div> : notifications.length === 0 ? (
        <div className="empty-state"><span className="empty-icon"><Bell size={25} /></span><h3>You’re all caught up.</h3><p>When someone posts a matching item, sends you a message or updates a claim, it will appear here.</p></div>
      ) : (
        <div className="notification-list">
          {notifications.map((item) => (
            <button className={`notification-card ${item.is_read ? '' : 'notification-unread'}`} key={item.id} onClick={() => onOpen(item)} type="button">
              <span className="notification-card-icon"><Bell size={18} /></span>
              <span className="notification-card-content">
                <strong>{item.title || 'FoundIt update'}</strong>
                <span>{item.body || item.message}</span>
                <small>{item.created_at ? new Date(item.created_at).toLocaleString() : 'Recently'}</small>
              </span>
              {!item.is_read && <span className="notification-unread-dot" aria-label="Unread" />}
              <ArrowUpRight size={17} />
            </button>
          ))}
        </div>
      )}
    </main>
  );
}

function ImpactPage() {
  const [impact, setImpact] = useState({ itemsReturned: 0, verifiedReviews: 0, averageRating: 0 });
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getFounditImpact(), getFounditPublicReviews(30)])
      .then(([stats, rows]) => {
        if (!active) return;
        setImpact(stats || { itemsReturned: 0, verifiedReviews: 0, averageRating: 0 });
        setReviews(Array.isArray(rows) ? rows : []);
      })
      .catch((err) => { if (active) setError(err?.message || 'Could not load community impact.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="page-container impact-page">
      <div className="impact-heading">
        <p className="eyebrow">COMMUNITY IMPACT</p>
        <h1>Every return <em>matters.</em></h1>
        <p>Real handovers and feedback from people who used FoundIt.</p>
      </div>
      {loading ? <div className="loading-state"><span className="spinner" />Loading verified results…</div> : (
        <>
          <div className="impact-stats-grid">
            <article><PackageCheck size={22} /><strong>{Number(impact.itemsReturned || 0)}</strong><span>Items returned</span></article>
            <article><Award size={22} /><strong>{Number(impact.verifiedReviews || 0)}</strong><span>Verified reviews</span></article>
            <article><Sparkles size={22} /><strong>{Number(impact.averageRating || 0).toFixed(1)}/5</strong><span>Average rating</span></article>
          </div>
          <section className="impact-reviews-section">
            <div className="section-heading"><div><p className="eyebrow">REAL COMMUNITY EXPERIENCES</p><h2>Verified reviews</h2><p className="section-subtitle">Reviews appear only after both people confirm a completed handover.</p></div></div>
            {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
            {reviews.length === 0 ? (
              <div className="empty-state"><span className="empty-icon"><HeartHandshake size={25} /></span><h3>No verified reviews yet</h3><p>When a handover is completed and someone shares feedback, it will appear here.</p></div>
            ) : (
              <div className="impact-review-grid">
                {reviews.map((review, index) => (
                  <article className="impact-review-card" key={`${review.createdAt || index}-${index}`}>
                    <div className="impact-review-stars" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(Number(review.rating) || 0)}{'☆'.repeat(5 - (Number(review.rating) || 0))}</div>
                    <p>{review.review}</p>
                    <strong>{review.reviewer || 'FoundIt member'}</strong>
                    <span>{review.itemTitle || 'Completed item return'} · Verified handover</span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function Footer({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div><Logo onClick={() => onNavigate('home')} /><p>Good people.<br />Good finds.<br />A little more care in every handover.</p></div>
        <div className="footer-links"><button onClick={() => onNavigate('browse')}>Discover</button><button onClick={() => onNavigate('impact')}>Impact & reviews</button><button onClick={() => { onNavigate('home'); document.getElementById('about-foundit')?.scrollIntoView({ behavior: 'smooth' }); }}>About FoundIt</button><button onClick={() => onNavigate('dashboard')}>My activity</button></div>
        <div className="footer-note"><ShieldCheck size={17} /> Built around trust, privacy and people.</div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} FoundIt</span><span>Made with purpose by the FoundIt team.</span></div>
    </footer>
  );
}

export default function App() {
  const [page, setPage] = useState('home');
  const [reports, setReports] = useState([]);
  const [user, setUser] = useState(null);
  const [adminAccess, setAdminAccess] = useState({ allowed: false, role: null });
  const [activity, setActivity] = useState({ reports: [], claims: [], receivedClaims: [] });
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [dashboardTab, setDashboardTab] = useState('reports');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reviewReport, setReviewReport] = useState(null);
  const [selectedClaimId, setSelectedClaimId] = useState(null);
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [workflowPopup, setWorkflowPopup] = useState(null);
  const [returnToHandoverAfterSettings, setReturnToHandoverAfterSettings] = useState(null);
  const [pendingAfterAuth, setPendingAfterAuth] = useState(null);
  const [toast, setToast] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);

  async function refreshReports() {
    const result = await getReports();
    setReports(result);
    return result;
  }

  async function refreshActivity(activeUser = user) {
    if (!activeUser) {
      setActivity({ reports: [], claims: [], receivedClaims: [] });
      return;
    }
    setActivityLoading(true);
    try {
      setActivity(await getMyActivity(activeUser));
    } catch (error) {
      showToast(error?.message || 'Could not refresh activity.');
    } finally {
      setActivityLoading(false);
    }
  }

  async function refreshNotifications() {
    if (!user) {
      setNotifications([]);
      return;
    }
    setNotificationsLoading(true);
    try {
      setNotifications(await getNotifications());
    } catch (error) {
      showToast(error?.message || 'Could not load notifications.');
    } finally {
      setNotificationsLoading(false);
    }
  }

  function showToast(message) {
    setToast(message);
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => setToast(''), 4200);
  }

  useEffect(() => {
    let active = true;

    getReports()
      .then((result) => { if (active) setReports(result); })
      .catch((error) => { if (active) showToast(error?.message || 'Reports could not be loaded.'); })
      .finally(() => { if (active) setInitialLoading(false); });

    const unsubscribeAuth = subscribeToAuth((nextUser, event) => {
      if (!active) return;
      setUser(nextUser);
      if (event === 'PASSWORD_RECOVERY') setModal('password-reset');

      if (nextUser) {
        window.setTimeout(() => {
          getFounditAdminAccess()
            .then((access) => { if (active) setAdminAccess(access || { allowed: false, role: null }); })
            .catch(() => { if (active) setAdminAccess({ allowed: false, role: null }); });
        }, 0);
      } else {
        setAdminAccess({ allowed: false, role: null });
      }

      getReports()
        .then((latestReports) => { if (active) setReports(latestReports); })
        .catch((error) => { if (active) showToast(error?.message || 'Could not refresh reports.'); });

      if (nextUser) {
        getMyActivity(nextUser)
          .then((nextActivity) => { if (active) setActivity(nextActivity); })
          .catch((error) => { if (active) showToast(error?.message || 'Could not load your activity.'); });
      } else {
        setActivity({ reports: [], claims: [], receivedClaims: [] });
      }
    });

    const unsubscribeReports = subscribeToReports(async () => {
      try {
        const latestReports = await getReports();
        if (active) setReports(latestReports);
      } catch (error) {
        if (active) showToast(error?.message || 'Could not refresh community reports.');
      }
    });

    return () => {
      active = false;
      unsubscribeAuth?.();
      unsubscribeReports?.();
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setNotifications([]);
      setWorkflowPopup(null);
      return undefined;
    }
    let active = true;
    async function load() {
      setNotificationsLoading(true);
      try {
        const rows = await getNotifications();
        if (active) {
          setNotifications(rows);
          const pendingWorkflow = rows
            .filter((row) => !row.is_read && WORKFLOW_NOTIFICATION_TYPES.has(row.notification_type))
            .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))[0];
          if (pendingWorkflow) setWorkflowPopup((current) => current || pendingWorkflow);
        }
      } catch (error) {
        if (active) showToast(error?.message || 'Could not load notifications.');
      } finally {
        if (active) setNotificationsLoading(false);
      }
    }
    load();
    const unsubscribe = subscribeToNotifications(user.uid, async (payload) => {
      // Only INSERT events create an immediate popup. UPDATE events (for example,
      // marking a notification read) simply refresh the notification list.
      if (payload?.eventType === 'INSERT' && payload?.new) {
        setNotifications((previous) => [payload.new, ...previous.filter((row) => row.id !== payload.new.id)]);
        if (WORKFLOW_NOTIFICATION_TYPES.has(payload.new.notification_type)) {
          setWorkflowPopup((current) => current || payload.new);
        }
      }
      try {
        const rows = await getNotifications();
        if (active) setNotifications(rows);
      } catch (error) {
        if (active) showToast(error?.message || 'Could not refresh notifications.');
      }
    });
    return () => { active = false; unsubscribe?.(); };
  }, [user?.uid]);

  function requireAuth(nextModal) {
    if (!user) {
      setPendingAfterAuth(nextModal);
      setModal('auth');
      return false;
    }
    setModal(nextModal);
    return true;
  }

  function navigate(next) {
    if ((next === 'dashboard' || next === 'alerts' || next === 'admin') && !user) {
      setPendingAfterAuth(next);
      setModal('auth');
      return;
    }
    if (next === 'admin' && !adminAccess?.allowed) {
      showToast('Admin access required.');
      return;
    }
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (next === 'dashboard') refreshActivity();
    if (next === 'alerts') refreshNotifications();
  }

  async function handleAuthSubmit(credentials) {
    const loggedIn = await signInUser(credentials);
    setUser(loggedIn);
    let nextAdminAccess = { allowed: false, role: null };
    try {
      nextAdminAccess = await getFounditAdminAccess();
    } catch {
      // Normal FoundIt sign-in must keep working if admin setup is not installed yet.
    }
    setAdminAccess(nextAdminAccess || { allowed: false, role: null });
    const nextActivity = await getMyActivity(loggedIn);
    setActivity(nextActivity);
    const pending = pendingAfterAuth;
    setPendingAfterAuth(null);

    if (pending === 'dashboard' || pending === 'alerts') setPage(pending);
    if (pending === 'admin') {
      if (nextAdminAccess?.allowed) setPage('admin');
      else showToast('This account does not have admin access.');
    }
    if (pending === 'claim' && selectedReport?.ownerId === loggedIn.uid) {
      setReviewReport(selectedReport);
      setModal('review');
    } else if (pending === 'contact-settings') {
      setModal('contact-settings');
    } else {
      setModal(pending === 'report' ? 'report' : pending === 'claim' ? 'claim' : pending === 'lead' ? 'lead' : null);
    }
    showToast(`Welcome${loggedIn.displayName ? `, ${loggedIn.displayName.split(' ')[0]}` : ''}!`);
  }

  async function handleSignOut() {
    try {
      await signOutUser();
      setUser(null);
      setAdminAccess({ allowed: false, role: null });
      setActivity({ reports: [], claims: [], receivedClaims: [] });
      setPage('home');
      setModal(null);
      showToast('You have been signed out.');
    } catch (error) {
      showToast(error?.message || 'Could not sign out.');
    }
  }

  async function handleCreateReport(values, photo) {
    if (!user) throw new Error('Please sign in before creating a report.');
    const created = await createReport({ user, values, photo });
    setReports((previous) => [created, ...previous.filter((item) => item.id !== created.id)]);
    await refreshActivity(user);
    showToast('Your report is live. Thanks for helping!');
    setPage('browse');
  }

  function openDetails(item) {
    setSelectedReport(item);
    setModal('detail');
  }

  function openClaim(item) {
    setSelectedReport(item);
    if (!user) {
      setPendingAfterAuth('claim');
      setModal('auth');
      return;
    }
    setModal('claim');
  }

  function openLead(item) {
    setSelectedReport(item);
    if (!user) {
      setPendingAfterAuth('lead');
      setModal('auth');
      return;
    }
    setModal('lead');
  }

  function openReport() {
    requireAuth('report');
  }

  function handleClaimSubmitted() {
    refreshActivity();
    showToast('Claim submitted for finder review.');
  }

  function openLeads(item) {
    if (!user || item.ownerId !== user.uid) {
      showToast('Only the owner can view received messages.');
      return;
    }
    setSelectedReport(item);
    setModal('leads');
  }

  async function handleLeadSubmit(report, message) {
    await submitLead(report, message);
    showToast('Your private lead has been sent to the finder.');
  }

  function openReview(item) {
    if (!user) {
      setPendingAfterAuth('dashboard');
      setModal('auth');
      return;
    }
    setReviewReport(item);
    setModal('review');
  }

  function openContactSettings() {
    if (!user) {
      setPendingAfterAuth('contact-settings');
      setModal('auth');
      return;
    }
    setModal('contact-settings');
  }

  function openHandoverContact(claimId) {
    setSelectedClaimId(claimId);
    setModal('handover-contact');
  }

  function openLeadHandover(leadId) {
    setSelectedLeadId(leadId);
    setModal('lead-handover');
  }

  async function handleMarkAllNotificationsRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((previous) => previous.map((item) => ({ ...item, is_read: true })));
      setWorkflowPopup(null);
    } catch (error) {
      showToast(error?.message || 'Could not mark notifications as read.');
    }
  }

  async function handleOpenNotification(notification) {
    try {
      if (!notification) return;
      if (!notification.is_read) {
        await markNotificationRead(notification.id);
        setNotifications((previous) => previous.map((item) => item.id === notification.id ? { ...item, is_read: true } : item));
      }
      if (workflowPopup?.id === notification.id) {
        const nextWorkflow = notifications
          .filter((item) => item.id !== notification.id && !item.is_read && WORKFLOW_NOTIFICATION_TYPES.has(item.notification_type))
          .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))[0] || null;
        setWorkflowPopup(nextWorkflow);
      }

      const type = notification.notification_type;
      if (type === 'lead_review_received') {
        navigate('impact');
        return;
      }
      if (notification.lead_id && [
        'lead_connection_accepted',
        'lead_contact_consent_requested',
        'lead_contact_consent_withdrawn',
        'lead_contact_exchange_ready',
        'lead_handover_progress',
        'lead_handover_confirmation_needed',
        'lead_handover_completed',
      ].includes(type)) {
        openLeadHandover(notification.lead_id);
        return;
      }
      if (type === 'lead_connection_declined') {
        setPage('dashboard');
        showToast(notification.title || 'The lost-item owner declined this connection.');
        return;
      }
      if (type === 'review_received') {
        navigate('impact');
        return;
      }
      if (type === 'claim_started') {
        await refreshActivity();
        setDashboardTab('received');
        setPage('dashboard');
        return;
      }
      if (notification.claim_id && [
        'claim_approved',
        'contact_consent_requested',
        'contact_consent_withdrawn',
        'contact_exchange_ready',
        'handover_progress',
        'finder_marked_handover',
        'claimant_marked_handover',
        'handover_completed',
      ].includes(type)) {
        setSelectedClaimId(notification.claim_id);
        setPage('dashboard');
        setModal('handover-contact');
        return;
      }

      if (['claim_rejected', 'claimant_declined'].includes(type)) {
        setPage('dashboard');
        showToast(notification.title || 'Your claim was updated.');
        return;
      }

      if (notification.item_id) {
        let item = reports.find((report) => report.id === notification.item_id);
        if (!item) {
          const latest = await getReports();
          setReports(latest);
          item = latest.find((report) => report.id === notification.item_id);
        }
        if (item && type === 'message_received') {
          setSelectedReport(item);
          setModal('leads');
          return;
        }
        if (item && ['claim_verified', 'claim_manual_review', 'claim_ready_for_review'].includes(type) && item.ownerId === user?.uid) {
          setReviewReport(item);
          setModal('review');
          return;
        }
        if (item) {
          openDetails(item);
          return;
        }
      }

      if (notification.claim_id) {
        setPage('dashboard');
        setDashboardTab('received');
        await refreshActivity();
        return;
      }
      navigate('alerts');
    } catch (error) {
      showToast(error?.message || 'Could not open this notification.');
    }
  }

  async function dismissWorkflowPopup() {
    const notification = workflowPopup;
    if (!notification) return;
    try {
      if (!notification.is_read) await markNotificationRead(notification.id);
      setNotifications((previous) => previous.map((item) => item.id === notification.id ? { ...item, is_read: true } : item));
      const nextWorkflow = notifications
        .filter((item) => item.id !== notification.id && !item.is_read && WORKFLOW_NOTIFICATION_TYPES.has(item.notification_type))
        .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))[0] || null;
      setWorkflowPopup(nextWorkflow);
    } catch (error) {
      showToast(error?.message || 'Could not mark notification as read.');
    }
  }

  function handleBrowse() {
    setPage('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  return (
    <div className="app-shell">
      <Header user={user} adminAccess={adminAccess} page={page} unreadCount={unreadCount} onNavigate={navigate} onAuth={() => setModal('auth')} onReport={openReport} onSignOut={handleSignOut} />
      {page === 'home' && <HomePage reports={reports} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} onOpen={openDetails} onBrowse={handleBrowse} onReport={openReport} />}
      {page === 'browse' && <BrowsePage reports={reports} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} onOpen={openDetails} />}
      {page === 'alerts' && user && <NotificationsPage notifications={notifications} loading={notificationsLoading} onOpen={handleOpenNotification} onMarkAll={handleMarkAllNotificationsRead} />}
      {page === 'impact' && <ImpactPage />}
      {page === 'admin' && user && adminAccess?.allowed && <AdminPage />}
      {page === 'dashboard' && user && <DashboardPage user={user} activity={activity} loading={activityLoading} tab={dashboardTab} setTab={setDashboardTab} onReport={openReport} onOpen={openDetails} onReview={openReview} onManageContact={openContactSettings} onViewContact={openHandoverContact} />}
      {initialLoading && page !== 'home' && <div className="page-container loading-state"><span className="spinner" />Loading FoundIt…</div>}
      <Footer onNavigate={navigate} />

      {modal === 'auth' && <AuthModal onClose={() => setModal(null)} onSubmit={handleAuthSubmit} />}
      {modal === 'password-reset' && <PasswordResetModal onClose={() => setModal(null)} />}
      {modal === 'contact-settings' && <ContactSettingsModal onClose={() => { setModal(returnToHandoverAfterSettings === 'lead' ? 'lead-handover' : returnToHandoverAfterSettings === 'claim' ? 'handover-contact' : null); setReturnToHandoverAfterSettings(null); }} />}
      {modal === 'handover-contact' && selectedClaimId && <HandoverContactModal claimId={selectedClaimId} onClose={() => setModal(null)} onManageContact={() => { setReturnToHandoverAfterSettings('claim'); setModal('contact-settings'); }} />}
      {modal === 'lead-handover' && selectedLeadId && <LeadHandoverModal leadId={selectedLeadId} onClose={() => setModal(null)} onManageContact={() => { setReturnToHandoverAfterSettings('lead'); setModal('contact-settings'); }} />}
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} onSubmit={handleCreateReport} />}
      {modal === 'detail' && selectedReport && <DetailModal item={selectedReport} user={user} onClose={() => setModal(null)} onClaim={openClaim} onReview={openReview} onLead={openLead} onViewLeads={openLeads} />}
      {modal === 'lead' && selectedReport && <LeadModal report={selectedReport} onClose={() => setModal(null)} onSubmit={handleLeadSubmit} />}
      {modal === 'leads' && selectedReport && <LeadsModal report={selectedReport} onClose={() => setModal(null)} onOpenHandover={openLeadHandover} />}
      {modal === 'claim' && selectedReport && <ClaimModal report={selectedReport} onClose={() => setModal(null)} onSubmitted={handleClaimSubmitted} />}
      {modal === 'review' && reviewReport && <ReviewClaimsModal report={reviewReport} onClose={() => setModal(null)} onUpdated={() => refreshActivity()} onViewContact={openHandoverContact} />}
      {workflowPopup && (
        <div className="workflow-popup-backdrop" role="presentation">
          <section className="workflow-popup" role="alertdialog" aria-modal="true" aria-labelledby="workflow-popup-title">
            <div className="workflow-popup-icon"><Bell size={21} /></div>
            <p className="eyebrow">FOUNDIT UPDATE</p>
            <h2 id="workflow-popup-title">{workflowPopup.title || 'You have a new update'}</h2>
            <p>{workflowPopup.body || workflowPopup.message || 'Open FoundIt to view the latest update.'}</p>
            <div className="workflow-popup-actions">
              <button type="button" className="button button-quiet" onClick={dismissWorkflowPopup}>Close</button>
              <button type="button" className="button button-primary" onClick={() => handleOpenNotification(workflowPopup)}>View update</button>
            </div>
          </section>
        </div>
      )}
      {toast && <div className="toast-message"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}
