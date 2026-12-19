import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserPlus,
  Users,
  Phone,
  Eye,
} from 'lucide-react';
import {
  getFounditAdminAccess,
  getFounditAdminDashboard,
  getFounditAdminManagement,
  manageFounditAdmin,
  getFounditAdminActivity,
  getFounditAdminCaseContacts,
} from './api.js';

const INITIAL_VISIBLE = 20;

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function personName(person) {
  return person?.name || person?.email || 'FoundIt member';
}

function StatCard({ icon, label, value }) {
  return (
    <article className="foundit-admin-stat">
      <span className="foundit-admin-stat-icon">{icon}</span>
      <div><strong>{Number(value || 0).toLocaleString()}</strong><small>{label}</small></div>
    </article>
  );
}

function InfoCell({ label, value }) {
  return <div className="foundit-admin-info-cell"><small>{label}</small><strong>{value || '—'}</strong></div>;
}

function PersonCard({ label, person, accent }) {
  return (
    <section className={`foundit-admin-person-card ${accent || ''}`}>
      <div className="foundit-admin-person-card-title">
        <span>{label}</span>
        <span className="foundit-admin-person-dot" />
      </div>
      <strong className="foundit-admin-person-name">{personName(person)}</strong>
      <a className="foundit-admin-email" href={person?.email ? `mailto:${person.email}` : undefined}>
        {person?.email || 'No account email'}
      </a>
      <small className="foundit-admin-phone-status">
        Phone on profile: {person?.phoneOnFile ? 'Available' : 'Not added'}
        {' · '}
        Sharing: {person?.phoneSharingEnabled ? 'Enabled' : 'Off'}
      </small>
    </section>
  );
}

function TimelineGrid({ entries }) {
  return (
    <div className="foundit-admin-timeline-grid">
      {entries.map((entry) => (
        <div className="foundit-admin-timeline-cell" key={entry.label}>
          <small>{entry.label}</small>
          <strong>{entry.value || '—'}</strong>
          {entry.date && <span>{formatDate(entry.date)}</span>}
        </div>
      ))}
    </div>
  );
}

function ContactDisclosure({ caseType, caseId, role, value, busy, onReveal }) {
  if (role !== 'platform_admin') {
    return (
      <div className="foundit-admin-contact-panel is-restricted">
        <div><Phone size={17} /><strong>Contact details protected</strong></div>
        <p>Only the Platform Admin can request a contact reveal. Case consent timestamps remain visible to authorised admins.</p>
      </div>
    );
  }

  return (
    <div className="foundit-admin-contact-panel">
      <div className="foundit-admin-contact-panel-head">
        <div><Phone size={17} /><strong>Participant contact details</strong></div>
        {!value && (
          <button type="button" className="foundit-admin-small-action" disabled={busy} onClick={() => onReveal(caseType, caseId)}>
            <Eye size={14} /> {busy ? 'Checking…' : 'View contacts'}
          </button>
        )}
      </div>
      {!value ? (
        <p>Numbers are protected until both participants have consented to this case's contact exchange and both profile sharing settings are enabled. Successful reveals are logged.</p>
      ) : value.available ? (
        <div className="foundit-admin-phone-grid">
          <div><small>{value.firstPersonLabel || 'First participant'}</small><a href={`tel:${value.firstPersonPhone}`}>{value.firstPersonPhone}</a></div>
          <div><small>{value.secondPersonLabel || 'Second participant'}</small><a href={`tel:${value.secondPersonPhone}`}>{value.secondPersonPhone}</a></div>
          <p className="foundit-admin-contact-audit"><CheckCircle2 size={14} /> Both participants consented. This access was recorded.</p>
        </div>
      ) : (
        <div className="foundit-admin-contact-unavailable">
          <p>{value.message || 'Phone contacts are not available for this case.'}</p>
          <button type="button" className="foundit-admin-small-action" disabled={busy} onClick={() => onReveal(caseType, caseId)}>
            <RefreshCw size={14} /> Check again
          </button>
        </div>
      )}
    </div>
  );
}

