import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Clock3,
  Star,
} from 'lucide-react';
import {
  getFounditAdminAccess,
  getFounditAdminDashboard,
  getFounditAdminReports,
  getFounditAdminManagement,
  manageFounditAdmin,
  setFounditAdminItemVisibility,
  getFounditAdminActivity,
} from './api.js';

function StatCard({ icon, label, value }) {
  return (
    <article className="foundit-admin-stat">
      <span className="foundit-admin-stat-icon">{icon}</span>
      <div><strong>{Number(value || 0).toLocaleString()}</strong><small>{label}</small></div>
    </article>
  );
}

function dateLabel(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

function accountLabel(person) {
  if (!person) return 'Not available';
  return person.name || person.email || 'FoundIt member';
}

function PersonCard({ label, person }) {
  return (
    <div className="foundit-admin-person">
      <small>{label}</small>
      <strong>{accountLabel(person)}</strong>
      <small>{person?.email || 'No account email'}</small>
      <small>Phone on file: {person?.phoneOnFile ? 'Yes' : 'No'} · Profile sharing: {person?.phoneSharingEnabled ? 'Enabled' : 'Disabled'}</small>
    </div>
  );
}

function DateValue({ label, value }) {
  return <span>{label}<b>{dateLabel(value)}</b></span>;
}

function HandoverBlock({ handover, leftLabel, rightLabel }) {
  if (!handover) {
    return <div className="foundit-admin-case-block"><h4>Handover</h4><small>No handover record yet.</small></div>;
  }
  return (
    <div className="foundit-admin-case-block">
      <h4>Handover and contact timeline</h4>
      <div className="foundit-admin-timeline">
        <span>Status<b>{handover.status || '—'}</b></span>
        <span>Both people consented<b>{handover.bothContactConsented ? 'Yes' : 'No'}</b></span>
        <DateValue label={`${leftLabel} consent`} value={handover.finderContactConsentedAt || handover.ownerContactConsentedAt} />
        <DateValue label={`${rightLabel} consent`} value={handover.claimantContactConsentedAt || handover.informantContactConsentedAt} />
        <span>{leftLabel} progress<b>{handover.finderProgress || handover.ownerProgress || '—'}</b></span>
        <DateValue label={`${leftLabel} progress updated`} value={handover.finderProgressUpdatedAt || handover.ownerProgressUpdatedAt} />
        <span>{rightLabel} progress<b>{handover.claimantProgress || handover.informantProgress || '—'}</b></span>
        <DateValue label={`${rightLabel} progress updated`} value={handover.claimantProgressUpdatedAt || handover.informantProgressUpdatedAt} />
        <DateValue label={`${leftLabel} confirmed return`} value={handover.finderConfirmedAt || handover.ownerConfirmedAt} />
        <DateValue label={`${rightLabel} confirmed return`} value={handover.claimantConfirmedAt || handover.informantConfirmedAt} />
        <DateValue label="Handover created" value={handover.createdAt} />
        <DateValue label="Handover completed" value={handover.completedAt} />
      </div>
      <p className="foundit-admin-contact-note">Phone numbers are not exposed here. Consent timestamps show when the two participants agreed to exchange contact details with each other.</p>
    </div>
  );
}

function ReviewRows({ reviews }) {
  if (!reviews?.length) return <small>No reviews submitted yet.</small>;
  return reviews.map((review) => (
    <article className="foundit-admin-review-row" key={review.reviewId || `${review.createdAt}-${review.reviewerName}`}>
      <strong><Star size={14} /> {review.rating}/5 · {review.reviewerName || 'FoundIt member'} → {review.revieweeName || 'FoundIt member'}</strong>
      <small>{review.reviewerEmail || 'No reviewer email'} · {dateLabel(review.createdAt)}</small>
      <p>{review.reviewText || 'Rating submitted without written comments.'}</p>
    </article>
  ));
}

function ClaimCard({ claim }) {
  return (
    <article className="foundit-admin-case">
      <div className="foundit-admin-case-head">
        <div>
          <h3>{claim.itemTitle || 'Untitled item'} · Ownership claim</h3>
          <div className="foundit-admin-case-sub">{claim.itemType || 'Item'} · {claim.itemLocation || 'Location not provided'} · Claim status: {claim.claimStatus || '—'}</div>
        </div>
        <span className="foundit-admin-count">Applied: {dateLabel(claim.appliedAt)}</span>
      </div>
      <div className="foundit-admin-case-grid">
        <PersonCard label="Finder / report owner" person={claim.finder} />
        <PersonCard label="Claimant / person applying" person={claim.claimant} />
      </div>
      <div className="foundit-admin-case-block">
        <h4>Ownership verification</h4>
        <div className="foundit-admin-timeline">
          <span>MCQ verification<b>{claim.verificationPassed ? 'Passed' : 'Not passed / not recorded'}</b></span>
          <span>Claimant decision<b>{claim.claimantDecision || '—'}</b></span>
          <DateValue label="Claimant decision date" value={claim.claimantDecidedAt} />
          <span>Finder manual-review reason<b>{claim.manualReason || 'None recorded'}</b></span>
        </div>
        {claim.attempts?.length ? (
          <div className="foundit-admin-case-block">
            <h4>MCQ attempt history</h4>
            <div className="foundit-admin-timeline">
              {claim.attempts.map((attempt) => (
                <span key={`${claim.claimId}-${attempt.attemptNumber}`}>
                  Attempt {attempt.attemptNumber}<b>{attempt.result} · {attempt.correctCount}/{attempt.totalQuestions} correct · {attempt.wrongCount} wrong</b>
                  <small>{dateLabel(attempt.createdAt)}</small>
                </span>
              ))}
            </div>
          </div>
        ) : <small>No attempt history recorded.</small>}
      </div>
      <HandoverBlock handover={claim.handover} leftLabel="Finder" rightLabel="Claimant" />
      <div className="foundit-admin-case-block"><h4>Verified reviews</h4><ReviewRows reviews={claim.reviews} /></div>
    </article>
  );
}

function LeadCard({ lead }) {
  return (
    <article className="foundit-admin-case">
      <div className="foundit-admin-case-head">
        <div>
          <h3>{lead.itemTitle || 'Lost item'} · Information lead</h3>
          <div className="foundit-admin-case-sub">Decision: {lead.decision || '—'} · Status: {lead.status || '—'} · Message content remains private</div>
        </div>
        <span className="foundit-admin-count">Sent: {dateLabel(lead.messageSentAt)}</span>
      </div>
      <div className="foundit-admin-case-grid">
        <PersonCard label="Lost-item owner" person={lead.owner} />
        <PersonCard label="Informant / person who sent information" person={lead.informant} />
      </div>
      <div className="foundit-admin-case-block">
        <h4>Information message</h4>
        <div className="foundit-admin-timeline">
          <span>Message received<b>{lead.messageSubmitted ? 'Yes' : 'No'}</b></span>
          <DateValue label="Received at" value={lead.messageSentAt} />
        </div>
        <p className="foundit-admin-contact-note">The message body is private communication between the two participants and is not shown in the admin panel.</p>
      </div>
      <HandoverBlock handover={lead.handover} leftLabel="Owner" rightLabel="Informant" />
      <div className="foundit-admin-case-block"><h4>Verified reviews</h4><ReviewRows reviews={lead.reviews} /></div>
    </article>
  );
}

function ReviewCard({ review }) {
  return (
    <article className="foundit-admin-case">
      <div className="foundit-admin-case-head">
        <div><h3>{review.itemTitle || 'FoundIt return'} · {review.kind || 'Review'}</h3><div className="foundit-admin-case-sub">{review.rating}/5 · {dateLabel(review.createdAt)}</div></div>
      </div>
      <div className="foundit-admin-case-grid">
        <PersonCard label="Reviewer" person={{ name: review.reviewerName, email: review.reviewerEmail }} />
        <PersonCard label="Reviewed person" person={{ name: review.revieweeName, email: review.revieweeEmail }} />
      </div>
      <div className="foundit-admin-case-block"><h4>Review text</h4><p>{review.reviewText || 'Rating submitted without written comments.'}</p></div>
    </article>
  );
}

export default function AdminPage() {
  const [access, setAccess] = useState(null);
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [management, setManagement] = useState({ platformAdmins: [], collegeAdmins: [], colleges: [] });
  const [activity, setActivity] = useState({ claims: [], leads: [], reviews: [] });
  const [activityTab, setActivityTab] = useState('claims');
  const [activitySearch, setActivitySearch] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [targetIdentifier, setTargetIdentifier] = useState('');
  const [targetRole, setTargetRole] = useState('platform_admin');
  const [targetCollege, setTargetCollege] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadAdminData() {
    setLoading(true);
    setError('');
    try {
      const adminAccess = await getFounditAdminAccess();
      setAccess(adminAccess);
      if (!adminAccess?.allowed) {
        setStats(null);
        setReports([]);
        setActivity({ claims: [], leads: [], reviews: [] });
        setManagement({ platformAdmins: [], collegeAdmins: [], colleges: [] });
        return;
      }

      const [dashboard, rows, history] = await Promise.all([
        getFounditAdminDashboard(),
        getFounditAdminReports(150),
        getFounditAdminActivity(500),
      ]);
      setStats(dashboard);
      setReports(Array.isArray(rows) ? rows : []);
      setActivity({
        claims: Array.isArray(history?.claims) ? history.claims : [],
        leads: Array.isArray(history?.leads) ? history.leads : [],
        reviews: Array.isArray(history?.reviews) ? history.reviews : [],
      });

      if (adminAccess.role === 'platform_admin') {
        const adminManagement = await getFounditAdminManagement();
        setManagement({
          platformAdmins: adminManagement?.platformAdmins || [],
          collegeAdmins: adminManagement?.collegeAdmins || [],
          colleges: adminManagement?.colleges || [],
          currentUserId: adminManagement?.currentUserId || '',
        });
        if (!targetCollege && adminManagement?.colleges?.length) {
          setTargetCollege(adminManagement.colleges[0].id);
        }
      } else {
        setManagement({ platformAdmins: [], collegeAdmins: [], colleges: [] });
      }
    } catch (loadError) {
      setError(loadError?.message || 'Could not load the admin panel.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAdminData(); }, []);

  const filteredReports = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reports.filter((report) => {
      const matchesVisibility = filter === 'all' || report.moderation_status === filter;
      const searchText = [report.title, report.description, report.category, report.location, report.owner_name, report.college_name].filter(Boolean).join(' ').toLowerCase();
      return matchesVisibility && (!term || searchText.includes(term));
    });
  }, [reports, search, filter]);

  const activityRows = activity[activityTab] || [];
  const filteredActivityRows = useMemo(() => {
    const term = activitySearch.trim().toLowerCase();
    return activityRows.filter((row) => {
      const people = [row.finder, row.claimant, row.owner, row.informant].filter(Boolean);
      const haystack = [row.itemTitle, row.claimStatus, row.decision, row.status, ...people.flatMap((p) => [p.name, p.email])].filter(Boolean).join(' ').toLowerCase();
      return !term || haystack.includes(term);
    });
  }, [activityRows, activitySearch]);

  async function changeVisibility(report, visible) {
    const reason = String(reasons[report.id] || '').trim();
    if (!visible && !reason) { setError('Enter a reason before hiding this report.'); return; }
    setBusyId(report.id); setError(''); setNotice('');
    try {
      await setFounditAdminItemVisibility(report.id, visible, reason);
      setReasons((current) => ({ ...current, [report.id]: '' }));
      setNotice(visible ? 'Report restored to the public feed.' : 'Report hidden from the public feed.');
      await loadAdminData();
    } catch (actionError) { setError(actionError?.message || 'Could not update this report.'); }
    finally { setBusyId(''); }
  }

  async function addAdministrator(event) {
    event.preventDefault();
    const identifier = targetIdentifier.trim();
    if (!identifier) { setError('Enter the account UID or email.'); return; }
    if (targetRole === 'college_admin' && !targetCollege) { setError('Create an active college first, then choose it here.'); return; }
    setAdminBusy(true); setError(''); setNotice('');
    try {
      const action = targetRole === 'platform_admin' ? 'add_platform_admin' : 'add_college_admin';
      await manageFounditAdmin(action, identifier, targetRole === 'college_admin' ? targetCollege : null);
      setTargetIdentifier('');
      setNotice(targetRole === 'platform_admin' ? 'Platform Admin added.' : 'College Admin added.');
      await loadAdminData();
    } catch (actionError) { setError(actionError?.message || 'Could not add this administrator.'); }
    finally { setAdminBusy(false); }
  }

  async function removeAdministrator(action, userId) {
    setAdminBusy(true); setError(''); setNotice('');
    try {
      await manageFounditAdmin(action, userId, null);
      setNotice(action === 'remove_platform_admin' ? 'Platform Admin removed.' : 'College Admin removed.');
      await loadAdminData();
    } catch (actionError) { setError(actionError?.message || 'Could not remove this administrator.'); }
    finally { setAdminBusy(false); }
  }

  return (
    <main className="page-container foundit-admin-page">
      <div className="foundit-admin-heading">
        <div>
          <p className="eyebrow">FOUNDIT ADMINISTRATION</p>
          <h1>FoundIt <em>control room.</em></h1>
          <p>Review reports, claims, returns, and verified community reviews.</p>
        </div>
        <button className="button button-outline" type="button" onClick={loadAdminData} disabled={loading || adminBusy || Boolean(busyId)}><RefreshCw size={16} /> Refresh</button>
      </div>

      {loading ? (
        <div className="loading-state"><span className="spinner" />Loading admin access…</div>
      ) : !access?.allowed ? (
        <section className="foundit-admin-denied"><ShieldCheck size={30} /><h2>Admin access required</h2><p>This account is not assigned as a FoundIt Platform Admin or College Admin.</p></section>
      ) : (
        <>
          <div className="foundit-admin-scope"><span><Building2 size={17} /></span><div><strong>{stats?.collegeName || access.collegeName || 'Assigned college'}</strong><small>{access.role === 'platform_admin' ? 'Platform administrator · all colleges' : 'College administrator · assigned campus only'}</small></div></div>
          {error && <p className="foundit-admin-message is-error">{error}</p>}
          {notice && <p className="foundit-admin-message is-success"><CheckCircle2 size={16} />{notice}</p>}

          {access.role === 'platform_admin' && (
            <section className="foundit-admin-management">
              <div className="foundit-admin-list-heading"><div><p className="eyebrow">PLATFORM OWNER TOOLS</p><h2>Manage administrators</h2></div><span className="foundit-admin-count">Platform Admin only</span></div>
              <p className="foundit-admin-management-note">Add a user by Supabase UID or account email. The person must already have a FoundIt account.</p>
              <form className="foundit-admin-add-form" onSubmit={addAdministrator}>
                <label><span>Account email or Supabase UID</span><input value={targetIdentifier} onChange={(event) => setTargetIdentifier(event.target.value)} placeholder="Paste UID or enter account email" autoComplete="off" required /></label>
                <label><span>Admin role</span><select value={targetRole} onChange={(event) => setTargetRole(event.target.value)}><option value="platform_admin">Platform Admin</option><option value="college_admin">College Admin</option></select></label>
                {targetRole === 'college_admin' && <label><span>College</span><select value={targetCollege} onChange={(event) => setTargetCollege(event.target.value)} required><option value="">Choose a college</option>{management.colleges.map((college) => <option key={college.id} value={college.id}>{college.name}</option>)}</select></label>}
                <button className="button button-primary" type="submit" disabled={adminBusy || !targetIdentifier.trim() || (targetRole === 'college_admin' && !management.colleges.length)}><UserPlus size={16} /> {adminBusy ? 'Saving…' : 'Add admin'}</button>
              </form>
              {targetRole === 'college_admin' && management.colleges.length === 0 && <p className="foundit-admin-management-note">No active colleges found. Create your college in Supabase first.</p>}
              <div className="foundit-admin-managed-groups">
                <section><h3><ShieldCheck size={17} /> Platform Admins ({management.platformAdmins.length})</h3>{management.platformAdmins.length ? management.platformAdmins.map((admin) => <article className="foundit-admin-managed-user" key={admin.userId}><div><strong>{admin.email || 'No email on account'}</strong><small>UID: {admin.userId}</small></div><button className="button button-outline" type="button" disabled={adminBusy || admin.userId === management.currentUserId || management.platformAdmins.length <= 1} onClick={() => removeAdministrator('remove_platform_admin', admin.userId)}><Trash2 size={15} /> Remove</button></article>) : <p className="foundit-admin-empty-small">No Platform Admins listed.</p>}</section>
                <section><h3><Users size={17} /> College Admins ({management.collegeAdmins.length})</h3>{management.collegeAdmins.length ? management.collegeAdmins.map((admin) => <article className="foundit-admin-managed-user" key={admin.userId}><div><strong>{admin.email || 'No email on account'}</strong><small>{admin.collegeName} · UID: {admin.userId}</small></div><button className="button button-outline" type="button" disabled={adminBusy} onClick={() => removeAdministrator('remove_college_admin', admin.userId)}><Trash2 size={15} /> Remove</button></article>) : <p className="foundit-admin-empty-small">No College Admins added yet.</p>}</section>
              </div>
            </section>
          )}

          <section className="foundit-admin-stats-grid" aria-label="FoundIt statistics">
            <StatCard icon={<Users size={19} />} label="Campus members" value={stats?.totalMembers} />
            <StatCard icon={<FileText size={19} />} label="Total reports" value={stats?.totalReports} />
            <StatCard icon={<Eye size={19} />} label="Lost reports" value={stats?.lostReports} />
            <StatCard icon={<ShieldCheck size={19} />} label="Found reports" value={stats?.foundReports} />
            <StatCard icon={<EyeOff size={19} />} label="Hidden reports" value={stats?.hiddenReports} />
            <StatCard icon={<CheckCircle2 size={19} />} label="Returned items" value={stats?.returnedItems} />
            <StatCard icon={<Clock3 size={19} />} label="Claims" value={activity.claims.length} />
            <StatCard icon={<Star size={19} />} label="Reviews" value={activity.reviews.length} />
            {access.role === 'platform_admin' && <StatCard icon={<Building2 size={19} />} label="Active colleges" value={stats?.totalColleges} />}
          </section>

          <section className="foundit-admin-activity">
            <div className="foundit-admin-list-heading"><div><p className="eyebrow">FULL CASE HISTORY</p><h2>Claims, contacts & returns</h2></div><span className="foundit-admin-activity-count">Latest up to 500 records per section</span></div>
            <div className="foundit-admin-activity-tabs" role="tablist" aria-label="Activity type">
              <button type="button" role="tab" aria-selected={activityTab === 'claims'} className={activityTab === 'claims' ? 'active' : ''} onClick={() => setActivityTab('claims')}>Claims ({activity.claims.length})</button>
              <button type="button" role="tab" aria-selected={activityTab === 'leads'} className={activityTab === 'leads' ? 'active' : ''} onClick={() => setActivityTab('leads')}>Lost-item leads ({activity.leads.length})</button>
              <button type="button" role="tab" aria-selected={activityTab === 'reviews'} className={activityTab === 'reviews' ? 'active' : ''} onClick={() => setActivityTab('reviews')}>Reviews ({activity.reviews.length})</button>
            </div>
            <label className="foundit-admin-search"><Search size={16} /><input value={activitySearch} onChange={(event) => setActivitySearch(event.target.value)} placeholder="Search item, claimant, finder or email" /></label>
            {filteredActivityRows.length === 0 ? <div className="foundit-admin-empty">No activity found in this section.</div> : (
              <div className="foundit-admin-case-list">
                {activityTab === 'claims' && filteredActivityRows.map((claim) => <ClaimCard key={claim.claimId} claim={claim} />)}
                {activityTab === 'leads' && filteredActivityRows.map((lead) => <LeadCard key={lead.leadId} lead={lead} />)}
                {activityTab === 'reviews' && filteredActivityRows.map((review) => <ReviewCard key={review.reviewId} review={review} />)}
              </div>
            )}
            <p className="foundit-admin-privacy"><ShieldCheck size={16} /> Emails and workflow history are shown to authorised admins. Full phone numbers, private MCQ answers, private ownership clues and private lead-message bodies stay hidden.</p>
          </section>

          <section className="foundit-admin-reports-section">
            <div className="foundit-admin-list-heading"><div><p className="eyebrow">COMMUNITY BOARD</p><h2>Report moderation</h2></div><span className="foundit-admin-count">{filteredReports.length} shown</span></div>
            <div className="foundit-admin-toolbar"><label className="foundit-admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, student or location" /></label><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter report visibility"><option value="all">All reports</option><option value="visible">Visible</option><option value="hidden">Hidden</option></select></div>
            {filteredReports.length === 0 ? <div className="foundit-admin-empty">No reports match this filter.</div> : (
              <div className="foundit-admin-report-list">
                {filteredReports.map((report) => {
                  const hidden = report.moderation_status === 'hidden';
                  const busy = busyId === report.id;
                  return <article className="foundit-admin-report" key={report.id}><div className="foundit-admin-report-main"><div className="foundit-admin-report-title-row"><h3>{report.title || 'Untitled report'}</h3><span className={`foundit-admin-status ${hidden ? 'is-hidden' : 'is-visible'}`}>{hidden ? 'Hidden' : 'Visible'}</span></div><p>{report.description || 'No public description.'}</p><div className="foundit-admin-report-meta"><span>{report.item_type === 'found' ? 'Found item' : 'Lost item'}</span>{report.category && <span>{report.category}</span>}{report.location && <span>{report.location}</span>}<span>Posted by {report.owner_name || 'FoundIt member'}</span><span>{dateLabel(report.created_at)}</span>{access.role === 'platform_admin' && report.college_name && <span>{report.college_name}</span>}</div></div><div className="foundit-admin-report-actions">{!hidden && <input value={reasons[report.id] || ''} onChange={(event) => setReasons((current) => ({ ...current, [report.id]: event.target.value }))} placeholder="Reason to hide this report" aria-label={`Reason to hide ${report.title || 'report'}`} maxLength={500} />}{hidden ? <button className="button button-outline" type="button" disabled={busy} onClick={() => changeVisibility(report, true)}><Eye size={15} /> {busy ? 'Saving…' : 'Restore report'}</button> : <button className="button button-outline" type="button" disabled={busy || !String(reasons[report.id] || '').trim()} onClick={() => changeVisibility(report, false)}><EyeOff size={15} /> {busy ? 'Saving…' : 'Hide report'}</button>}</div></article>;
                })}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
