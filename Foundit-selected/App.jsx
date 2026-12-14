import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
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
  LeadModal,
  LeadsModal,
  PasswordResetModal,
  ReportModal,
  ReviewClaimsModal,
} from './Modals.jsx';
import {
  createReport,
  getMyActivity,
  getReports,
  signInUser,
  signOutUser,
  submitLead,
  subscribeToAuth,
  subscribeToReports,
} from './api.js';

function Logo({ onClick }) {
  return (
    <button className="brand" onClick={onClick} aria-label="FoundIt home">
      <span className="brand-symbol"><Search size={18} strokeWidth={2.7} /><i /></span>
      <span>found<span>it</span><b>.</b></span>
    </button>
  );
}

function Header({ user, page, onNavigate, onAuth, onReport, onSignOut }) {
  const [menuOpen, setMenuOpen] = useState(false);
  function navigate(next) {
    setMenuOpen(false);
    onNavigate(next);
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo onClick={() => navigate('home')} />
        <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`}>
          <button className={page === 'browse' ? 'nav-active' : ''} onClick={() => navigate('browse')}>Discover</button>
          <button onClick={() => { navigate('home'); document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' }); }}>How it works</button>
          <button className={page === 'dashboard' ? 'nav-active' : ''} onClick={() => navigate('dashboard')}>My activity</button>
        </nav>
        <div className="header-actions">
          {user ? (
            <div className="user-menu">
              <span className="user-avatar">{(user.displayName || user.email || 'F').slice(0, 1).toUpperCase()}</span>
              <span className="user-name">{user.displayName || 'My account'}</span>
              <button className="icon-button signout-button" onClick={onSignOut} title="Sign out"><LogOut size={16} /></button>
            </div>
          ) : <button className="button button-quiet sign-in-button" onClick={onAuth}>Sign in</button>}
          <button className="button button-primary header-report" onClick={onReport}><FilePlus2 size={16} /> Report an item</button>
        </div>
        <button className="mobile-menu-button" onClick={() => setMenuOpen((value) => !value)} aria-label="Toggle navigation">
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

function Hero({ onSearch, search, onReport, onBrowse }) {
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
            <button className="button button-lime" onClick={onReport}>Post a report <ArrowUpRight size={17} /></button>
            <button className="hero-text-button" onClick={onBrowse}>Explore recent finds <ArrowDown size={16} /></button>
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

function HowItWorks({ onReport }) {
  const steps = [
    { number: '01', icon: <FilePlus2 size={20} />, title: 'Share what happened', body: 'Post a clear lost or found report. Found-item owners add private clues that never appear publicly.', tone: 'step-blue' },
    { number: '02', icon: <ShieldCheck size={20} />, title: 'Verify ownership safely', body: 'A claimant answers item-specific questions. The correct answers stay on the trusted backend.', tone: 'step-green' },
    { number: '03', icon: <HeartHandshake size={20} />, title: 'Make a safe handover', body: 'The finder reviews the claim, agrees on a safe handover, and the item can finally go home.', tone: 'step-orange' },
  ];
  return (
    <section className="how-section" id="how-it-works">
      <SectionHeading eyebrow="SIMPLE, THOUGHTFUL, SECURE" title="A better way to find your way back." subtitle="Three small steps. A much better chance of a happy ending." />
      <div className="steps-grid">{steps.map((step) => <article className="step-card" key={step.number}><div className="step-top"><span className={`step-icon ${step.tone}`}>{step.icon}</span><span>{step.number}</span></div><h3>{step.title}</h3><p>{step.body}</p></article>)}</div>
      <div className="how-cta"><div><span className="how-cta-icon"><Sparkles size={20} /></span><div><b>Have something to report?</b><span>It takes just a minute to help someone out.</span></div></div><button className="button button-primary" onClick={onReport}>Create a report <ArrowRight size={16} /></button></div>
    </section>
  );
}

function TrustStrip() {
  const stats = [
    { value: '01', label: 'One community', sub: 'People helping people' },
    { value: '03', label: 'Simple steps', sub: 'From report to reunion' },
    { value: '100%', label: 'Privacy-minded', sub: 'Private clues stay private' },
  ];
  return <div className="trust-strip">{stats.map((stat) => <div className="trust-stat" key={stat.value}><b>{stat.value}</b><span><strong>{stat.label}</strong><small>{stat.sub}</small></span></div>)}</div>;
}

function FounderSection() {
  return (
    <section className="founder-section page-container" id="about-foundit">
      <div className="founder-card">
        <div className="founder-mark">F.</div>
        <div>
          <p className="eyebrow">ABOUT THE PROJECT</p>
          <h2>Built to bring lost things home.</h2>
          <p>FoundIt is a community-driven lost-and-found platform designed to help people report missing belongings, verify ownership and arrange safer handovers.</p>
          <p className="founder-credit">Created and developed by <strong>Paras Mohite</strong>.</p>
        </div>
      </div>
    </section>
  );
}

function HomePage({ reports, search, setSearch, filter, setFilter, onOpen, onBrowse, onReport }) {
  const filtered = useMemo(() => filterReports(reports, filter, search).slice(0, 3), [reports, filter, search]);
  return (
    <>
      <Hero search={search} onSearch={setSearch} onReport={onReport} onBrowse={onBrowse} />
      <TrustStrip />
      <section className="community-section page-container">
        <SectionHeading eyebrow="THE COMMUNITY BOARD" title="A few things looking for home." subtitle="Browse recent reports from people in your community." action="See all reports" onAction={onBrowse} />
        <FilterBar filter={filter} onFilter={setFilter} search={search} onSearch={setSearch} count={filterReports(reports, filter, search).length} />
        {filtered.length ? <div className="item-grid">{filtered.map((item) => <ItemCard key={item.id} item={item} onOpen={onOpen} />)}</div> : <EmptyReports />}
      </section>
      <HowItWorks onReport={onReport} />
      <section className="closing-cta page-container"><div className="closing-cta-inner"><div className="closing-spark">✳</div><p className="eyebrow">A LITTLE KINDNESS GOES A LONG WAY</p><h2>Be the reason it<br /><em>gets back home.</em></h2><p>Whether you’ve lost something or found it, there’s a place to start right here.</p><button className="button button-lime" onClick={onReport}>Make a report <ArrowUpRight size={17} /></button></div></section>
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
  const reportCount = activity.reports.length;
  const claimCount = activity.claims.length;
  const approvedCount = activity.claims.filter((item) => item.status === 'approved').length;

  return (
    <main className="page-container dashboard-page">
      <div className="dashboard-welcome"><div><p className="eyebrow">YOUR FOUNDIT SPACE</p><h1>Good to have you,<br /><em>{(user?.displayName || 'friend').split(' ')[0]}.</em></h1><p>Here’s where your reports and ownership claims come together.</p></div><div className="dashboard-welcome-art"><span>✳</span><HeartHandshake size={43} /></div></div>
      <div className="dashboard-stats">
        <div><span className="dash-stat-icon stat-indigo"><FilePlus2 size={17} /></span><span><b>{reportCount}</b><small>Your reports</small></span></div>
        <div><span className="dash-stat-icon stat-green"><ShieldCheck size={17} /></span><span><b>{claimCount}</b><small>Your claims</small></span></div>
        <div><span className="dash-stat-icon stat-orange"><HeartHandshake size={17} /></span><span><b>{approvedCount}</b><small>Approved handovers</small></span></div>
      </div>
      <div className="dashboard-contact-action"><button className="button button-outline" onClick={onManageContact}>Manage private contact sharing</button></div>
      <div className="dashboard-content-head"><div><p className="eyebrow">YOUR ACTIVITY</p><h2>Keep track of the little things.</h2></div><button className="button button-primary" onClick={onReport}><FilePlus2 size={16} /> New report</button></div>
      <div className="dashboard-tabs"><button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>Your reports <span>{reportCount}</span></button><button className={tab === 'claims' ? 'active' : ''} onClick={() => setTab('claims')}>Your claims <span>{claimCount}</span></button></div>
      {loading ? <div className="loading-state"><span className="spinner" />Loading your activity…</div> : tab === 'reports' ? (
        reportCount ? <div className="activity-list">{activity.reports.map((item) => <div className="activity-row" key={item.id}><div className={`activity-item-icon art-${item.tone || 'blue'}`}>{item.emoji || '📦'}</div><div className="activity-main"><b>{item.title}</b><span>{item.type === 'found' ? 'Found item' : 'Lost item'} · {item.location}</span></div><span className={`status-chip ${item.status === 'open' ? 'status-open' : ''}`}>{item.status || 'Open'}</span><button className="icon-button" onClick={() => item.type === 'found' ? onReview(item) : onOpen(item)} aria-label={item.type === 'found' ? 'Review claims' : 'View report'}><ArrowUpRight size={18} /></button></div>)}</div> : (
          <div className="empty-state"><span className="empty-icon"><FilePlus2 size={24} /></span><h3>Your first report starts here.</h3><p>Post a lost or found item and keep an eye on updates from this page.</p><button className="button button-primary" onClick={onReport}>Create a report <ArrowRight size={16} /></button></div>
        )
      ) : claimCount ? (
        <div className="activity-list">{activity.claims.map((claim) => <div className="activity-row" key={claim.id}><div className="activity-item-icon art-green"><ShieldCheck size={20} /></div><div className="activity-main"><b>{claim.reportTitle || 'Ownership claim'}</b><span>Submitted {claim.createdAt ? new Date(claim.createdAt).toLocaleDateString() : 'recently'}</span></div><span className="status-chip">{(claim.status || 'submitted').replaceAll('_', ' ')}</span>{claim.status === 'approved' && <button className="button button-quiet button-small" onClick={() => onViewContact(claim.id)}>Handover contact</button>}</div>)}</div>
      ) : (
        <div className="empty-state"><span className="empty-icon"><ShieldCheck size={24} /></span><h3>No claims in your activity.</h3><p>When you recognise something that may be yours, start a secure claim from its report page.</p><button className="button button-outline" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Explore reports <ArrowUpRight size={16} /></button></div>
      )}
      <div className="dashboard-security"><span><ShieldCheck size={19} /></span><div><b>Your privacy matters.</b><p>Private ownership clues and expected answers are never displayed in your public reports or claim history.</p></div></div>
    </main>
  );
}

function Footer({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div><Logo onClick={() => onNavigate('home')} /><p>Good people.<br />Good finds.<br />A little more care in every handover.</p></div>
        <div className="footer-links"><button onClick={() => onNavigate('browse')}>Discover</button><button onClick={() => { onNavigate('home'); document.getElementById('about-foundit')?.scrollIntoView({ behavior: 'smooth' }); }}>About FoundIt</button><button onClick={() => onNavigate('dashboard')}>My activity</button></div>
        <div className="footer-note"><ShieldCheck size={17} /> Built around trust, privacy and people.</div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} FoundIt</span><span>Created and developed by Paras Mohite.</span></div>
    </footer>
  );
}

export default function App() {
  const [page, setPage] = useState('home');
  const [reports, setReports] = useState([]);
  const [user, setUser] = useState(null);
  const [activity, setActivity] = useState({ reports: [], claims: [] });
  const [activityLoading, setActivityLoading] = useState(false);
  const [dashboardTab, setDashboardTab] = useState('reports');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reviewReport, setReviewReport] = useState(null);
  const [selectedClaimId, setSelectedClaimId] = useState(null);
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
      setActivity({ reports: [], claims: [] });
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

      getReports()
        .then((latestReports) => { if (active) setReports(latestReports); })
        .catch((error) => { if (active) showToast(error?.message || 'Could not refresh reports.'); });

      if (nextUser) {
        getMyActivity(nextUser)
          .then((nextActivity) => { if (active) setActivity(nextActivity); })
          .catch(() => {});
      } else {
        setActivity({ reports: [], claims: [] });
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
    if (next === 'dashboard' && !user) {
      setPendingAfterAuth('dashboard');
      setModal('auth');
      return;
    }
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (next === 'dashboard') refreshActivity();
  }

  async function handleAuthSubmit(credentials) {
    const loggedIn = await signInUser(credentials);
    setUser(loggedIn);
    const nextActivity = await getMyActivity(loggedIn);
    setActivity(nextActivity);
    const pending = pendingAfterAuth;
    setPendingAfterAuth(null);

    if (pending === 'dashboard') setPage('dashboard');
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
      setActivity({ reports: [], claims: [] });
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

  function handleBrowse() {
    setPage('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="app-shell">
      <Header user={user} page={page} onNavigate={navigate} onAuth={() => setModal('auth')} onReport={openReport} onSignOut={handleSignOut} />
      {page === 'home' && <HomePage reports={reports} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} onOpen={openDetails} onBrowse={handleBrowse} onReport={openReport} />}
      {page === 'browse' && <BrowsePage reports={reports} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} onOpen={openDetails} />}
      {page === 'dashboard' && user && <DashboardPage user={user} activity={activity} loading={activityLoading} tab={dashboardTab} setTab={setDashboardTab} onReport={openReport} onOpen={openDetails} onReview={openReview} onManageContact={openContactSettings} onViewContact={openHandoverContact} />}
      {initialLoading && page !== 'home' && <div className="page-container loading-state"><span className="spinner" />Loading FoundIt…</div>}
      <Footer onNavigate={navigate} />

      {modal === 'auth' && <AuthModal onClose={() => setModal(null)} onSubmit={handleAuthSubmit} />}
      {modal === 'password-reset' && <PasswordResetModal onClose={() => setModal(null)} />}
      {modal === 'contact-settings' && <ContactSettingsModal onClose={() => setModal(null)} />}
      {modal === 'handover-contact' && selectedClaimId && <HandoverContactModal claimId={selectedClaimId} onClose={() => setModal(null)} />}
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} onSubmit={handleCreateReport} />}
      {modal === 'detail' && selectedReport && <DetailModal item={selectedReport} user={user} onClose={() => setModal(null)} onClaim={openClaim} onReview={openReview} onLead={openLead} onViewLeads={openLeads} />}
      {modal === 'lead' && selectedReport && <LeadModal report={selectedReport} onClose={() => setModal(null)} onSubmit={handleLeadSubmit} />}
      {modal === 'leads' && selectedReport && <LeadsModal report={selectedReport} onClose={() => setModal(null)} />}
      {modal === 'claim' && selectedReport && <ClaimModal report={selectedReport} onClose={() => setModal(null)} onSubmitted={handleClaimSubmitted} />}
      {modal === 'review' && reviewReport && <ReviewClaimsModal report={reviewReport} onClose={() => setModal(null)} onUpdated={() => refreshActivity()} onViewContact={openHandoverContact} />}
      {toast && <div className="toast-message"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}