function ReviewRows({ reviews }) {
  if (!reviews?.length) return <div className="foundit-admin-no-data">No verified reviews submitted yet.</div>;
  return (
    <div className="foundit-admin-review-list">
      {reviews.map((review) => (
        <article className="foundit-admin-review-row" key={review.reviewId || `${review.createdAt}-${review.reviewerName}`}>
          <div className="foundit-admin-review-top">
            <strong><Star size={14} /> {review.rating}/5</strong>
            <time>{formatDate(review.createdAt)}</time>
          </div>
          <div className="foundit-admin-review-parties">
            {review.reviewerName || 'FoundIt member'} <span>reviewed</span> {review.revieweeName || 'FoundIt member'}
          </div>
          <p>{review.reviewText || 'Rating submitted without written comments.'}</p>
        </article>
      ))}
    </div>
  );
}

function ClaimCard({ claim, role, contact, contactBusy, onReveal }) {
  const finder = personName(claim.finder);
  const claimant = personName(claim.claimant);
  const handover = claim.handover || {};
  const attempts = claim.attempts || [];
  const isComplete = handover.status === 'completed' || claim.itemStatus === 'returned';

  return (
    <details className="foundit-admin-case">
      <summary className="foundit-admin-case-summary">
        <div className="foundit-admin-case-summary-main">
          <span className={`foundit-admin-case-type ${isComplete ? 'is-complete' : ''}`}>{isComplete ? 'Returned' : (claim.claimStatus || 'Claim')}</span>
          <h3>{claim.itemTitle || 'Untitled item'}</h3>
          <p>{finder} <span>· finder</span> <b>→</b> {claimant} <span>· claimant</span></p>
        </div>
        <div className="foundit-admin-case-summary-meta">
          <small>Applied</small><strong>{formatDate(claim.appliedAt)}</strong>
          <ChevronDown size={18} />
        </div>
      </summary>
      <div className="foundit-admin-case-content">
        <div className="foundit-admin-section-label">PEOPLE INVOLVED</div>
        <div className="foundit-admin-person-grid">
          <PersonCard label="Finder / report owner" person={claim.finder} accent="is-finder" />
          <PersonCard label="Claimant / applicant" person={claim.claimant} accent="is-claimant" />
        </div>

        <ContactDisclosure
          caseType="claim"
          caseId={claim.claimId}
          role={role}
          value={contact}
          busy={contactBusy}
          onReveal={onReveal}
        />

        <section className="foundit-admin-detail-section">
          <h4><ShieldCheck size={16} /> Ownership verification</h4>
          <TimelineGrid entries={[
            { label: 'Claim submitted', date: claim.appliedAt },
            { label: 'Claim status', value: claim.claimStatus },
            { label: 'MCQ verification', value: claim.verificationPassed ? 'Passed' : 'Not passed / not recorded' },
            { label: 'Claimant decision', value: claim.claimantDecision },
            { label: 'Decision date', date: claim.claimantDecidedAt },
            { label: 'Manual review note', value: claim.manualReason || 'None recorded' },
          ]} />
        </section>

        <section className="foundit-admin-detail-section">
          <h4><Clock3 size={16} /> MCQ attempt history <span className="foundit-admin-section-count">{attempts.length} attempts</span></h4>
          {attempts.length ? (
            <div className="foundit-admin-attempt-list">
              {attempts.map((attempt) => (
                <div className="foundit-admin-attempt" key={`${claim.claimId}-${attempt.attemptNumber}`}>
                  <strong>Attempt {attempt.attemptNumber}</strong>
                  <span className={`foundit-admin-result ${String(attempt.result).toLowerCase() === 'passed' ? 'is-pass' : 'is-fail'}`}>{attempt.result}</span>
                  <span>{attempt.correctCount}/{attempt.totalQuestions} correct</span>
                  <span>{attempt.wrongCount} wrong</span>
                  <time>{formatDate(attempt.createdAt)}</time>
                </div>
              ))}
            </div>
          ) : <div className="foundit-admin-no-data">No attempt history recorded.</div>}
        </section>

        <section className="foundit-admin-detail-section">
          <h4><Users size={16} /> Handover & contact timeline</h4>
          {claim.handover ? (
            <TimelineGrid entries={[
              { label: 'Handover status', value: handover.status },
              { label: 'Handover created', date: handover.createdAt },
              { label: 'Finder contact consent', date: handover.finderContactConsentedAt },
              { label: 'Claimant contact consent', date: handover.claimantContactConsentedAt },
              { label: 'Both consented', value: handover.bothContactConsented ? 'Yes' : 'No' },
              { label: 'Contact exchange notified', date: handover.contactExchangeNotifiedAt },
              { label: 'Finder progress', value: handover.finderProgress },
              { label: 'Finder progress updated', date: handover.finderProgressUpdatedAt },
              { label: 'Claimant progress', value: handover.claimantProgress },
              { label: 'Claimant progress updated', date: handover.claimantProgressUpdatedAt },
              { label: 'Finder confirmed return', date: handover.finderConfirmedAt },
              { label: 'Claimant confirmed return', date: handover.claimantConfirmedAt },
              { label: 'Completed', date: handover.completedAt },
            ]} />
          ) : <div className="foundit-admin-no-data">No handover has been created for this claim.</div>}
        </section>

        <section className="foundit-admin-detail-section">
          <h4><Star size={16} /> Verified reviews</h4>
          <ReviewRows reviews={claim.reviews} />
        </section>
      </div>
    </details>
  );
}

