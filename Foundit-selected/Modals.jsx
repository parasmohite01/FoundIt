import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, CircleAlert, CloudUpload, Eye, EyeOff,
  FileCheck2, HeartHandshake, Info, LockKeyhole, MapPin, ShieldCheck, Sparkles, X,
} from 'lucide-react';
import {
  getClaimsForReport,
  getLeadsForReport,
  requestManualReview,
  reviewClaim as reviewClaimAction,
  startClaim,
  submitClaimAnswers,
} from './api.js';

const demoMode = false;

function ModalShell({ children, onClose, wide = false }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-panel ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close dialog"><X size={19} /></button>
        {children}
      </section>
    </div>
  );
}

export function AuthModal({ onClose, onSubmit, onDemo }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit({ email, password, name, createAccount: mode === 'signup' });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.');
    } finally { setBusy(false); }
  }

  return (
    <ModalShell onClose={onClose}>
      <div className="modal-brand-mark"><ShieldCheck size={20} /></div>
      <p className="eyebrow">WELCOME TO FOUNDIT</p>
      <h2>{mode === 'signin' ? 'Good to see you again.' : 'Create your FoundIt account.'}</h2>
      <p className="modal-intro">A little information helps us keep every handover safe and accountable.</p>
      <div className="auth-switch">
        <button className={mode === 'signin' ? 'active' : ''} onClick={() => setMode('signin')}>Sign in</button>
        <button className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Create account</button>
      </div>
      <form className="form-stack" onSubmit={submit}>
        {mode === 'signup' && <label className="field-label">Your name<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Sharma" /></label>}
        <label className="field-label">Email address<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <label className="field-label">Password<input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" /></label>
        {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
        <button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in securely' : 'Create my account'} <ArrowRight size={17} /></button>
      </form>
      {demoMode && <div className="demo-divider"><span>or</span></div>}
      {demoMode && <button className="button button-quiet button-full" onClick={onDemo}>Continue with demo account <Sparkles size={16} /></button>}
      <p className="form-footnote"><LockKeyhole size={13} /> Your account is used only to manage reports and claims.</p>
    </ModalShell>
  );
}

const categories = ['Bags', 'Wallets', 'Electronics', 'Keys', 'Personal items', 'Accessories', 'Documents', 'Other'];

export function ReportModal({ onClose, onSubmit }) {
  const [type, setType] = useState('found');
  const [category, setCategory] = useState('Bags');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [dateFound, setDateFound] = useState(new Date().toISOString().slice(0, 10));
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [privateClues, setPrivateClues] = useState({ distinctive: '', inside: '', extra: '', mark: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!photo) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (type === 'found' && !Object.values(privateClues).some((value) => value.trim())) {
      setError('Add at least one private ownership clue so the genuine owner can be verified safely.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit({
        type, category, title, description, location, dateFound,
        privateClues: type === 'found' ? privateClues : null,
      }, photo);
      onClose();
    } catch (err) {
      setError(err.message || 'Your report could not be submitted. Please try again.');
    } finally { setBusy(false); }
  }

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">MAKE A DIFFERENCE TODAY</p>
      <h2>Share a report with the community.</h2>
      <p className="modal-intro">A clear report helps the right person recognise an item without exposing private details.</p>
      <div className="report-type-toggle">
        <button className={type === 'found' ? 'selected' : ''} onClick={() => setType('found')} type="button">
          <span className="type-icon type-green">⌕</span><span><b>I found something</b><small>Help its owner find it</small></span>
        </button>
        <button className={type === 'lost' ? 'selected' : ''} onClick={() => setType('lost')} type="button">
          <span className="type-icon type-orange">↗</span><span><b>I lost something</b><small>Let people know what’s missing</small></span>
        </button>
      </div>
      <form className="form-stack report-form" onSubmit={submit}>
        <div className="form-grid-two">
          <label className="field-label">Item category<select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="field-label">{type === 'found' ? 'Date found' : 'Date last seen'}<input type="date" value={dateFound} onChange={(e) => setDateFound(e.target.value)} required /></label>
        </div>
        <label className="field-label">Short item title<input required maxLength={70} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={type === 'found' ? 'e.g. Navy backpack' : 'e.g. Silver smartwatch'} /></label>
        <label className="field-label">Public description<textarea required rows="3" maxLength={450} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Share only details that help someone recognise the item. Keep unique identifying details private." /></label>
        <label className="field-label">Where was it {type === 'found' ? 'found' : 'last seen'}?<span className="input-with-icon"><MapPin size={16} /><input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Building, area or nearby landmark" /></span></label>
        <label className="field-label">Add a photo <span className="optional-label">Optional · Max 5 MB</span>
          <div className={`upload-box ${preview ? 'has-preview' : ''}`}>
            {preview ? <><img src={preview} alt="Selected item preview" /><span>{photo?.name}</span><button type="button" className="remove-photo" onClick={() => setPhoto(null)}>Remove</button></> : <><CloudUpload size={22} /><b>Choose an image</b><small>JPG, PNG or WEBP</small><input aria-label="Upload item photo" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></>}
          </div>
        </label>
        {type === 'found' && <div className="private-clues-panel">
          <div className="private-clues-heading"><span className="private-lock"><LockKeyhole size={17} /></span><div><b>Ownership verification details</b><small>Private · Only trusted server-side verification may access these clues</small></div></div>
          <p>These details are never shown in the public report or sent to a claimant. They help generate questions only the genuine owner should know.</p>
          <label className="field-label">Distinctive feature<input value={privateClues.distinctive} onChange={(e) => setPrivateClues({ ...privateClues, distinctive: e.target.value })} placeholder="e.g. Small scratch near the zipper" /></label>
          <div className="form-grid-two">
            <label className="field-label">Inside colour or detail<input value={privateClues.inside} onChange={(e) => setPrivateClues({ ...privateClues, inside: e.target.value })} placeholder="e.g. Dark blue lining" /></label>
            <label className="field-label">Attached item or contents<input value={privateClues.extra} onChange={(e) => setPrivateClues({ ...privateClues, extra: e.target.value })} placeholder="e.g. Football keychain" /></label>
          </div>
          <label className="field-label">Special identification<input value={privateClues.mark} onChange={(e) => setPrivateClues({ ...privateClues, mark: e.target.value })} placeholder="e.g. Initials engraved inside" /></label>
          <div className="privacy-note"><ShieldCheck size={16} /> Private clues are not shown on the public report.</div>
        </div>}
        {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
        <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Publishing…' : 'Publish report'} <ArrowRight size={17} /></button></div>
      </form>
    </ModalShell>
  );
}

