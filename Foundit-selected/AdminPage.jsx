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
  Users,
} from 'lucide-react';
import {
  getFounditAdminAccess,
  getFounditAdminDashboard,
  getFounditAdminReports,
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

export default function AdminPage() {
  const [access, setAccess] = useState(null);
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadAdminData() {
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const adminAccess = await getFounditAdminAccess();
      setAccess(adminAccess);
      if (!adminAccess?.allowed) {
        setStats(null);
        setReports([]);
        return;
      }
      const [dashboard, rows] = await Promise.all([
        getFounditAdminDashboard(),
        getFounditAdminReports(150),
      ]);
      setStats(dashboard);
      setReports(Array.isArray(rows) ? rows : []);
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

  return (
    <main className="page-container foundit-admin-page">
      <div className="foundit-admin-heading">
        <div>
          <p className="eyebrow">FOUNDIT ADMINISTRATION</p>
          <h1>College <em>control room.</em></h1>
          <p>Review campus activity and keep the community board safe.</p>
        </div>
        <button className="button button-outline" type="button" onClick={loadAdminData} disabled={loading || Boolean(busyId)}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="loading-state"><span className="spinner" />Loading admin access…</div>
      ) : !access?.allowed ? (
        <section className="foundit-admin-denied">
          <ShieldCheck size={30} />
          <h2>Admin access required</h2>
          <p>This account is not assigned as a FoundIt platform admin or college admin. Ask the FoundIt platform owner to grant access.</p>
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