function LeadCard({ lead, role, contact, contactBusy, onReveal }) {
  const owner = personName(lead.owner);
  const informant = personName(lead.informant);
  const handover = lead.handover || {};
  const complete = handover.status === 'completed' || lead.status === 'completed';

  return (
    <details className="foundit-admin-case">
      <summary className="foundit-admin-case-summary">
        <div className="foundit-admin-case-summary-main">
          <span className={`foundit-admin-case-type ${complete ? 'is-complete' : ''}`}>{lead.decision || 'Awaiting owner'}</span>
          <h3>{lead.itemTitle || 'Lost item'} · Information lead</h3>
          <p>{owner} <span>· owner</span> <b>→</b> {informant} <span>· informant</span></p>
        </div>
        <div className="foundit-admin-case-summary-meta">
          <small>Message sent</small><strong>{formatDate(lead.messageSentAt)}</strong>
          <ChevronDown size={18} />
        </div>
      </summary>
      <div className="foundit-admin-case-content">
        <div className="foundit-admin-section-label">PEOPLE INVOLVED</div>
        <div className="foundit-admin-person-grid">
          <PersonCard label="Lost-item owner" person={lead.owner} accent="is-finder" />
          <PersonCard label="Informant / sender" person={lead.informant} accent="is-claimant" />
        </div>

        <ContactDisclosure
          caseType="lead"
          caseId={lead.leadId}
          role={role}
          value={contact}
          busy={contactBusy}
          onReveal={onReveal}
        />

        <section className="foundit-admin-detail-section">
          <h4><FileText size={16} /> Information lead details</h4>
          <TimelineGrid entries={[
            { label: 'Message sent', date: lead.messageSentAt },
            { label: 'Owner decision', value: lead.decision },
            { label: 'Connection status', value: lead.status },
            { label: 'Item location', value: lead.itemLocation },
          ]} />
          <p className="foundit-admin-privacy-note">The private message body is not included in administrator records.</p>
        </section>

        <section className="foundit-admin-detail-section">
          <h4><Users size={16} /> Handover & contact timeline</h4>
          {lead.handover ? (
            <TimelineGrid entries={[
              { label: 'Handover status', value: handover.status },
              { label: 'Handover created', date: handover.createdAt },
              { label: 'Owner contact consent', date: handover.ownerContactConsentedAt },
              { label: 'Informant contact consent', date: handover.informantContactConsentedAt },
              { label: 'Both consented', value: handover.bothContactConsented ? 'Yes' : 'No' },
              { label: 'Contact exchange notified', date: handover.contactExchangeNotifiedAt },
              { label: 'Owner progress', value: handover.ownerProgress },
              { label: 'Owner progress updated', date: handover.ownerProgressUpdatedAt },
              { label: 'Informant progress', value: handover.informantProgress },
              { label: 'Informant progress updated', date: handover.informantProgressUpdatedAt },
              { label: 'Owner confirmed return', date: handover.ownerConfirmedAt },
              { label: 'Informant confirmed return', date: handover.informantConfirmedAt },
              { label: 'Completed', date: handover.completedAt },
            ]} />
          ) : <div className="foundit-admin-no-data">No handover has been created for this lead.</div>}
        </section>

        <section className="foundit-admin-detail-section">
          <h4><Star size={16} /> Verified reviews</h4>
          <ReviewRows reviews={lead.reviews} />
        </section>
      </div>
    </details>
  );
}