export function ClaimModal({ report, onClose, onSubmitted }) {
  const [claim, setClaim] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [busy, setBusy] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [attemptsRemaining, setAttemptsRemaining] = useState(3);
  const [safeFeedback, setSafeFeedback] = useState('');
  const [showIntro, setShowIntro] = useState(true);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualReason, setManualReason] = useState('');

  useEffect(() => {
    let active = true;
    startClaim(report).then((value) => {
      if (!active) return;
      setClaim(value);
      setAttemptsRemaining(value.attemptsRemaining ?? 3);
      setAnswers((value.questions || []).map(() => ''));
    }).catch((err) => setError(err.message || 'Could not start verification.')).finally(() => setBusy(false));
    return () => { active = false; };
  }, [report]);

  async function askForManualReview() {
    setError(''); setSubmitting(true);
    try {
      const response = await requestManualReview(claim.id, manualReason);
      setResult(response);
      onSubmitted?.();
    } catch (err) { setError(err.message || 'The manual review request could not be sent.'); }
    finally { setSubmitting(false); }
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (answers.some((answer) => !answer.trim())) {
      setError('Please answer each question, or request a manual review if a question is impossible to answer.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await submitClaimAnswers(claim.id, answers);
      if (response.status === 'retry_allowed' && Number(response.attemptsRemaining) > 0) {
        setAttemptsRemaining(Number(response.attemptsRemaining));
        setSafeFeedback(response.safeMessage || 'We could not verify the claim from this attempt. Please review your details and try again.');
        setAnswers((previous) => previous.map(() => ''));
      } else {
        setResult(response);
        onSubmitted?.();
      }
    } catch (err) { setError(err.message || 'Your answers could not be submitted.'); }
    finally { setSubmitting(false); }
  }

  return (
    <ModalShell onClose={onClose} wide>
      {result ? <div className="claim-success">
        <span className="success-icon"><CheckCircle2 size={28} /></span>
        <p className="eyebrow">CLAIM SUBMITTED</p>
        <h2>One step closer to home.</h2>
        <p>{result.safeMessage || 'Your answers have been submitted. The finder will review the claim before any handover.'}</p>
        <div className="status-rail"><span className="status-done"><Check size={14} /> Request submitted</span><span className="status-current">{result.status === 'manual_review_requested' ? 'Manual review' : 'Finder review'}</span><span>Safe handover</span></div>
        <div className="privacy-note"><ShieldCheck size={16} /> FoundIt never reveals the correct answers or how close an answer was. Passing questions does not guarantee automatic approval.</div>
        <button className="button button-primary button-full" onClick={onClose}>Done <Check size={16} /></button>
      </div> : <>
        <div className="claim-modal-header"><span className="claim-shield"><ShieldCheck size={20} /></span><div><p className="eyebrow">SECURE OWNERSHIP CHECK</p><h2>Let’s make sure it’s yours.</h2></div></div>
        <p className="modal-intro">You’re claiming <b>{report.title}</b>. Only the finder’s private clues are used to prepare these questions. You have up to {attemptsRemaining} attempts remaining; repeated failures may trigger a cooldown.</p>
        {busy ? <div className="loading-state"><span className="spinner" />Preparing your questions securely…</div> : error && !claim ? <p className="form-error"><CircleAlert size={15} />{error}</p> : <>
          {showIntro && <div className="claim-explainer"><Info size={17} /><div><b>A quick note before you begin</b><p>Answer with details you genuinely remember. Your responses are private. For safety, the system won’t show correct answers or reveal whether a response was almost right.</p></div><button onClick={() => setShowIntro(false)} aria-label="Dismiss"><X size={16} /></button></div>}
          <form className="form-stack claim-form" onSubmit={submit}>
            {(claim?.questions || []).map((question, index) => <label className="field-label question-field" key={`${claim.id}-${index}`}><span className="question-number">QUESTION {index + 1} OF {claim.questions.length}</span>{question}<textarea rows="2" value={answers[index] || ''} onChange={(e) => setAnswers((previous) => previous.map((value, i) => i === index ? e.target.value : value))} placeholder="Your answer…" /></label>)}
            {safeFeedback && <p className="safe-feedback"><Info size={15} />{safeFeedback}</p>}
            {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
            <div className="privacy-note"><LockKeyhole size={15} /> Your answers are private and used only for claim verification. A finder or authorised moderator reviews the outcome before handover.</div>
            {manualOpen && <label className="field-label manual-review-field">Why is a question difficult to answer? <textarea rows="2" value={manualReason} onChange={(e) => setManualReason(e.target.value)} placeholder="Briefly explain (optional)…" /></label>}
            <div className="claim-actions"><button type="button" className="manual-review-link" disabled={submitting} onClick={() => manualOpen ? askForManualReview() : setManualOpen(true)}>{submitting ? 'Sending…' : manualOpen ? 'Send manual review request' : 'I can’t answer a question'}</button><div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit claim for review'} <ArrowRight size={17} /></button></div></div>
          </form>
        </>}
      </>}
    </ModalShell>
  );
}

export function LeadModal({ report, onClose, onSubmit }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (message.trim().length < 8) { setError('Please add a little more detail so the finder can understand your lead.'); return; }
    setBusy(true); setError('');
    try { await onSubmit(report, message.trim()); onClose(); }
    catch (err) { setError(err.message || 'Your message could not be sent.'); }
    finally { setBusy(false); }
  }
  return (
    <ModalShell onClose={onClose}>
      <span className="claim-shield lead-icon"><HeartHandshake size={20} /></span>
      <p className="eyebrow">A HELPFUL LEAD</p>
      <h2>Know something about this item?</h2>
      <p className="modal-intro">Send a private note to the person who reported <b>{report.title}</b>. Keep sensitive contact details out of the message.</p>
      <form className="form-stack" onSubmit={submit}>
        <label className="field-label">Your message<textarea rows="5" maxLength={600} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share where you saw it, when you noticed it, or any helpful detail…" /></label>
        <div className="privacy-note"><ShieldCheck size={15} /> Your message is private and should be delivered through the trusted backend, not shown on the public report.</div>
        {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
        <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Sending…' : 'Send private lead'} <ArrowRight size={17} /></button></div>
      </form>
    </ModalShell>
  );
}

export function DetailModal({ item, user, onClose, onClaim, onReview, onLead, onViewLeads }) {
  const isOwner = user?.uid && item.ownerId === user.uid;

  return (
    <ModalShell onClose={onClose} wide>
      <div className={`detail-visual art-${item.tone || 'blue'}`}>
        {item.imageURL ? (
          <img className="detail-photo" src={item.imageURL} alt={item.title} />
        ) : (
          <>
            <span className="art-orbit orbit-one" />
            <span className="art-orbit orbit-two" />
            <span className="detail-emoji">{item.emoji || '📦'}</span>
          </>
        )}
        <span className={`item-type-pill ${item.type === 'found' ? 'pill-found' : 'pill-lost'}`}>
          <span className="pill-dot" />
          {item.type === 'found' ? 'Found item' : 'Lost item'}
        </span>
      </div>

      <div className="detail-content">
        <div className="detail-meta-line">
          <span className="category-label">{item.category}</span>
          <span className="detail-date">
            Reported {new Date(item.createdAt || Date.now()).toLocaleDateString('en', {
              day: 'numeric',
              month: 'long',
            })}
          </span>
        </div>

        <h2>{item.title}</h2>
        <p className="detail-description">{item.description}</p>

        <div className="detail-facts">
          <div>
            <MapPin size={17} />
            <span><small>Location</small><b>{item.location}</b></span>
          </div>
          <div>
            <FileCheck2 size={17} />
            <span>
              <small>Report status</small>
              <b>{item.status === 'open' ? 'Open · Accepting responses' : item.status}</b>
            </span>
          </div>
        </div>

        <div className="detail-safety">
          <ShieldCheck size={18} />
          <div>
            <b>Safer handovers, by design</b>
            <p>Found items use private ownership questions and a finder review. No private clues are shown on this page.</p>
          </div>
        </div>

        {isOwner && item.type === 'found' ? (
          <button className="button button-primary button-full" onClick={() => onReview(item)}>
            Review claims <ArrowRight size={17} />
          </button>
        ) : isOwner ? (
          <button className="button button-primary button-full" onClick={() => onViewLeads(item)}>
            View received messages <ArrowRight size={17} />
          </button>
        ) : item.type === 'found' ? (
          <button className="button button-primary button-full" onClick={() => onClaim(item)}>
            <ShieldCheck size={17} /> I believe this is mine
          </button>
        ) : (
          <button className="button button-quiet button-full" onClick={() => onLead(item)}>
            <HeartHandshake size={17} /> I have information about this item
          </button>
        )}
      </div>
    </ModalShell>
  );
}
export function ReviewClaimsModal({ report, onClose, onUpdated }) {
  const [claims, setClaims] = useState([]);
  const [busy, setBusy] = useState(true);
  const [acting, setActing] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    setBusy(true);
    try { setClaims(await getClaimsForReport(report.id)); }
    catch (err) { setError(err.message || 'Could not load claims.'); }
    finally { setBusy(false); }
  }
  useEffect(() => { refresh(); }, [report.id]);

  async function decide(claimId, decision) {
    setActing(claimId); setError('');
    try { await reviewClaimAction(claimId, decision); await refresh(); onUpdated?.(); }
    catch (err) { setError(err.message || 'The claim decision could not be saved.'); }
    finally { setActing(''); }
  }

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">FINDER REVIEW</p>
      <h2>Claims for {report.title}</h2>
      <p className="modal-intro">Only claims awaiting owner review should appear here. Reviewers make the final handover decision; verification alone does not release an item.</p>
      {busy ? <div className="loading-state"><span className="spinner" />Loading claim requests…</div> : claims.length === 0 ? <div className="empty-state compact-empty"><span className="empty-icon"><HeartHandshake size={24} /></span><h3>No claims to review yet</h3><p>When someone submits an ownership claim, it will appear here with a safe status summary. Their secret answers are never shown to you in this interface.</p></div> : <div className="review-list">
        {claims.map((claim) => <div className="review-row" key={claim.id}>
          <div className="review-avatar">{(claim.claimantName || 'M').slice(0, 1).toUpperCase()}</div>
          <div className="review-info"><b>{claim.claimantName || 'FoundIt member'}</b><span>{claim.status?.replaceAll('_', ' ') || 'Submitted'}</span></div>
          {claim.status === 'awaiting_owner_review' || claim.status === 'verified' || claim.status === 'manual_review_requested' ? <div className="review-actions"><button className="button button-quiet button-small" disabled={Boolean(acting)} onClick={() => decide(claim.id, 'reject')}>Decline</button><button className="button button-primary button-small" disabled={Boolean(acting)} onClick={() => decide(claim.id, 'approve')}>{acting === claim.id ? 'Saving…' : 'Approve handover'}</button></div> : <span className="status-chip">{claim.status?.replaceAll('_', ' ') || 'In review'}</span>}
        </div>)}
      </div>}
      {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div>
    </ModalShell>
  );
}


export function LeadsModal({ report, onClose }) {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    getLeadsForReport(report.id)
      .then((data) => {
        if (active) setLeads(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load messages.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [report.id]);

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">MESSAGES FROM THE COMMUNITY</p>
      <h2>Received messages</h2>
      <p className="modal-intro">
        Messages about your lost item: <b>{report.title}</b>
      </p>

      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          Loading messages…
        </div>
      ) : error ? (
        <p className="form-error">
          <CircleAlert size={15} /> {error}
        </p>
      ) : leads.length === 0 ? (
        <div className="empty-state compact-empty">
          <span className="empty-icon">
            <HeartHandshake size={24} />
          </span>
          <h3>No messages yet</h3>
          <p>Messages from people who may have information about your item will appear here.</p>
        </div>
      ) : (
        <div className="review-list">
          {leads.map((lead) => (
            <div className="review-row" key={lead.id}>
              <div className="review-avatar">
                <HeartHandshake size={18} />
              </div>
              <div className="review-info">
                <b>Community message</b>
                <span>
                  {new Date(lead.created_at).toLocaleString()}
                </span>
                <p>{lead.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="modal-actions">
        <button className="button button-quiet" onClick={onClose}>
          Close
        </button>
      </div>
    </ModalShell>
  );
}
