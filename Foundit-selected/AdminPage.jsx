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
} from 'lucide-react';
import {
  getFounditAdminAccess,
  getFounditAdminDashboard,
  getFounditAdminReports,
  getFounditAdminManagement,
  manageFounditAdmin,
  setFounditAdminItemVisibility,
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
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
}

function accountLabel(admin) {
  return admin.email || 'No email on account';
}

export default function AdminPage() {
  const [access, setAccess] = useState(null);
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [management, setManagement] = useState({ platformAdmins: [], collegeAdmins: [], colleges: [] });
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
        setManagement({ platformAdmins: [], collegeAdmins: [], colleges: [] });
        return;
      }

      const [dashboard, rows] = await Promise.all([
        getFounditAdminDashboard(),
        getFounditAdminReports(150),
      ]);
      setStats(dashboard);
      setReports(Array.isArray(rows) ? rows : []);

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
      const searchText = [
        report.title,
        report.description,
        report.category,
        report.location,
        report.owner_name,
        report.college_name,
      ].filter(Boolean).join(' ').toLowerCase();
      return matchesVisibility && (!term || searchText.includes(term));
    });
  }, [reports, search, filter]);

  async function changeVisibility(report, visible) {
    const reason = String(reasons[report.id] || '').trim();
    if (!visible && !reason) {
      setError('Enter a reason before hiding this report.');
      return;
    }
    setBusyId(report.id);
    setError('');
    setNotice('');
    try {
      await setFounditAdminItemVisibility(report.id, visible, reason);
      setReasons((current) => ({ ...current, [report.id]: '' }));
      setNotice(visible ? 'Report restored to the public feed.' : 'Report hidden from the public feed.');
      await loadAdminData();
    } catch (actionError) {
      setError(actionError?.message || 'Could not update this report.');
    } finally {
      setBusyId('');
    }
  }

  async function addAdministrator(event) {
    event.preventDefault();
    const identifier = targetIdentifier.trim();
    if (!identifier) {
      setError('Enter the account UID or email.');
      return;
    }
    if (targetRole === 'college_admin' && !targetCollege) {
      setError('Create an active college first, then choose it here.');
      return;
    }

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
    <main className="page-container foundit-admin-page">
      <div className="foundit-admin-heading">
        <div>
          <p className="eyebrow">FOUNDIT ADMINISTRATION</p>
          <h1>College <em>control room.</em></h1>
          <p>Review campus activity and keep the community board safe.</p>
        </div>
        <button className="button button-outline" type="button" onClick={loadAdminData} disabled={loading || adminBusy || Boolean(busyId)}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="loading-state"><span className="spinner" />Loading admin access…</div>
      ) : !access?.allowed ? (
        <section className="foundit-admin-denied">
          <ShieldCheck size={30} />
          <h2>Admin access required</h2>
          <p>This account is not assigned as a FoundIt Platform Admin or College Admin.</p>
        </section>
      ) : (
        <>
          <div className="foundit-admin-scope">
            <span><Building2 size={17} /></span>
            <div>
              <strong>{stats?.collegeName || access.collegeName || 'Assigned college'}</strong>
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
              <p className="foundit-admin-management-note">Add a user by Supabase UID or account email. The person must already have a FoundIt account. An email address is optional when you use their UID.</p>

              <form className="foundit-admin-add-form" onSubmit={addAdministrator}>
                <label>
                  <span>Account email or Supabase UID</span>
                  <input value={targetIdentifier} onChange={(event) => setTargetIdentifier(event.target.value)} placeholder="Paste UID or enter account email" autoComplete="off" required />
                </label>
                <label>
                  <span>Admin role</span>
                  <select value={targetRole} onChange={(event) => setTargetRole(event.target.value)}>
                    <option value="platform_admin">Platform Admin</option>
                    <option value="college_admin">College Admin</option>
                  </select>
                </label>
                {targetRole === 'college_admin' && (
                  <label>
                    <span>College</span>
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
                <p className="foundit-admin-management-note">No active colleges found. Create your college in Supabase first, then return here.</p>
              )}

              <div className="foundit-admin-managed-groups">
                <section>
                  <h3><ShieldCheck size={17} /> Platform Admins ({management.platformAdmins.length})</h3>
                  {management.platformAdmins.length ? management.platformAdmins.map((admin) => (
                    <article className="foundit-admin-managed-user" key={admin.userId}>
                      <div><strong>{accountLabel(admin)}</strong><small>UID: {admin.userId}</small></div>
                      <button className="button button-outline" type="button" disabled={adminBusy || admin.userId === management.currentUserId || management.platformAdmins.length <= 1} onClick={() => removeAdministrator('remove_platform_admin', admin.userId)} title={admin.userId === management.currentUserId ? 'You cannot remove your own Platform Admin access here.' : 'Remove Platform Admin'}>
                        <Trash2 size={15} /> Remove
                      </button>
                    </article>
                  )) : <p className="foundit-admin-empty-small">No Platform Admins listed.</p>}
                </section>

                <section>
                  <h3><Users size={17} /> College Admins ({management.collegeAdmins.length})</h3>
                  {management.collegeAdmins.length ? management.collegeAdmins.map((admin) => (
                    <article className="foundit-admin-managed-user" key={admin.userId}>
                      <div><strong>{accountLabel(admin)}</strong><small>{admin.collegeName} · UID: {admin.userId}</small></div>
                      <button className="button button-outline" type="button" disabled={adminBusy} onClick={() => removeAdministrator('remove_college_admin', admin.userId)}>
                        <Trash2 size={15} /> Remove
                      </button>
                    </article>
                  )) : <p className="foundit-admin-empty-small">No College Admins added yet.</p>}
                </section>
              </div>
            </section>
          )}

          <section className="foundit-admin-stats-grid" aria-label="College statistics">
            <StatCard icon={<Users size={19} />} label="Campus members" value={stats?.totalMembers} />
            <StatCard icon={<FileText size={19} />} label="Total reports" value={stats?.totalReports} />
            <StatCard icon={<Eye size={19} />} label="Lost reports" value={stats?.lostReports} />
            <StatCard icon={<ShieldCheck size={19} />} label="Found reports" value={stats?.foundReports} />
            <StatCard icon={<EyeOff size={19} />} label="Hidden reports" value={stats?.hiddenReports} />
            <StatCard icon={<CheckCircle2 size={19} />} label="Returned items" value={stats?.returnedItems} />
            {access.role === 'platform_admin' && <StatCard icon={<Building2 size={19} />} label="Active colleges" value={stats?.totalColleges} />}
          </section>

          <section className="foundit-admin-reports-section">
            <div className="foundit-admin-list-heading">
              <div><p className="eyebrow">CAMPUS COMMUNITY BOARD</p><h2>Report moderation</h2></div>
              <span className="foundit-admin-count">{filteredReports.length} shown</span>
            </div>
            <div className="foundit-admin-toolbar">
              <label className="foundit-admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, student or location" /></label>
              <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter report visibility">
                <option value="all">All reports</option>
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>

            {filteredReports.length === 0 ? (
              <div className="foundit-admin-empty">No reports match this filter.</div>
            ) : (
              <div className="foundit-admin-report-list">
                {filteredReports.map((report) => {
                  const hidden = report.moderation_status === 'hidden';
                  const busy = busyId === report.id;
                  return (
                    <article className="foundit-admin-report" key={report.id}>
                      <div className="foundit-admin-report-main">
                        <div className="foundit-admin-report-title-row">
                          <h3>{report.title || 'Untitled report'}</h3>
                          <span className={`foundit-admin-status ${hidden ? 'is-hidden' : 'is-visible'}`}>{hidden ? 'Hidden' : 'Visible'}</span>
                        </div>
                        <p>{report.description || 'No public description.'}</p>
                        <div className="foundit-admin-report-meta">
                          <span>{report.item_type === 'found' ? 'Found item' : 'Lost item'}</span>
                          {report.category && <span>{report.category}</span>}
                          {report.location && <span>{report.location}</span>}
                          <span>Posted by {report.owner_name || 'FoundIt member'}</span>
                          <span>{dateLabel(report.created_at)}</span>
                          {access.role === 'platform_admin' && report.college_name && <span>{report.college_name}</span>}
                        </div>
                      </div>
                      <div className="foundit-admin-report-actions">
                        {!hidden && (
                          <input
                            value={reasons[report.id] || ''}
                            onChange={(event) => setReasons((current) => ({ ...current, [report.id]: event.target.value }))}
                            placeholder="Reason to hide this report"
                            aria-label={`Reason to hide ${report.title || 'report'}`}
                            maxLength={500}
                          />
                        )}
                        {hidden ? (
                          <button className="button button-outline" type="button" disabled={busy} onClick={() => changeVisibility(report, true)}>
                            <Eye size={15} /> {busy ? 'Saving…' : 'Restore report'}
                          </button>
                        ) : (
                          <button className="button button-outline" type="button" disabled={busy || !String(reasons[report.id] || '').trim()} onClick={() => changeVisibility(report, false)}>
                            <EyeOff size={15} /> {busy ? 'Saving…' : 'Hide report'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
          <p className="foundit-admin-privacy"><ShieldCheck size={16} /> College admins cannot view phone numbers, private item clues, ownership answers or private messages from this panel.</p>
        </>
      )}
    </main>
  );
}