function ReviewCard({ review }) {
  return (
    <article className="foundit-admin-review-card">
      <div className="foundit-admin-review-card-head">
        <div><span className="foundit-admin-case-type is-complete">{review.kind || 'Verified review'}</span><h3>{review.itemTitle || 'FoundIt return'}</h3></div>
        <strong className="foundit-admin-rating"><Star size={15} /> {review.rating}/5</strong>
      </div>
      <div className="foundit-admin-person-grid">
        <PersonCard label="Reviewer" person={{ name: review.reviewerName, email: review.reviewerEmail }} />
        <PersonCard label="Reviewed person" person={{ name: review.revieweeName, email: review.revieweeEmail }} />
      </div>
      <div className="foundit-admin-review-body">
        <p>{review.reviewText || 'Rating submitted without written comments.'}</p>
        <time>{formatDate(review.createdAt)}</time>
      </div>
    </article>
  );
}

export default function AdminPage() {
  const [access, setAccess] = useState(null);
  const [stats, setStats] = useState(null);
  const [management, setManagement] = useState({ platformAdmins: [], collegeAdmins: [], colleges: [] });
  const [activity, setActivity] = useState({ claims: [], leads: [], reviews: [] });
  const [activityTab, setActivityTab] = useState('claims');
  const [activitySearch, setActivitySearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [contacts, setContacts] = useState({});
  const [contactBusy, setContactBusy] = useState('');
  const [loading, setLoading] = useState(true);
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
        setActivity({ claims: [], leads: [], reviews: [] });
        setManagement({ platformAdmins: [], collegeAdmins: [], colleges: [] });
        return;
      }

      const [dashboard, history] = await Promise.all([
        getFounditAdminDashboard(),
        getFounditAdminActivity(500),
      ]);
      setStats(dashboard);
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
        setTargetCollege((current) => current || adminManagement?.colleges?.[0]?.id || '');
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

  const activityRows = activity[activityTab] || [];
  const filteredActivityRows = useMemo(() => {
    const term = activitySearch.trim().toLowerCase();
    return activityRows.filter((row) => {
      const people = [row.finder, row.claimant, row.owner, row.informant].filter(Boolean);
      const haystack = [
        row.itemTitle, row.itemLocation, row.claimStatus, row.decision, row.status,
        ...people.flatMap((person) => [person.name, person.email]),
      ].filter(Boolean).join(' ').toLowerCase();
      return !term || haystack.includes(term);
    });
  }, [activityRows, activitySearch]);

  const visibleRows = filteredActivityRows.slice(0, visibleCount);

  function changeActivityTab(tab) {
    setActivityTab(tab);
    setVisibleCount(INITIAL_VISIBLE);
  }

  async function revealContacts(caseType, caseId) {
    const key = `${caseType}:${caseId}`;
    setContactBusy(key);
    setError('');
    try {
      const result = await getFounditAdminCaseContacts(caseType, caseId);
      setContacts((current) => ({ ...current, [`${caseType}:${caseId}`]: result }));
    } catch (contactError) {
      setError(contactError?.message || 'Could not load participant contacts.');
    } finally {
      setContactBusy('');
    }
  }

  async function addAdministrator(event) {
    event.preventDefault();
    const identifier = targetIdentifier.trim();
    if (!identifier) { setError('Enter the account UID or email.'); return; }
    if (targetRole === 'college_admin' && !targetCollege) { setError('Create an active college first, then choose it here.'); return; }

    setAdminBusy(true);
    setError('');
    setNotice('');
    try {
      const action = targetRole === 'platform_admin' ? 'add_platform_admin' : 'add_college_admin';
      await manageFounditAdmin(action, identifier, targetRole === 'college_admin' ? targetCollege : null);
      setTargetIdentifier('');
      setNotice(targetRole === 'platform_admin' ? 'Platform Admin added.' : 'College Admin added.');
      await loadAdminData();
    } catch (actionError) {
      setError(actionError?.message || 'Could not add this administrator.');
    } finally {
      setAdminBusy(false);
    }
  }

  async function removeAdministrator(action, userId) {
    setAdminBusy(true);
    setError('');
    setNotice('');
    try {
      await manageFounditAdmin(action, userId, null);
      setNotice(action === 'remove_platform_admin' ? 'Platform Admin removed.' : 'College Admin removed.');
      await loadAdminData();
    } catch (actionError) {
      setError(actionError?.message || 'Could not remove this administrator.');
    } finally {
      setAdminBusy(false);
    }
  }

  return (
    <main className="page-container foundit-admin-page foundit-admin-detail-page">
      <div className="foundit-admin-heading">
        <div>
          <p className="eyebrow">FOUNDIT ADMINISTRATION</p>
          <h1>FoundIt <em>control room.</em></h1>
          <p>Manage administrators and review verified claim, handover and feedback history.</p>
        </div>
        <button className="button button-outline" type="button" onClick={loadAdminData} disabled={loading || adminBusy || Boolean(contactBusy)}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="loading-state"><span className="spinner" />Loading admin access…</div>
      ) : !access?.allowed ? (
        <section className="foundit-admin-denied">
          <ShieldCheck size={30} /><h2>Admin access required</h2>
          <p>This account is not assigned as a FoundIt Platform Admin or College Admin.</p>
        </section>
      ) : (
        <>
          <div className="foundit-admin-scope">
            <span><Building2 size={17} /></span>
            <div><strong>{stats?.collegeName || access.collegeName || 'Assigned college'}</strong>
              <small>{access.role === 'platform_admin' ? 'Platform administrator · all colleges' : 'College administrator · assigned campus only'}</small>
            </div>
          </div>

          {error && <p className="foundit-admin-message is-error">{error}</p>}
          {notice && <p className="foundit-admin-message is-success"><CheckCircle2 size={16} />{notice}</p>}

          {access.role === 'platform_admin' && (
            <section className="foundit-admin-management">
              <div className="foundit-admin-list-heading">
                <div><p className="eyebrow">PLATFORM OWNER TOOLS</p><h2>Manage administrators</h2></div>
                <span className="foundit-admin-count">Platform Admin only</span>
              </div>
              <p className="foundit-admin-management-note">Add a user by Supabase UID or account email. The user must already have a FoundIt account.</p>
              <form className="foundit-admin-add-form" onSubmit={addAdministrator}>
                <label><span>Account email or Supabase UID</span>
                  <input value={targetIdentifier} onChange={(event) => setTargetIdentifier(event.target.value)} placeholder="Paste UID or enter account email" autoComplete="off" required />
                </label>
                <label><span>Admin role</span>
                  <select value={targetRole} onChange={(event) => setTargetRole(event.target.value)}>
                    <option value="platform_admin">Platform Admin</option>
                    <option value="college_admin">College Admin</option>
                  </select>
                </label>
                {targetRole === 'college_admin' && (
                  <label><span>College</span>
                    <select value={targetCollege} onChange={(event) => setTargetCollege(event.target.value)} required>
                      <option value="">Choose a college</option>
                      {management.colleges.map((college) => <option key={college.id} value={college.id}>{college.name}</option>)}
                    </select>
                  </label>
                )}
                <button className="button button-primary" type="submit" disabled={adminBusy || !targetIdentifier.trim() || (targetRole === 'college_admin' && !management.colleges.length)}>
                  <UserPlus size={16} /> {adminBusy ? 'Saving…' : 'Add admin'}
                </button>
              </form>
              {targetRole === 'college_admin' && management.colleges.length === 0 && (
                <p className="foundit-admin-management-note">No active colleges found. Create a college first, then return here.</p>
              )}
              <div className="foundit-admin-managed-groups">
                <section>
                  <h3><ShieldCheck size={17} /> Platform Admins ({management.platformAdmins.length})</h3>
                  {management.platformAdmins.length ? management.platformAdmins.map((admin) => (
                    <article className="foundit-admin-managed-user" key={admin.userId}>
                      <div><strong>{admin.email || 'No email on account'}</strong><small>UID: {admin.userId}</small></div>
                      <button className="button button-outline" type="button" disabled={adminBusy || admin.userId === management.currentUserId || management.platformAdmins.length <= 1} onClick={() => removeAdministrator('remove_platform_admin', admin.userId)}>
                        <Trash2 size={15} /> Remove
                      </button>
                    </article>
                  )) : <p className="foundit-admin-empty-small">No Platform Admins listed.</p>}
                </section>
                <section>
                  <h3><Users size={17} /> College Admins ({management.collegeAdmins.length})</h3>
                  {management.collegeAdmins.length ? management.collegeAdmins.map((admin) => (
                    <article className="foundit-admin-managed-user" key={admin.userId}>
                      <div><strong>{admin.email || 'No email on account'}</strong><small>{admin.collegeName} · UID: {admin.userId}</small></div>
                      <button className="button button-outline" type="button" disabled={adminBusy} onClick={() => removeAdministrator('remove_college_admin', admin.userId)}>
                        <Trash2 size={15} /> Remove
                      </button>
                    </article>
                  )) : <p className="foundit-admin-empty-small">No College Admins added yet.</p>}
                </section>
              </div>
            </section>
          )}

          <section className="foundit-admin-stats-grid" aria-label="FoundIt activity summary">
            <StatCard icon={<Users size={19} />} label="Campus members" value={stats?.totalMembers} />
            <StatCard icon={<Clock3 size={19} />} label="Ownership claims" value={activity.claims.length} />
            <StatCard icon={<FileText size={19} />} label="Lost-item leads" value={activity.leads.length} />
            <StatCard icon={<Star size={19} />} label="Verified reviews" value={activity.reviews.length} />
            <StatCard icon={<CheckCircle2 size={19} />} label="Returned items" value={stats?.returnedItems} />
            {access.role === 'platform_admin' && <StatCard icon={<Building2 size={19} />} label="Active colleges" value={stats?.totalColleges} />}
          </section>

          <section className="foundit-admin-activity">
            <div className="foundit-admin-activity-heading">
              <div><p className="eyebrow">CASE MANAGEMENT</p><h2>Claims, contacts & returns</h2>
                <p>Open a case to see participants, dates, verification, handover and reviews.</p>
              </div>
              <span className="foundit-admin-activity-count">Newest first · {activityRows.length} records</span>
            </div>

            <div className="foundit-admin-activity-tabs" role="tablist" aria-label="Activity type">
              <button type="button" role="tab" aria-selected={activityTab === 'claims'} className={activityTab === 'claims' ? 'active' : ''} onClick={() => changeActivityTab('claims')}>Ownership claims <b>{activity.claims.length}</b></button>
              <button type="button" role="tab" aria-selected={activityTab === 'leads'} className={activityTab === 'leads' ? 'active' : ''} onClick={() => changeActivityTab('leads')}>Lost-item leads <b>{activity.leads.length}</b></button>
              <button type="button" role="tab" aria-selected={activityTab === 'reviews'} className={activityTab === 'reviews' ? 'active' : ''} onClick={() => changeActivityTab('reviews')}>Reviews <b>{activity.reviews.length}</b></button>
            </div>

            <label className="foundit-admin-search"><Search size={16} />
              <input value={activitySearch} onChange={(event) => { setActivitySearch(event.target.value); setVisibleCount(INITIAL_VISIBLE); }} placeholder="Search item, claimant, finder or email" />
            </label>

            {filteredActivityRows.length === 0 ? (
              <div className="foundit-admin-empty"><Search size={22} /><strong>No matching records</strong><span>Try another name, item title or email.</span></div>
            ) : (
              <>
                <div className="foundit-admin-case-list">
                  {visibleRows.map((row) => {
                    if (activityTab === 'claims') {
                      return <ClaimCard key={row.claimId} claim={row} role={access.role} contact={contacts[`claim:${row.claimId}`]} contactBusy={contactBusy === `claim:${row.claimId}`} onReveal={revealContacts} />;
                    }
                    if (activityTab === 'leads') {
                      return <LeadCard key={row.leadId} lead={row} role={access.role} contact={contacts[`lead:${row.leadId}`]} contactBusy={contactBusy === `lead:${row.leadId}`} onReveal={revealContacts} />;
                    }
                    return <ReviewCard key={row.reviewId} review={row} />;
                  })}
                </div>
                {filteredActivityRows.length > visibleRows.length && (
                  <button className="foundit-admin-load-more" type="button" onClick={() => setVisibleCount((count) => count + INITIAL_VISIBLE)}>
                    Load more records ({filteredActivityRows.length - visibleRows.length} remaining)
                  </button>
                )}
              </>
            )}
          </section>
          <p className="foundit-admin-privacy"><ShieldCheck size={16} /> The old community Report Moderation list has been removed from this screen. Existing reports and case history remain safely stored. Private MCQ answers, ownership clues and private message bodies stay hidden.</p>
        </>
      )}
    </main>
  );
}
