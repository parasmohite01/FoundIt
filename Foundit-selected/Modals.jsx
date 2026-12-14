import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  CloudUpload,
  FileCheck2,
  HeartHandshake,
  Info,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getClaimsForReport,
  getHandoverContact,
  getHandoverItem,
  getLeadsForReport,
  getMyContactSettings,
  requestManualReview,
  requestPasswordReset,
  resendSignupConfirmation,
  reviewClaim as reviewClaimAction,
  startClaim,
  submitClaimAnswers,
  updateHandoverContact,
  updatePassword,
} from './api.js';

function ModalShell({ children, onClose, wide = false }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className={`modal-panel ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close dialog" type="button">
          <X size={19} />
        </button>
        {children}
      </section>
    </div>
  );
}

export function AuthModal({ onClose, onSubmit }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [canResend, setCanResend] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setCanResend(false);
    setBusy(true);
    try {
      if (mode === 'forgot') {
        await requestPasswordReset(email);
        setNotice('If an account exists for this email, a password-reset link has been requested. Check your inbox and spam folder.');
      } else {
        await onSubmit({ email: email.trim(), password, name, createAccount: mode === 'signup' });
      }
    } catch (err) {
      const message = err?.message || 'Unable to complete this request. Please try again.';
      setError(message);
      setCanResend(/account created|confirm your account|check your email|email not confirmed/i.test(message));
    } finally {
      setBusy(false);
    }
  }

  async function resendEmail() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await resendSignupConfirmation(email);
      setNotice('A verification email has been requested. Check your inbox and spam folder.');
      setCanResend(false);
    } catch (err) {
      setError(err?.message || 'Could not resend the verification email.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell onClose={onClose}>
      <div className="modal-brand-mark"><ShieldCheck size={20} /></div>
      <p className="eyebrow">WELCOME TO FOUNDIT</p>
      <h2>{mode === 'signin' ? 'Good to see you again.' : mode === 'signup' ? 'Create your FoundIt account.' : 'Reset your password.'}</h2>
      <p className="modal-intro">A little information helps us keep every handover safe and accountable.</p>

      {mode !== 'forgot' && (
        <div className="auth-switch">
          <button
            type="button"
            className={mode === 'signin' ? 'active' : ''}
            onClick={() => { setMode('signin'); setError(''); setNotice(''); setCanResend(false); }}
          >Sign in</button>
          <button
            type="button"
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => { setMode('signup'); setError(''); setNotice(''); setCanResend(false); }}
          >Create account</button>
        </div>
      )}

      <form className="form-stack" onSubmit={submit}>
        {mode === 'signup' && (
          <label className="field-label">Your name
            <input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your full name" />
          </label>
        )}
        <label className="field-label">Email address
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
        </label>
        {mode !== 'forgot' && (
          <label className="field-label">Password
            <input type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
          </label>
        )}
        {mode === 'signin' && (
          <button className="manual-review-link" type="button" onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}>
            Forgot password?
          </button>
        )}
        {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
        {notice && <p className="safe-feedback"><CheckCircle2 size={15} />{notice}</p>}
        <button className="button button-primary button-full" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in securely' : mode === 'signup' ? 'Create my account' : 'Send reset link'} <ArrowRight size={17} />
        </button>
      </form>

      {canResend && (
        <button className="button button-quiet button-full" type="button" onClick={resendEmail} disabled={busy}>
          Resend verification email
        </button>
      )}
      {mode === 'forgot' && (
        <button className="button button-quiet button-full" type="button" onClick={() => { setMode('signin'); setError(''); setNotice(''); }}>
          Back to sign in
        </button>
      )}
      <p className="form-footnote"><LockKeyhole size={13} /> Your account is used only to manage reports and claims.</p>
    </ModalShell>
  );
}

const categories = ['Bags', 'Wallets', 'Electronics', 'Watches', 'Keys', 'Personal items', 'Accessories', 'Documents', 'Other'];

const categoryQuestionTemplates = {
  Bags: [
    'How many main compartments does the bag have?',
    'What colour or pattern is the inside lining?',
    'What non-sensitive item was kept in a particular pocket?',
    'Describe a hidden mark, stitch, tear, label or attached charm.',
  ],
  Wallets: [
    'What colour or pattern is the wallet lining?',
    'How many card slots or sections does it have?',
    'Describe a hidden fold, seam, scratch or worn area.',
    'What non-sensitive item was stored in a particular section?',
  ],
  Electronics: [
    'Describe a physical mark that is not visible in the public report.',
    'What case, cover or accessory was used with the device?',
    'What unusual physical feature distinguishes this device?',
    'Describe a private setting or accessory detail you remember.',
  ],
  Watches: [
    'What material and colour is the watch strap?',
    'Describe a scratch or mark on the case or strap.',
    'What does the back of the watch look or feel like?',
    'Describe the clasp, buckle or another small physical detail.',
  ],
  Keys: [
    'How many keys were on the keyring?',
    'What colour, shape or design was the keyring?',
    'What charm or accessory was attached to the keys?',
    'Describe a stamped symbol or mark on one key.',
  ],
  'Personal items': [
    'Describe a hidden feature on the cover or outer surface.',
    'What colour or pattern appears on the inside?',
    'Describe a particular fold, tear, sticker or worn corner.',
    'What non-sensitive item was kept with it?',
  ],
  Accessories: [
    'Describe the material, colour or pattern.',
    'What distinctive mark or shape does it have?',
    'Was there a case, pouch or attachment with it?',
    'Describe a small feature not visible in the public report.',
  ],
  Documents: [
    'What colour or design is the folder or cover?',
    'Describe a fold, tear or physical mark on the document.',
    'How was the document folded or stored?',
    'What non-sensitive item was stored with it?',
  ],
  Other: [
    'Describe a distinctive feature not shown in the public report.',
    'What colour, texture or material does it have?',
    'Describe a mark, label, scratch or unusual shape.',
    'Was anything attached to or stored with the item?',
  ],
};

function makeSuggestedQuestions(category) {
  return (categoryQuestionTemplates[category] || categoryQuestionTemplates.Other)
    .map((question) => ({ question, answer: '' }));
}

export function ReportModal({ onClose, onSubmit }) {
  const [type, setType] = useState('found');
  const [category, setCategory] = useState('Bags');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [dateFound, setDateFound] = useState(new Date().toISOString().slice(0, 10));
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [verificationQuestions, setVerificationQuestions] = useState(() => makeSuggestedQuestions('Bags'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!photo) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function changeCategory(nextCategory) {
    setCategory(nextCategory);
    setVerificationQuestions(makeSuggestedQuestions(nextCategory));
  }

  function updateQuestion(index, field, value) {
    setVerificationQuestions((previous) => previous.map((entry, currentIndex) => (
      currentIndex === index ? { ...entry, [field]: value } : entry
    )));
  }

  function addCustomQuestion() {
    setVerificationQuestions((previous) => (
      previous.length >= 8 ? previous : [...previous, { question: '', answer: '' }]
    ));
  }

  function removeQuestion(index) {
    setVerificationQuestions((previous) => (
      previous.length <= 4 ? previous : previous.filter((_, currentIndex) => currentIndex !== index)
    ));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');

    if (type === 'found') {
      if (verificationQuestions.length < 4 || verificationQuestions.length > 8) {
        setError('A found-item report needs at least 4 and at most 8 questions.');
        return;
      }
      if (verificationQuestions.some((entry) => !entry.question.trim() || !entry.answer.trim())) {
        setError('Complete every private question and answer before publishing.');
        return;
      }
    }

    setBusy(true);
    try {
      await onSubmit({
        type,
        category,
        title,
        description,
        location,
        dateFound,
        verificationQuestions: type === 'found'
          ? verificationQuestions.map((entry) => ({ question: entry.question.trim(), answer: entry.answer.trim() }))
          : null,
      }, photo);
      onClose();
    } catch (err) {
      setError(err?.message || 'Your report could not be submitted. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const photoIsHeic = /\.(heic|heif)$/i.test(photo?.name || '') || /image\/(heic|heif)/i.test(photo?.type || '');

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">MAKE A DIFFERENCE TODAY</p>
      <h2>Share a report with the community.</h2>
      <p className="modal-intro">A clear report helps someone recognise an item without exposing private details.</p>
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
          <label className="field-label">Item category
            <select value={category} onChange={(event) => changeCategory(event.target.value)}>
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="field-label">{type === 'found' ? 'Date found' : 'Date last seen'}
            <input type="date" value={dateFound} onChange={(event) => setDateFound(event.target.value)} required />
          </label>
        </div>
        <label className="field-label">Short item title
          <input required maxLength={70} value={title} onChange={(event) => setTitle(event.target.value)} placeholder={type === 'found' ? 'e.g. Navy backpack' : 'e.g. Silver smartwatch'} />
        </label>
        <label className="field-label">Public description
          <textarea required rows="3" maxLength={450} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Share only details that help someone recognise the item. Keep unique identifying details private." />
        </label>
        <label className="field-label">Where was it {type === 'found' ? 'found' : 'last seen'}?
          <span className="input-with-icon"><MapPin size={16} /><input required value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Building, area or nearby landmark" /></span>
        </label>
        <label className="field-label">Add a photo <span className="optional-label">Optional · JPG, PNG, WEBP or HEIC · Max 5 MB after compression</span>
          <div className={`upload-box ${preview ? 'has-preview' : ''}`}>
            {preview ? <>
              {!photoIsHeic
                ? <img src={preview} alt="Selected item preview" />
                : <span className="photo-convert-note">HEIC/HEIF photo selected. FoundIt will convert it before upload.</span>}
              <span>{photo?.name}</span>
              <button type="button" className="remove-photo" onClick={() => setPhoto(null)}>Remove</button>
            </> : <>
              <CloudUpload size={22} /><b>Choose an image</b><small>Phone gallery or camera photo</small>
              <input aria-label="Upload item photo" type="file" accept="image/*,.heic,.heif" onChange={(event) => setPhoto(event.target.files?.[0] || null)} />
            </>}
          </div>
        </label>

        {type === 'found' && (
          <div className="private-clues-panel">
            <div className="private-clues-heading">
              <span className="private-lock"><LockKeyhole size={17} /></span>
              <div><b>Private ownership questions</b><small>4 minimum · 8 maximum · Answers stay on the server</small></div>
            </div>
            <p>Choose questions that only the true owner should know. Edit the category suggestions or add your own item-specific questions. When you publish, AI creates three plausible alternative choices for each question. The correct answer is not sent to the AI service.</p>
            {verificationQuestions.map((entry, index) => (
              <div className="verification-question-card" key={`verification-${index}`}>
                <div className="verification-question-top">
                  <b>QUESTION {index + 1} OF {verificationQuestions.length}</b>
                  {verificationQuestions.length > 4 && (
                    <button type="button" className="remove-photo" onClick={() => removeQuestion(index)}>Remove</button>
                  )}
                </div>
                <label className="field-label">Question
                  <textarea rows="2" maxLength={240} value={entry.question} onChange={(event) => updateQuestion(index, 'question', event.target.value)} placeholder="Write a question about a detail only the owner knows" />
                </label>
                <label className="field-label">Private correct answer
                  <input maxLength={300} value={entry.answer} onChange={(event) => updateQuestion(index, 'answer', event.target.value)} placeholder="Enter the answer (never shown to claimants)" />
                </label>
              </div>
            ))}
            <button type="button" className="button button-outline" onClick={addCustomQuestion} disabled={verificationQuestions.length >= 8}>
              {verificationQuestions.length >= 8 ? 'Maximum 8 questions reached' : '+ Add my own question'}
            </button>
            <div className="privacy-note"><ShieldCheck size={16} /> Correct answers are never sent to claimants. Passing all questions does not guarantee approval.</div>
          </div>
        )}

        {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
          <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Publishing…' : 'Publish report'} <ArrowRight size={17} /></button>
        </div>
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
    startClaim(report)
      .then((value) => {
        if (!active) return;
        setClaim(value);
        setAttemptsRemaining(value.attemptsRemaining ?? 3);
        setAnswers((value.questions || []).map(() => ''));
      })
      .catch((err) => { if (active) setError(err?.message || 'Could not start verification.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [report]);

  async function askForManualReview() {
    if (!claim?.id) return;
    setError('');
    setSubmitting(true);
    try {
      const response = await requestManualReview(claim.id, manualReason);
      setResult(response);
      onSubmitted?.();
    } catch (err) {
      setError(err?.message || 'The manual review request could not be sent.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (answers.some((answer) => !answer.trim())) {
      setError('Please answer every question, or request manual review if you cannot answer.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await submitClaimAnswers(claim.id, answers);
      if (response.status === 'retry_allowed' && Number(response.attemptsRemaining) > 0) {
        setAttemptsRemaining(Number(response.attemptsRemaining));
        setSafeFeedback(response.safeMessage || 'We could not verify this attempt. Please review your answers and try again.');
        setAnswers((previous) => previous.map(() => ''));
      } else {
        setResult(response);
        onSubmitted?.();
      }
    } catch (err) {
      setError(err?.message || 'Your answers could not be submitted.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell onClose={onClose} wide>
      {result ? (
        <div className="claim-success">
          <span className="success-icon"><CheckCircle2 size={28} /></span>
          <p className="eyebrow">CLAIM SUBMITTED</p>
          <h2>One step closer to home.</h2>
          <p>{result.safeMessage || 'Your answers have been submitted. The finder will review the claim before any handover.'}</p>
          <div className="status-rail">
            <span className="status-done"><Check size={14} /> Request submitted</span>
            <span className="status-current">{result.status === 'manual_review_requested' ? 'Manual review' : 'Finder review'}</span>
            <span>Safe handover</span>
          </div>
          <div className="privacy-note"><ShieldCheck size={16} /> FoundIt never reveals correct answers or how close an answer was. A finder reviews the claim before handover.</div>
          <button className="button button-primary button-full" onClick={onClose}>Done <Check size={16} /></button>
        </div>
      ) : (
        <>
          <div className="claim-modal-header">
            <span className="claim-shield"><ShieldCheck size={20} /></span>
            <div><p className="eyebrow">SECURE OWNERSHIP CHECK</p><h2>Let’s make sure it’s yours.</h2></div>
          </div>
          <p className="modal-intro">You’re claiming <b>{report.title}</b>. Answer the finder’s private questions. You have {attemptsRemaining} attempts remaining. You can request manual review if you cannot answer.</p>
          {busy ? <div className="loading-state"><span className="spinner" />Preparing your questions securely…</div> : !claim ? (
            <p className="form-error"><CircleAlert size={15} />{error || 'Could not prepare the claim.'}</p>
          ) : (
            <>
              {showIntro && (
                <div className="claim-explainer">
                  <Info size={17} />
                  <div><b>Before you begin</b><p>Your responses are private. The system will not reveal correct answers or tell you which answer was incorrect.</p></div>
                  <button type="button" onClick={() => setShowIntro(false)} aria-label="Dismiss"><X size={16} /></button>
                </div>
              )}
              <form className="form-stack claim-form" onSubmit={submit}>
                {(claim.questions || []).map((question, index) => {
                  const questionText = typeof question === 'string' ? question : question?.question || '';
                  const options = Array.isArray(question?.options) ? question.options : null;
                  return (
                    <div className="field-label question-field" key={`${claim.id}-${question?.id || index}`}>
                      <span className="question-number">QUESTION {index + 1} OF {claim.questions.length}</span>
                      <div className="mcq-question-text">{questionText}</div>
                      {options?.length === 4 ? (
                        <div className="mcq-options" role="radiogroup" aria-label={`Question ${index + 1} answer choices`}>
                          {options.map((option, optionIndex) => (
                            <label
                              className={`mcq-option ${answers[index] === option.id ? 'selected' : ''}`}
                              key={option.id}
                            >
                              <input
                                type="radio"
                                name={`claim-${claim.id}-question-${index}`}
                                value={option.id}
                                checked={answers[index] === option.id}
                                onChange={() => setAnswers((previous) => previous.map((value, currentIndex) => currentIndex === index ? option.id : value))}
                              />
                              <span className="mcq-letter">{String.fromCharCode(65 + optionIndex)}</span>
                              <span className="mcq-option-text">{option.text}</span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <textarea rows="2" value={answers[index] || ''} onChange={(event) => setAnswers((previous) => previous.map((value, currentIndex) => currentIndex === index ? event.target.value : value))} placeholder="Your answer…" />
                      )}
                    </div>
                  );
                })}
                {safeFeedback && <p className="safe-feedback"><Info size={15} />{safeFeedback}</p>}
                {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
                <div className="privacy-note"><LockKeyhole size={15} /> Your answers are private and used only for claim verification. The finder makes the final decision.</div>
                {manualOpen && (
                  <label className="field-label manual-review-field">Why is a question difficult to answer?
                    <textarea rows="2" value={manualReason} onChange={(event) => setManualReason(event.target.value)} placeholder="Briefly explain (optional)…" />
                  </label>
                )}
                <div className="claim-actions">
                  <button type="button" className="manual-review-link" disabled={submitting} onClick={() => manualOpen ? askForManualReview() : setManualOpen(true)}>
                    {submitting ? 'Sending…' : manualOpen ? 'Send manual review request' : 'I can’t answer a question'}
                  </button>
                  <div className="modal-actions">
                    <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
                    <button type="submit" className="button button-primary" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit claim for review'} <ArrowRight size={17} /></button>
                  </div>
                </div>
              </form>
            </>
          )}
        </>
      )}
    </ModalShell>
  );
}

export function LeadModal({ report, onClose, onSubmit }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (message.trim().length < 8) {
      setError('Please add a little more detail so the finder can understand your lead.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onSubmit(report, message.trim());
      onClose();
    } catch (err) {
      setError(err?.message || 'Your message could not be sent.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell onClose={onClose}>
      <span className="claim-shield lead-icon"><HeartHandshake size={20} /></span>
      <p className="eyebrow">A HELPFUL LEAD</p>
      <h2>Know something about this item?</h2>
      <p className="modal-intro">Send a private note to the person who reported <b>{report.title}</b>. Keep sensitive contact details out of the message.</p>
      <form className="form-stack" onSubmit={submit}>
        <label className="field-label">Your message
          <textarea rows="5" maxLength={600} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share where you saw it, when you noticed it, or any helpful detail…" />
        </label>
        <div className="privacy-note"><ShieldCheck size={15} /> Your message is private and should be delivered through the trusted backend, not shown on the public report.</div>
        {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Sending…' : 'Send private lead'} <ArrowRight size={17} /></button>
        </div>
      </form>
    </ModalShell>
  );
}

export function DetailModal({ item, user, onClose, onClaim, onReview, onLead, onViewLeads }) {
  const isOwner = user?.uid && item.ownerId === user.uid;

  return (
    <ModalShell onClose={onClose} wide>
      <div className={`detail-visual art-${item.tone || 'blue'}`}>
        {item.imageURL ? <img className="detail-photo" src={item.imageURL} alt={item.title} /> : (
          <><span className="art-orbit orbit-one" /><span className="art-orbit orbit-two" /><span className="detail-emoji">{item.emoji || '📦'}</span></>
        )}
        <span className={`item-type-pill ${item.type === 'found' ? 'pill-found' : 'pill-lost'}`}>
          <span className="pill-dot" />{item.type === 'found' ? 'Found item' : 'Lost item'}
        </span>
      </div>
      <div className="detail-content">
        <div className="detail-meta-line">
          <span className="category-label">{item.category}</span>
          <span className="detail-date">Reported {new Date(item.createdAt || Date.now()).toLocaleDateString('en', { day: 'numeric', month: 'long' })}</span>
        </div>
        <h2>{item.title}</h2>
        <p className="detail-description">{item.description}</p>
        <div className="detail-facts">
          <div><MapPin size={17} /><span><small>Location</small><b>{item.location}</b></span></div>
          <div><FileCheck2 size={17} /><span><small>Report status</small><b>{item.status === 'open' ? 'Open · Accepting responses' : item.status}</b></span></div>
        </div>
        <div className="detail-safety">
          <ShieldCheck size={18} />
          <div><b>Safer handovers, by design</b><p>Found-item photos and private clues are protected. The finder reviews every ownership claim before handover.</p></div>
        </div>
        {isOwner && item.type === 'found' ? (
          <button className="button button-primary button-full" onClick={() => onReview(item)}>Review claims <ArrowRight size={17} /></button>
        ) : isOwner ? (
          <button className="button button-primary button-full" onClick={() => onViewLeads(item)}>View received messages <ArrowRight size={17} /></button>
        ) : item.type === 'found' ? (
          <button className="button button-primary button-full" onClick={() => onClaim(item)}><ShieldCheck size={17} /> I believe this is mine</button>
        ) : (
          <button className="button button-quiet button-full" onClick={() => onLead(item)}><HeartHandshake size={17} /> I have information about this item</button>
        )}
      </div>
    </ModalShell>
  );
}

export function ReviewClaimsModal({ report, onClose, onUpdated, onViewContact }) {
  const [claims, setClaims] = useState([]);
  const [busy, setBusy] = useState(true);
  const [acting, setActing] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    setBusy(true);
    setError('');
    try {
      setClaims(await getClaimsForReport(report.id));
    } catch (err) {
      setError(err?.message || 'Could not load claims.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { refresh(); }, [report.id]);

  async function decide(claimId, decision) {
    setActing(claimId);
    setError('');
    try {
      await reviewClaimAction(claimId, decision);
      await refresh();
      onUpdated?.();
    } catch (err) {
      setError(err?.message || 'The claim decision could not be saved.');
    } finally {
      setActing('');
    }
  }

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">FINDER REVIEW</p>
      <h2>Claims for {report.title}</h2>
      <p className="modal-intro">Verification does not release an item. You make the final handover decision.</p>
      {busy ? <div className="loading-state"><span className="spinner" />Loading claim requests…</div> : claims.length === 0 ? (
        <div className="empty-state compact-empty">
          <span className="empty-icon"><HeartHandshake size={24} /></span>
          <h3>No claims to review yet</h3>
          <p>Submitted claims will appear here. Claimants’ secret answers are never shown.</p>
        </div>
      ) : (
        <div className="review-list">
          {claims.map((claim) => (
            <div className="review-row" key={claim.id}>
              <div className="review-avatar">{(claim.claimantName || 'M').slice(0, 1).toUpperCase()}</div>
              <div className="review-info">
                <b>{claim.claimantName || 'FoundIt member'}</b>
                <span>{claim.status?.replaceAll('_', ' ') || 'Submitted'}</span>
              </div>
              {claim.status === 'approved' ? (
                <button className="button button-quiet button-small" onClick={() => onViewContact?.(claim.id)}>Handover contact</button>
              ) : claim.status === 'awaiting_owner_review' || claim.status === 'verified' || claim.status === 'manual_review_requested' ? (
                <div className="review-actions">
                  <button className="button button-quiet button-small" disabled={Boolean(acting)} onClick={() => decide(claim.id, 'reject')}>Decline</button>
                  <button className="button button-primary button-small" disabled={Boolean(acting)} onClick={() => decide(claim.id, 'approve')}>{acting === claim.id ? 'Saving…' : 'Approve handover'}</button>
                </div>
              ) : <span className="status-chip">{claim.status?.replaceAll('_', ' ') || 'In review'}</span>}
            </div>
          ))}
        </div>
      )}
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
      .then((data) => { if (active) setLeads(data); })
      .catch((err) => { if (active) setError(err?.message || 'Could not load messages.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [report.id]);

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">MESSAGES FROM THE COMMUNITY</p>
      <h2>Received messages</h2>
      <p className="modal-intro">Messages about your lost item: <b>{report.title}</b></p>
      {loading ? <div className="loading-state"><span className="spinner" />Loading messages…</div> : error ? (
        <p className="form-error"><CircleAlert size={15} /> {error}</p>
      ) : leads.length === 0 ? (
        <div className="empty-state compact-empty">
          <span className="empty-icon"><HeartHandshake size={24} /></span>
          <h3>No messages yet</h3>
          <p>Messages from people who may have information about your item will appear here.</p>
        </div>
      ) : (
        <div className="review-list">
          {leads.map((lead) => (
            <div className="review-row" key={lead.id}>
              <div className="review-avatar"><HeartHandshake size={18} /></div>
              <div className="review-info">
                <b>Community message</b>
                <span>{new Date(lead.created_at).toLocaleString()}</span>
                <p>{lead.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div>
    </ModalShell>
  );
}

export function PasswordResetModal({ onClose }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password.length < 8) { setError('Use at least 8 characters.'); return; }
    if (password !== confirm) { setError('The passwords do not match.'); return; }
    setBusy(true);
    try {
      await updatePassword(password);
      setSuccess(true);
    } catch (err) {
      setError(err?.message || 'Could not update your password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell onClose={onClose}>
      <p className="eyebrow">ACCOUNT SECURITY</p>
      <h2>Choose a new password.</h2>
      {success ? <>
        <p className="safe-feedback"><CheckCircle2 size={16} /> Your password has been updated.</p>
        <button className="button button-primary button-full" onClick={onClose}>Continue</button>
      </> : (
        <form className="form-stack" onSubmit={submit}>
          <label className="field-label">New password<input type="password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <label className="field-label">Confirm new password<input type="password" minLength={8} required value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label>
          {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
          <button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Save new password'}</button>
        </form>
      )}
    </ModalShell>
  );
}

export function ContactSettingsModal({ onClose }) {
  const [phone, setPhone] = useState('');
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    getMyContactSettings()
      .then((data) => {
        if (!active) return;
        setPhone(data.phone || '');
        setShare(Boolean(data.phone_share_enabled));
      })
      .catch((err) => { if (active) setError(err?.message || 'Could not load contact settings.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await updateHandoverContact(phone.trim(), share);
      setSuccess('Settings saved. Your number is available only to the other participant after claim approval.');
    } catch (err) {
      setError(err?.message || 'Could not save contact settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell onClose={onClose}>
      <p className="eyebrow">PRIVATE CONTACT SETTINGS</p>
      <h2>Choose how people can contact you.</h2>
      <p className="modal-intro">Your phone number is never shown on public reports. It can be shared only with the other person after a finder approves a claim.</p>
      {busy ? <div className="loading-state"><span className="spinner" />Loading settings…</div> : (
        <form className="form-stack" onSubmit={save}>
          <label className="field-label">Phone number<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Include country code, e.g. +91…" /></label>
          <label className="checkbox-line"><input type="checkbox" checked={share} onChange={(event) => setShare(event.target.checked)} /> I agree to share my phone number with an approved handover participant.</label>
          {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
          {success && <p className="safe-feedback"><CheckCircle2 size={15} />{success}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Close</button>
            <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

export function HandoverContactModal({ claimId, onClose }) {
  const [contact, setContact] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getHandoverContact(claimId), getHandoverItem(claimId)])
      .then(([contactData, itemData]) => {
        if (active) setContact({ ...contactData, ...itemData });
      })
      .catch((err) => { if (active) setError(err?.message || 'Could not load handover details.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [claimId]);

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">APPROVED HANDOVER</p>
      <h2>Contact the other participant.</h2>
      {busy ? <div className="loading-state"><span className="spinner" />Checking handover permissions…</div> : error ? (
        <p className="form-error"><CircleAlert size={15} />{error}</p>
      ) : (
        <div className="contact-result">
          {contact?.imageURL && <img className="detail-photo" src={contact.imageURL} alt={contact.title || 'Approved item'} />}
          {contact?.title && <b>{contact.title}</b>}
          {contact?.available ? <>
            <b>{contact.name}</b>
            <a className="button button-primary button-full" href={`tel:${contact.phone}`}>{contact.phone}</a>
            <p className="modal-intro">Use this number only to arrange the approved handover.</p>
          </> : <p className="modal-intro">{contact?.message || 'The other person has not enabled phone sharing. Ask them to enable it in Contact Settings.'}</p>}
        </div>
      )}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div>
    </ModalShell>
  );
}
