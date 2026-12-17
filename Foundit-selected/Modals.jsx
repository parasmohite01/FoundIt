import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  CloudUpload,
  FileCheck2,
  Eye,
  EyeOff,
  HeartHandshake,
  Info,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  confirmClaimIdentity,
  confirmHandover,
  getClaimsForReport,
  getHandoverContact,
  getHandoverItem,
  getHandoverStatus,
  getLeadsForReport,
  getMyContactSettings,
  respondToLostLead,
  getLostLeadHandoverContact,
  setLostLeadContactConsent,
  getLostLeadHandoverStatus,
  updateLostLeadHandoverProgress,
  confirmLostLeadHandover,
  submitLostLeadReview,
  subscribeToLostLeadHandover,
  generateMcqFromPrivateClues,
  requestManualReview,
  requestPasswordReset,
  resendSignupConfirmation,
  reviewClaim as reviewClaimAction,
  startClaim,
  submitClaimAnswers,
  submitFounditReview,
  setHandoverContactConsent,
  subscribeToHandover,
  updateHandoverProgress,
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
  const [showPassword, setShowPassword] = useState(false);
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
            <span className="password-field-with-toggle">
              <input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
              <button className="password-visibility-toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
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
  const [privateClues, setPrivateClues] = useState(['', '', '', '']);
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [manualMode, setManualMode] = useState(false);
  const [manualQuestions, setManualQuestions] = useState([
    { question: '', answer: '', wrong: ['', '', ''] },
    { question: '', answer: '', wrong: ['', '', ''] },
    { question: '', answer: '', wrong: ['', '', ''] },
    { question: '', answer: '', wrong: ['', '', ''] },
  ]);
  const [generating, setGenerating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [generationNotice, setGenerationNotice] = useState('');

  useEffect(() => {
    if (!photo) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function invalidateGenerated() {
    setGeneratedQuestions([]);
    setGenerationNotice('Private details changed. Generate and review the questions again.');
  }

  function changeCategory(nextCategory) {
    setCategory(nextCategory);
    invalidateGenerated();
  }

  function changeReportType(nextType) {
    setType(nextType);
    invalidateGenerated();
  }

  function updateClue(index, value) {
    setPrivateClues((previous) => previous.map((entry, i) => i === index ? value : entry));
    invalidateGenerated();
  }

  function addClue() {
    setPrivateClues((previous) => previous.length >= 8 ? previous : [...previous, '']);
    invalidateGenerated();
  }

  function removeClue(index) {
    setPrivateClues((previous) => previous.length <= 4 ? previous : previous.filter((_, i) => i !== index));
    invalidateGenerated();
  }

  async function generateQuestions() {
    setError('');
    setGenerationNotice('');
    if (privateClues.length < 4 || privateClues.length > 8 || privateClues.some((clue) => !clue.trim())) {
      setError('Enter 4 to 8 complete private details first.');
      return;
    }
    setGenerating(true);
    try {
      const questions = await generateMcqFromPrivateClues(category, privateClues);
      setGeneratedQuestions(questions);
      setManualMode(false);
      setGenerationNotice(`FoundIt generated ${questions.length} questions. Review every question and correct option before publishing.`);
    } catch (err) {
      setError(err?.message || 'AI could not generate the questions. Try again or use manual entry.');
    } finally {
      setGenerating(false);
    }
  }

  function updateGeneratedQuestion(index, field, value) {
    setGeneratedQuestions((previous) => previous.map((entry, i) => i === index ? { ...entry, [field]: value } : entry));
  }

  function updateGeneratedOption(questionIndex, optionIndex, value) {
    setGeneratedQuestions((previous) => previous.map((entry, i) => i === questionIndex
      ? { ...entry, options: entry.options.map((option, oi) => oi === optionIndex ? { ...option, text: value } : option) }
      : entry));
  }

  function updateManualQuestion(index, field, value) {
    setManualQuestions((previous) => previous.map((entry, i) => i === index ? { ...entry, [field]: value } : entry));
  }

  function updateManualWrong(index, wrongIndex, value) {
    setManualQuestions((previous) => previous.map((entry, i) => i === index
      ? { ...entry, wrong: entry.wrong.map((wrong, wi) => wi === wrongIndex ? value : wrong) }
      : entry));
  }

  function addManualQuestion() {
    setManualQuestions((previous) => previous.length >= 8 ? previous : [...previous, { question: '', answer: '', wrong: ['', '', ''] }]);
  }

  function removeManualQuestion(index) {
    setManualQuestions((previous) => previous.length <= 4 ? previous : previous.filter((_, i) => i !== index));
  }

  function makeManualQuestionsReady() {
    setError('');
    if (manualQuestions.length < 4 || manualQuestions.length > 8) {
      setError('Manual verification needs 4 to 8 questions.');
      return;
    }
    const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const prepared = [];
    for (let index = 0; index < manualQuestions.length; index += 1) {
      const entry = manualQuestions[index];
      const correct = String(entry.answer || '').trim();
      const choices = (entry.wrong || []).map((value) => String(value || '').trim());
      if (!String(entry.question || '').trim() || !correct || choices.some((value) => !value)) {
        setError(`Complete the question, correct answer and three alternatives for question ${index + 1}.`);
        return;
      }
      const normalised = [correct, ...choices].map((value) => value.toLocaleLowerCase().replace(/\s+/g, ' ').trim());
      if (new Set(normalised).size !== 4) {
        setError(`Question ${index + 1} has duplicate choices. Make all four options different.`);
        return;
      }
      const correctOption = { id: makeId(), text: correct };
      const options = [correctOption, ...choices.map((text) => ({ id: makeId(), text }))];
      for (let i = options.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      prepared.push({ id: makeId(), question: entry.question.trim(), options, correct_option_id: correctOption.id });
    }
    setGeneratedQuestions(prepared);
    setGenerationNotice('Manual MCQs are ready. Review the marked correct answers before publishing.');
    setManualMode(false);
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (type === 'found') {
      if (generatedQuestions.length < 4 || generatedQuestions.length > 8) {
        setError('Generate and review 4 to 8 multiple-choice questions before publishing.');
        return;
      }
      for (let index = 0; index < generatedQuestions.length; index += 1) {
        const entry = generatedQuestions[index];
        if (!entry.question.trim() || entry.options.length !== 4 || entry.options.some((option) => !option.text.trim()) || !entry.options.some((option) => option.id === entry.correct_option_id)) {
          setError(`Review question ${index + 1}. It needs one correct answer and three complete alternatives.`);
          return;
        }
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
        verificationQuestions: type === 'found' ? generatedQuestions : null,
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
      <p className="modal-intro">Keep the public description simple. Save the identifying details for the private ownership check.</p>
      <div className="report-type-toggle">
        <button className={type === 'found' ? 'selected' : ''} onClick={() => changeReportType('found')} type="button">
          <span className="type-icon type-green">⌕</span><span><b>I found something</b><small>Help its owner find it</small></span>
        </button>
        <button className={type === 'lost' ? 'selected' : ''} onClick={() => changeReportType('lost')} type="button">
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
          <textarea required rows="3" maxLength={450} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Share the general appearance. Keep unique identifying details private." />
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
              <div><b>Private details for ownership verification</b><small>4 minimum · 8 maximum · Never shown publicly</small></div>
            </div>
            <p>Enter short facts only the real owner should know. FoundIt sends these private clue texts (not your photo, name, email or phone number) to its configured AI providers in sequence until one succeeds; a failed provider may still have received the clue. The exact clue becomes the correct option and stays private in Supabase. Do not enter passwords, ID numbers, bank details, medical details or anyone’s contact information.</p>
            {privateClues.map((clue, index) => (
              <div className="verification-question-card" key={`private-clue-${index}`}>
                <div className="verification-question-top">
                  <b>PRIVATE DETAIL {index + 1} OF {privateClues.length}</b>
                  {privateClues.length > 4 && <button type="button" className="remove-photo" onClick={() => removeClue(index)}>Remove</button>}
                </div>
                <label className="field-label">Hidden detail only the owner knows
                  <input maxLength={180} value={clue} onChange={(event) => updateClue(index, event.target.value)} placeholder={index === 0 ? 'e.g. Dark brown leather strap' : index === 1 ? 'e.g. Small scratch beside the clasp' : index === 2 ? 'e.g. Two gold-coloured hands' : 'e.g. A tiny engraving on the back'} />
                </label>
              </div>
            ))}
            <div className="private-clue-actions">
              <button type="button" className="button button-outline" onClick={addClue} disabled={privateClues.length >= 8}>+ Add private detail</button>
              <button type="button" className="button button-primary" onClick={generateQuestions} disabled={generating || privateClues.some((clue) => !clue.trim())}>
                {generating ? 'Generating questions…' : generatedQuestions.length ? 'Regenerate MCQs' : 'Generate MCQs'}
              </button>
            </div>
            {generationNotice && <p className="safe-feedback"><CheckCircle2 size={15} />{generationNotice}</p>}
            {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
            {generatedQuestions.length > 0 && (
              <div className="generated-mcq-preview">
                <h3>Review your generated MCQs</h3>
                <p className="modal-intro">The correct answer is marked for you only. Edit any question or choice that is unclear. Claimants never see the correct-answer marker.</p>
                {generatedQuestions.map((entry, index) => (
                  <article className="verification-question-card" key={entry.id}>
                    <div className="verification-question-top"><b>QUESTION {index + 1} OF {generatedQuestions.length}</b><span className="correct-answer-private">Finder view</span></div>
                    <label className="field-label">Question
                      <textarea rows="2" maxLength={240} value={entry.question} onChange={(event) => updateGeneratedQuestion(index, 'question', event.target.value)} />
                    </label>
                    <div className="generated-option-review">
                      {entry.options.map((option, optionIndex) => (
                        <label className="field-label generated-option-field" key={option.id}>
                          <span>{String.fromCharCode(65 + optionIndex)} {option.id === entry.correct_option_id ? '— CORRECT ANSWER (PRIVATE)' : '— Alternative'}</span>
                          <input maxLength={180} value={option.text} onChange={(event) => updateGeneratedOption(index, optionIndex, event.target.value)} />
                        </label>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
            {!generatedQuestions.length && (
              <button type="button" className="manual-review-link" onClick={() => setManualMode((value) => !value)}>
                {manualMode ? 'Hide manual MCQ entry' : 'AI unavailable? Enter questions manually'}
              </button>
            )}
            {manualMode && (
              <div className="manual-mcq-panel">
                <p className="modal-intro">Manual fallback: write one question, one private correct answer and three similarly-sized wrong choices for each clue.</p>
                {manualQuestions.map((entry, index) => (
                  <article className="verification-question-card" key={`manual-mcq-${index}`}>
                    <div className="verification-question-top"><b>MANUAL QUESTION {index + 1}</b>
                      {manualQuestions.length > 4 && <button type="button" className="remove-photo" onClick={() => removeManualQuestion(index)}>Remove</button>}
                    </div>
                    <label className="field-label">Question<input value={entry.question} onChange={(event) => updateManualQuestion(index, 'question', event.target.value)} maxLength={240} /></label>
                    <label className="field-label">Correct answer (private)<input value={entry.answer} onChange={(event) => updateManualQuestion(index, 'answer', event.target.value)} maxLength={180} /></label>
                    {entry.wrong.map((wrong, wrongIndex) => (
                      <label className="field-label" key={wrongIndex}>Wrong option {wrongIndex + 1}<input value={wrong} onChange={(event) => updateManualWrong(index, wrongIndex, event.target.value)} maxLength={180} /></label>
                    ))}
                  </article>
                ))}
                <div className="private-clue-actions">
                  <button type="button" className="button button-outline" onClick={addManualQuestion} disabled={manualQuestions.length >= 8}>+ Add question</button>
                  <button type="button" className="button button-primary" onClick={makeManualQuestionsReady}>Use manual MCQs</button>
                </div>
              </div>
            )}
          </div>
        )}

        {type === 'lost' && error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
          <button className="button button-primary" type="submit" disabled={busy || (type === 'found' && generatedQuestions.length < 4)}>{busy ? 'Publishing…' : 'Publish report'} <ArrowRight size={17} /></button>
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
  const [identityItem, setIdentityItem] = useState(null);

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
    if (answers.some((answer) => !String(answer || '').trim())) {
      setError('Please choose one answer for every question.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await submitClaimAnswers(claim.id, answers);
      if (response.status === 'retry_allowed' && Number(response.attemptsRemaining) > 0) {
        setAttemptsRemaining(Number(response.attemptsRemaining));
        setSafeFeedback(response.safeMessage || 'Some answers did not match. You may try again or request manual review.');
        setAnswers((previous) => previous.map(() => ''));
      } else if (response.status === 'awaiting_claimant_confirmation') {
        // The RPC checks that every MCQ answer is correct before returning this photo.
        const protectedItem = await getHandoverItem(claim.id);
        setIdentityItem(protectedItem);
        setSafeFeedback('All answers passed. Review the private item photo and confirm honestly.');
        onSubmitted?.();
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

  async function confirmIdentity(isMine) {
    setSubmitting(true);
    setError('');
    try {
      const response = await confirmClaimIdentity(claim.id, isMine);
      setIdentityItem(null);
      setResult(response);
      onSubmitted?.();
    } catch (err) {
      setError(err?.message || 'Your confirmation could not be saved.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell onClose={onClose} wide>
      {identityItem ? (
        <div className="claim-identity-step">
          <p className="eyebrow">FINAL OWNERSHIP CHECK</p>
          <h2>Is this genuinely your item?</h2>
          {identityItem.imageURL ? (
            <img className="detail-photo claim-reveal-photo" src={identityItem.imageURL} alt="Private photo revealed after passing ownership questions" />
          ) : (
            <div className="empty-state compact-empty"><span className="empty-icon"><ShieldCheck size={24} /></span><h3>No photo was provided</h3><p>You can still confirm based on the private details you answered.</p></div>
          )}
          <p className="modal-intro"><b>{identityItem.title || report.title}</b> · {identityItem.category || report.category}</p>
          <div className="claim-honesty-note"><ShieldCheck size={18} /><span><b>Your honesty is your pride.</b><br />Claim only if this item truly belongs to you. The finder will still make the final handover decision.</span></div>
          {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
          <div className="modal-actions claim-identity-actions">
            <button className="button button-quiet" type="button" disabled={submitting} onClick={() => confirmIdentity(false)}>No, this isn't mine</button>
            <button className="button button-primary" type="button" disabled={submitting} onClick={() => confirmIdentity(true)}>{submitting ? 'Sending…' : 'Yes, this is mine'} <CheckCircle2 size={17} /></button>
          </div>
        </div>
      ) : result ? (
        <div className="claim-success">
          <span className="success-icon"><CheckCircle2 size={28} /></span>
          <p className="eyebrow">CLAIM UPDATE</p>
          <h2>{result.status === 'claimant_declined' ? 'Thanks for being honest.' : 'One step closer to home.'}</h2>
          <p>{result.safeMessage || 'Your response has been sent. The finder will review the claim before any handover.'}</p>
          <div className="status-rail">
            <span className="status-done"><Check size={14} /> Verification complete</span>
            <span className="status-current">{result.status === 'manual_review_requested' ? 'Manual review' : result.status === 'claimant_declined' ? 'Claim withdrawn' : 'Finder review'}</span>
            <span>Safe handover</span>
          </div>
          <div className="privacy-note"><ShieldCheck size={16} /> Passing the questions does not release the item. The finder makes the final decision.</div>
          <button className="button button-primary button-full" onClick={onClose}>Done <Check size={16} /></button>
        </div>
      ) : (
        <>
          <div className="claim-modal-header">
            <span className="claim-shield"><ShieldCheck size={20} /></span>
            <div><p className="eyebrow">SECURE OWNERSHIP CHECK</p><h2>Let’s make sure it’s yours.</h2></div>
          </div>
          <p className="modal-intro">You’re claiming <b>{report.title}</b>. Choose the best answer for each question. You have {attemptsRemaining} attempts remaining.</p>
          {busy ? <div className="loading-state"><span className="spinner" />Preparing your questions securely…</div> : !claim ? (
            <p className="form-error"><CircleAlert size={15} />{error || 'Could not prepare the claim.'}</p>
          ) : (
            <>
              {showIntro && (
                <div className="claim-explainer">
                  <Info size={17} />
                  <div><b>Before you begin</b><p>Your responses are private. Correct answers and individual results are never revealed to other claimants.</p></div>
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
                            <label className={`mcq-option ${answers[index] === option.id ? 'selected' : ''}`} key={option.id}>
                              <input type="radio" name={`claim-${claim.id}-question-${index}`} value={option.id} checked={answers[index] === option.id} onChange={() => setAnswers((previous) => previous.map((value, currentIndex) => currentIndex === index ? option.id : value))} />
                              <span className="mcq-letter">{String.fromCharCode(65 + optionIndex)}</span>
                              <span className="mcq-option-text">{option.text}</span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <p className="form-error">This report uses an older verification format. Please request manual review.</p>
                      )}
                    </div>
                  );
                })}
                {safeFeedback && <p className="safe-feedback"><Info size={15} />{safeFeedback}</p>}
                {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
                <div className="privacy-note"><LockKeyhole size={15} /> Your answers are private. Passing all questions reveals the item photo for your honesty check, not automatic approval.</div>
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
                    <button type="submit" className="button button-primary" disabled={submitting}>{submitting ? 'Checking…' : 'Submit answers'} <ArrowRight size={17} /></button>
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
  const [decisionNotice, setDecisionNotice] = useState(null);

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
      const result = await reviewClaimAction(claimId, decision);
      await refresh();
      onUpdated?.();
      setDecisionNotice({
        claimId,
        decision,
        message: decision === 'approve'
          ? 'The claim is approved. The claimant has been notified. You can now begin the mutual contact-sharing step.'
          : 'The claim is declined. The claimant has been notified.',
      });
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
      <p className="modal-intro">Review the evidence and the claimant's confirmation. Passing the MCQs does not release the item.</p>
      {busy ? <div className="loading-state"><span className="spinner" />Loading claim requests…</div> : claims.length === 0 ? (
        <div className="empty-state compact-empty"><span className="empty-icon"><HeartHandshake size={24} /></span><h3>No claims to review yet</h3><p>Claims will appear after someone starts the secure verification process.</p></div>
      ) : (
        <div className="review-list">
          {claims.map((claim) => {
            const canDecide = claim.status === 'awaiting_owner_review' || claim.status === 'manual_review_requested';
            return (
              <article className="review-evidence-card" key={claim.id}>
                <div className="review-evidence-head">
                  <div className="review-avatar">{(claim.claimantName || 'M').slice(0, 1).toUpperCase()}</div>
                  <div className="review-info"><b>{claim.claimantName || 'FoundIt member'}</b><span>{String(claim.status || 'submitted').replaceAll('_', ' ')}</span></div>
                  {claim.status === 'approved' && <button className="button button-quiet button-small" onClick={() => onViewContact?.(claim.id)}>Open handover</button>}
                </div>
                <div className="review-score-grid">
                  <div><strong>{claim.correctCount ?? 0}/{claim.totalQuestions ?? 0}</strong><span>Latest correct</span></div>
                  <div><strong>{claim.wrongCount ?? 0}</strong><span>Latest wrong</span></div>
                  <div><strong>{claim.attemptsUsed ?? 0}/3</strong><span>Attempts used</span></div>
                </div>
                {Number(claim.totalQuestions || 0) === 0 && <p className="review-history-note">No score was stored for this older claim attempt.</p>}
                {claim.claimantDecision === 'confirmed' && <p className="safe-feedback"><CheckCircle2 size={15} /> Claimant confirmed: “This is my item.”</p>}
                {claim.claimantDecision === 'declined' && <p className="review-history-note">Claimant said the item was not theirs.</p>}
                {claim.status === 'awaiting_claimant_confirmation' && <p className="review-history-note">Waiting for the claimant to review the revealed photo and confirm honestly.</p>}
                {Array.isArray(claim.attemptHistory) && claim.attemptHistory.length > 0 && (
                  <details className="attempt-history">
                    <summary>View attempt history</summary>
                    {claim.attemptHistory.map((attempt) => (
                      <div className="attempt-history-row" key={attempt.attemptNumber}>
                        <span>Attempt {attempt.attemptNumber}</span>
                        <b>{attempt.totalQuestions ? `${attempt.correctCount}/${attempt.totalQuestions} correct · ${attempt.wrongCount} wrong` : attempt.result}</b>
                      </div>
                    ))}
                  </details>
                )}
                {canDecide && (
                  <div className="review-actions">
                    <button className="button button-quiet button-small" disabled={Boolean(acting)} onClick={() => decide(claim.id, 'reject')}>Decline</button>
                    <button className="button button-primary button-small" disabled={Boolean(acting)} onClick={() => decide(claim.id, 'approve')}>{acting === claim.id ? 'Saving…' : claim.status === 'manual_review_requested' ? 'Approve after manual review' : 'Approve handover'}</button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
      {decisionNotice && (
        <div className="finder-decision-backdrop" role="presentation">
          <section className="finder-decision-popup" role="alertdialog" aria-modal="true">
            <CheckCircle2 size={28} />
            <h3>{decisionNotice.decision === 'approve' ? 'Claim approved' : 'Claim declined'}</h3>
            <p>{decisionNotice.message}</p>
            {decisionNotice.decision === 'approve' ? (
              <button className="button button-primary button-full" type="button" onClick={() => {
                const claimId = decisionNotice.claimId;
                setDecisionNotice(null);
                onViewContact?.(claimId);
              }}>Continue to contact exchange</button>
            ) : (
              <button className="button button-primary button-full" type="button" onClick={() => setDecisionNotice(null)}>Okay</button>
            )}
          </section>
        </div>
      )}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div>
    </ModalShell>
  );
}

export function LeadsModal({ report, onClose, onOpenHandover }) {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingLead, setActingLead] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      setLeads(await getLeadsForReport(report.id));
    } catch (err) {
      setError(err?.message || 'Could not load messages.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, [report.id]);

  async function decide(leadId, decision) {
    setActingLead(leadId);
    setError('');
    setNotice('');
    try {
      await respondToLostLead(leadId, decision);
      if (decision === 'accept') {
        onOpenHandover?.(leadId);
      } else {
        setNotice('Your decision was saved. The sender has been notified.');
        await refresh();
      }
    } catch (err) {
      setError(err?.message || 'Could not save your decision.');
    } finally {
      setActingLead('');
    }
  }

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">MESSAGES FROM THE COMMUNITY</p>
      <h2>Information about your lost item</h2>
      <p className="modal-intro">Review each message. Accept only messages that may genuinely help locate or return your item: <b>{report.title}</b>.</p>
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
            <article className="review-evidence-card" key={lead.id}>
              <div className="review-evidence-head">
                <div className="review-avatar"><HeartHandshake size={18} /></div>
                <div className="review-info">
                  <b>Community member</b>
                  <span>{new Date(lead.createdAt || Date.now()).toLocaleString()}</span>
                </div>
                {lead.decision === 'accepted' && <span className="status-current">Connection accepted</span>}
                {lead.decision === 'declined' && <span className="status-current">Declined</span>}
              </div>
              <p className="lead-message-text">{lead.message}</p>
              {!lead.decision ? (
                <div className="review-actions">
                  <button className="button button-quiet button-small" type="button" disabled={Boolean(actingLead)} onClick={() => decide(lead.id, 'decline')}>Decline message</button>
                  <button className="button button-primary button-small" type="button" disabled={Boolean(actingLead)} onClick={() => decide(lead.id, 'accept')}>
                    {actingLead === lead.id ? 'Saving…' : 'Accept & exchange contact'}
                  </button>
                </div>
              ) : lead.decision === 'accepted' && lead.status !== 'completed' ? (
                <button className="button button-primary button-small" type="button" onClick={() => onOpenHandover?.(lead.id)}>Open contact & return progress</button>
              ) : lead.status === 'completed' ? (
                <p className="safe-feedback"><CheckCircle2 size={15} /> Return confirmed by both people.</p>
              ) : null}
            </article>
          ))}
        </div>
      )}
      {notice && <p className="safe-feedback"><CheckCircle2 size={15} />{notice}</p>}
      {error && !loading && <p className="form-error"><CircleAlert size={15} />{error}</p>}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div>
    </ModalShell>
  );
}

export function LeadHandoverModal({ leadId, onClose, onManageContact }) {
  const [contact, setContact] = useState(null);
  const [handover, setHandover] = useState(null);
  const [settings, setSettings] = useState({ phone: '', phone_share_enabled: false });
  const [busy, setBusy] = useState(true);
  const [consentBusy, setConsentBusy] = useState(false);
  const [progressBusy, setProgressBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    const [contactData, statusData, settingsData] = await Promise.all([
      getLostLeadHandoverContact(leadId),
      getLostLeadHandoverStatus(leadId),
      getMyContactSettings(),
    ]);
    setContact(contactData);
    setHandover(statusData);
    setSettings(settingsData || { phone: '', phone_share_enabled: false });
    setReviewSubmitted(Boolean(statusData?.myReviewSubmitted));
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await refresh();
        if (active) setError('');
      } catch (err) {
        if (active) setError(err?.message || 'Could not load this lost-item connection.');
      } finally {
        if (active) setBusy(false);
      }
    }
    load();
    const unsubscribe = subscribeToLostLeadHandover(leadId, () => {
      load();
    });
    return () => { active = false; unsubscribe?.(); };
  }, [leadId]);

  async function giveConsent(consent) {
    setConsentBusy(true);
    setError('');
    setNotice('');
    try {
      await setLostLeadContactConsent(leadId, consent);
      await refresh();
      setNotice(consent
        ? 'Your consent is saved. The other person must also agree before either number appears.'
        : 'Contact-sharing consent withdrawn. Both numbers are hidden again.');
    } catch (err) {
      setError(err?.message || 'Could not save contact-sharing consent.');
    } finally {
      setConsentBusy(false);
    }
  }

  async function updateProgress(progress) {
    setProgressBusy(true);
    setError('');
    setNotice('');
    try {
      await updateLostLeadHandoverProgress(leadId, progress);
      await refresh();
      setNotice('Your progress update was shared with the other person.');
    } catch (err) {
      setError(err?.message || 'Could not update progress.');
    } finally {
      setProgressBusy(false);
    }
  }

  async function confirmReturn() {
    setConfirming(true);
    setError('');
    setNotice('');
    try {
      const result = await confirmLostLeadHandover(leadId);
      await refresh();
      setNotice(result.status === 'completed'
        ? 'Both people confirmed the return. Please leave your verified review.'
        : 'Your confirmation is saved. The other person must confirm the physical return too.');
    } catch (err) {
      setError(err?.message || 'Could not confirm the return.');
    } finally {
      setConfirming(false);
    }
  }

  async function leaveReview(event) {
    event.preventDefault();
    setReviewBusy(true);
    setError('');
    try {
      await submitLostLeadReview(leadId, rating, reviewText);
      setReviewSubmitted(true);
      setNotice('Thank you. Your verified review has been saved.');
    } catch (err) {
      setError(err?.message || 'Could not submit your review.');
    } finally {
      setReviewBusy(false);
    }
  }

  const bothConsented = Boolean(handover?.bothContactConsented);
  const myConsent = Boolean(handover?.myConsent);
  const contactsReady = bothConsented && Boolean(contact?.available);
  const progressLabel = (value) => ({
    not_started: 'Not updated yet',
    arranging: 'Arranging collection',
    meeting_scheduled: 'Meeting arranged',
    unable_to_connect: 'Unable to connect',
  })[value] || 'Not updated yet';

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">LOST-ITEM CONNECTION</p>
      <h2>{handover?.itemTitle ? `Information about ${handover.itemTitle}` : 'Connect about your lost item'}</h2>
      <p className="modal-intro">The lost-item owner accepted this information message. Both people must consent for this connection before phone numbers are shown.</p>
      {busy ? <div className="loading-state"><span className="spinner" />Loading secure contact exchange…</div> : error && !handover ? (
        <p className="form-error"><CircleAlert size={15} />{error}</p>
      ) : (
        <div className="contact-result handover-flow">
          <section className="handover-consent-panel">
            <h3>Contact-sharing consent</h3>
            <div className="handover-confirm-status">
              <span className={handover?.ownerContactConsented ? 'is-confirmed' : ''}>{handover?.ownerContactConsented ? '✓' : '○'} Lost-item owner agreed</span>
              <span className={handover?.informantContactConsented ? 'is-confirmed' : ''}>{handover?.informantContactConsented ? '✓' : '○'} Information sender agreed</span>
            </div>
            {!bothConsented && (
              <>
                {settings?.phone && settings?.phone_share_enabled ? (
                  <p className="modal-intro">Your saved number is ready. Agree below to share it for this connection only.</p>
                ) : (
                  <div className="contact-settings-needed">
                    <p className="modal-intro">First save your phone number and enable contact sharing in FoundIt Contact Settings.</p>
                    <button className="button button-outline button-full" type="button" onClick={onManageContact}>Open contact settings</button>
                  </div>
                )}
                <button className="button button-primary button-full" type="button" onClick={() => giveConsent(true)} disabled={consentBusy || !settings?.phone || !settings?.phone_share_enabled}>
                  {consentBusy ? 'Saving consent…' : 'I agree to share my number for this connection'}
                </button>
              </>
            )}
            {myConsent && !bothConsented && (
              <button className="button button-quiet button-small" type="button" onClick={() => giveConsent(false)} disabled={consentBusy}>Withdraw my consent</button>
            )}
            {!bothConsented && <p className="handover-wait-note">{myConsent ? 'Your consent is saved. Waiting for the other person. Both numbers remain hidden.' : 'Your number remains hidden until both people consent.'}</p>}
          </section>

          {bothConsented && !contact?.available && (
            <div className="contact-settings-needed">
              <p className="modal-intro">{contact?.message || 'Both people must keep a saved phone number and sharing enabled.'}</p>
              <button className="button button-outline button-full" type="button" onClick={onManageContact}>Check contact settings</button>
            </div>
          )}

          {contactsReady && (
            <section className="handover-phone-panel">
              <div className="safe-feedback"><CheckCircle2 size={16} />Both people consented. Contact exchange is ready.</div>
              <div className="handover-phone"><b>{contact.name}</b><a className="button button-primary button-full" href={`tel:${contact.phone}`}>{contact.phone}</a></div>
            </section>
          )}

          {contactsReady && handover?.status === 'pending' && (
            <section className="handover-progress-panel">
              <h3>How is the return progressing?</h3>
              <p className="modal-intro">Share an update. This does not mark the item returned.</p>
              <div className="handover-progress-status">
                <p><b>Your update:</b> {progressLabel(handover.myProgress)}</p>
                <p><b>Other person:</b> {progressLabel(handover.otherProgress)}</p>
              </div>
              <div className="handover-progress-actions">
                <button className="button button-outline button-small" type="button" disabled={progressBusy} onClick={() => updateProgress('arranging')}>Arranging collection</button>
                <button className="button button-outline button-small" type="button" disabled={progressBusy} onClick={() => updateProgress('meeting_scheduled')}>Meeting arranged</button>
                <button className="button button-quiet button-small" type="button" disabled={progressBusy} onClick={() => updateProgress('unable_to_connect')}>Unable to connect</button>
              </div>
            </section>
          )}

          {contactsReady && handover && (
            <section className="handover-confirm-panel">
              <h3>Confirm the physical return</h3>
              <p className="modal-intro">Only confirm after the item has physically been returned. The other person must also confirm.</p>
              <div className="handover-confirm-status">
                <span className={handover.ownerConfirmed ? 'is-confirmed' : ''}>{handover.ownerConfirmed ? '✓' : '○'} Lost-item owner confirmed</span>
                <span className={handover.informantConfirmed ? 'is-confirmed' : ''}>{handover.informantConfirmed ? '✓' : '○'} Information sender confirmed</span>
              </div>
              {handover.status === 'completed' ? (
                <div className="safe-feedback"><CheckCircle2 size={16} />Both people confirmed the item return.</div>
              ) : (
                <button type="button" className="button button-primary button-full" onClick={confirmReturn} disabled={confirming || handover.myConfirmed}>
                  {confirming ? 'Saving confirmation…' : handover.myConfirmed ? 'Your confirmation is saved' : 'I confirm the item was physically returned'}
                </button>
              )}
            </section>
          )}

          {handover?.status === 'completed' && (
            <section className="handover-review-panel">
              <h3>How was your FoundIt experience?</h3>
              {reviewSubmitted ? <p className="safe-feedback"><CheckCircle2 size={16} />Your verified review has been submitted.</p> : (
                <form className="form-stack" onSubmit={leaveReview}>
                  <label className="field-label">Your rating
                    <select value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                      <option value={5}>5 — Excellent</option><option value={4}>4 — Good</option><option value={3}>3 — Okay</option><option value={2}>2 — Poor</option><option value={1}>1 — Very poor</option>
                    </select>
                  </label>
                  <label className="field-label">Review (optional)
                    <textarea rows="3" maxLength={500} value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="Describe your experience…" />
                  </label>
                  <button className="button button-primary button-full" type="submit" disabled={reviewBusy}>{reviewBusy ? 'Submitting…' : 'Submit verified review'}</button>
                </form>
              )}
            </section>
          )}
        </div>
      )}
      {notice && <p className="safe-feedback"><CheckCircle2 size={15} />{notice}</p>}
      {error && handover && <p className="form-error"><CircleAlert size={15} />{error}</p>}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div>
    </ModalShell>
  );
}

export function PasswordResetModal({ onClose }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
          <label className="field-label">New password
            <span className="password-field-with-toggle">
              <input type={showPassword ? 'text' : 'password'} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
              <button className="password-visibility-toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide new password' : 'Show new password'} aria-pressed={showPassword}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>
          <label className="field-label">Confirm new password
            <span className="password-field-with-toggle">
              <input type={showConfirmPassword ? 'text' : 'password'} minLength={8} required value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" />
              <button className="password-visibility-toggle" type="button" onClick={() => setShowConfirmPassword((value) => !value)} aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'} aria-pressed={showConfirmPassword}>
                {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>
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

export function HandoverContactModal({ claimId, onClose, onManageContact }) {
  const [contact, setContact] = useState(null);
  const [handover, setHandover] = useState(null);
  const [settings, setSettings] = useState({ phone: '', phone_share_enabled: false });
  const [busy, setBusy] = useState(true);
  const [consentBusy, setConsentBusy] = useState(false);
  const [progressBusy, setProgressBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    const [contactData, statusData, settingsData] = await Promise.all([
      getHandoverContact(claimId),
      getHandoverStatus(claimId),
      getMyContactSettings(),
    ]);
    setContact(contactData);
    setHandover(statusData);
    setSettings(settingsData || { phone: '', phone_share_enabled: false });
  }

  useEffect(() => {
    let active = true;
    async function loadHandover() {
      try {
        const [contactData, statusData, settingsData] = await Promise.all([
          getHandoverContact(claimId),
          getHandoverStatus(claimId),
          getMyContactSettings(),
        ]);
        if (active) {
          setContact(contactData);
          setHandover(statusData);
          setSettings(settingsData || { phone: '', phone_share_enabled: false });
          setError('');
        }
      } catch (err) {
        if (active) setError(err?.message || 'Could not load handover details.');
      } finally {
        if (active) setBusy(false);
      }
    }
    loadHandover();
    const unsubscribe = subscribeToHandover(claimId, () => {
      loadHandover();
    });
    return () => { active = false; unsubscribe?.(); };
  }, [claimId]);

  const myConsent = handover?.isFinder
    ? Boolean(handover?.finderContactConsented)
    : Boolean(handover?.claimantContactConsented);
  const bothConsented = Boolean(handover?.bothContactConsented);
  const contactsReady = bothConsented && Boolean(contact?.available);

  async function giveConsent() {
    setConsentBusy(true);
    setError('');
    setNotice('');
    try {
      await setHandoverContactConsent(claimId, true);
      await refresh();
      setNotice('Your consent is saved. Contact details will appear only after the other participant also agrees.');
    } catch (err) {
      setError(err?.message || 'Your contact-sharing consent could not be saved.');
    } finally {
      setConsentBusy(false);
    }
  }

  async function withdrawConsent() {
    setConsentBusy(true);
    setError('');
    setNotice('');
    try {
      await setHandoverContactConsent(claimId, false);
      await refresh();
      setNotice('Your consent has been withdrawn. Phone details are hidden again.');
    } catch (err) {
      setError(err?.message || 'Your consent could not be withdrawn.');
    } finally {
      setConsentBusy(false);
    }
  }

  async function updateProgress(progress) {
    setProgressBusy(true);
    setError('');
    setNotice('');
    try {
      await updateHandoverProgress(claimId, progress);
      await refresh();
      setNotice('Your handover update was shared with the other participant.');
    } catch (err) {
      setError(err?.message || 'Could not update handover progress.');
    } finally {
      setProgressBusy(false);
    }
  }

  async function confirmPhysicalHandover() {
    setConfirming(true);
    setError('');
    setNotice('');
    try {
      const result = await confirmHandover(claimId);
      await refresh();
      setNotice(result.status === 'completed'
        ? 'Both people confirmed. The item is now marked returned. Please leave your verified review.'
        : 'Your confirmation is saved. The other participant must confirm actual receipt too.');
    } catch (err) {
      setError(err?.message || 'Could not confirm the handover.');
    } finally {
      setConfirming(false);
    }
  }

  async function leaveReview(event) {
    event.preventDefault();
    setReviewBusy(true);
    setError('');
    setNotice('');
    try {
      await submitFounditReview(claimId, rating, reviewText);
      setReviewSubmitted(true);
      setNotice('Thank you. Your verified review has been published.');
    } catch (err) {
      const message = err?.message || '';
      setError(message.toLowerCase().includes('duplicate') || message.toLowerCase().includes('unique')
        ? 'You have already reviewed this handover.'
        : message || 'Could not submit your review.');
    } finally {
      setReviewBusy(false);
    }
  }

  function progressLabel(value) {
    return ({
      not_started: 'Not updated yet',
      arranging: 'Arranging collection',
      meeting_scheduled: 'Meeting arranged',
      unable_to_connect: 'Unable to connect',
      returned: 'Marked as returned',
    })[value] || 'Not updated yet';
  }

  return (
    <ModalShell onClose={onClose} wide>
      <p className="eyebrow">APPROVED HANDOVER</p>
      <h2>Complete the safe contact exchange.</h2>
      <p className="modal-intro">Both people must give consent for this specific handover. Neither phone number is shown before both agree.</p>
      {busy ? <div className="loading-state"><span className="spinner" />Checking handover permissions…</div> : error && !contact ? (
        <p className="form-error"><CircleAlert size={15} />{error}</p>
      ) : (
        <div className="contact-result handover-flow">
          <p className="handover-item-note">Your approved item handover is ready. The private photo is kept in the ownership-check step and is not repeated here.</p>

          <section className="handover-consent-panel">
            <h3>Contact-sharing consent</h3>
            <div className="handover-confirm-status">
              <span className={handover?.finderContactConsented ? 'is-confirmed' : ''}>{handover?.finderContactConsented ? '✓' : '○'} Finder agreed</span>
              <span className={handover?.claimantContactConsented ? 'is-confirmed' : ''}>{handover?.claimantContactConsented ? '✓' : '○'} Claimant agreed</span>
            </div>
            {!myConsent && (
              <>
                {settings?.phone && settings?.phone_share_enabled ? (
                  <p className="modal-intro">Your saved number is ready. Agree below to share it with this participant for this handover only.</p>
                ) : (
                  <div className="contact-settings-needed">
                    <p className="modal-intro">First save your phone number and enable contact sharing in FoundIt contact settings.</p>
                    <button className="button button-outline button-full" type="button" onClick={onManageContact}>Open contact settings</button>
                  </div>
                )}
                <button className="button button-primary button-full" type="button" onClick={giveConsent} disabled={consentBusy || !settings?.phone || !settings?.phone_share_enabled}>
                  {consentBusy ? 'Saving consent…' : 'I agree to share my number for this handover'}
                </button>
              </>
            )}
            {myConsent && handover?.status === 'pending' && (
              <button className="button button-quiet button-small" type="button" onClick={withdrawConsent} disabled={consentBusy}>
                Withdraw my contact-sharing consent
              </button>
            )}
            {!bothConsented && <p className="handover-wait-note">{myConsent ? 'Your consent is saved. Waiting for the other person. Your number remains hidden.' : 'Your number remains hidden until both people consent.'}</p>}
          </section>

          {bothConsented && !contact?.available && (
            <div className="contact-settings-needed">
              <p className="modal-intro">{contact?.message || 'Both people need to keep a saved phone number and contact sharing enabled.'}</p>
              <button className="button button-outline button-full" type="button" onClick={onManageContact}>Check contact settings</button>
            </div>
          )}

          {contactsReady && contact?.available && (
            <section className="handover-phone-panel">
              <div className="safe-feedback"><CheckCircle2 size={16} />Both people consented. Contact exchange is ready.</div>
              <div className="handover-phone"><b>{contact.name}</b><a className="button button-primary button-full" href={`tel:${contact.phone}`}>{contact.phone}</a></div>
            </section>
          )}

          {contactsReady && handover?.status === 'pending' && (
            <section className="handover-progress-panel">
              <h3>How is the handover progressing?</h3>
              <p className="modal-intro">Share a quick update. This does not mark the item as returned.</p>
              <div className="handover-progress-status">
                <p><b>Your update:</b> {progressLabel(handover.myProgress)}</p>
                <p><b>Other participant:</b> {progressLabel(handover.otherProgress)}</p>
              </div>
              <div className="handover-progress-actions">
                <button className="button button-outline button-small" type="button" disabled={progressBusy} onClick={() => updateProgress('arranging')}>Arranging collection</button>
                <button className="button button-outline button-small" type="button" disabled={progressBusy} onClick={() => updateProgress('meeting_scheduled')}>Meeting arranged</button>
                <button className="button button-quiet button-small" type="button" disabled={progressBusy} onClick={() => updateProgress('unable_to_connect')}>Unable to connect</button>
              </div>
            </section>
          )}

          {contactsReady && handover && (
            <section className="handover-confirm-panel">
              <h3>Confirm the actual return</h3>
              <p className="modal-intro">Only confirm after the physical item has changed hands. The other person must confirm their side too.</p>
              <div className="handover-confirm-status">
                <span className={handover.finderConfirmed ? 'is-confirmed' : ''}>{handover.finderConfirmed ? '✓' : '○'} Finder confirmed</span>
                <span className={handover.claimantConfirmed ? 'is-confirmed' : ''}>{handover.claimantConfirmed ? '✓' : '○'} Claimant confirmed</span>
              </div>
              {handover.status === 'completed' ? (
                <div className="safe-feedback"><CheckCircle2 size={16} />Handover completed. The item is marked returned.</div>
              ) : (
                <button type="button" className="button button-primary button-full" onClick={confirmPhysicalHandover} disabled={confirming || (handover.isFinder ? handover.finderConfirmed : handover.claimantConfirmed)}>
                  {confirming ? 'Saving confirmation…' : (handover.isFinder ? handover.finderConfirmed : handover.claimantConfirmed) ? 'Your confirmation is saved' : 'I confirm the item has physically changed hands'}
                </button>
              )}
            </section>
          )}

          {handover?.status === 'completed' && (
            <section className="handover-review-panel">
              <h3>How was your FoundIt experience?</h3>
              {reviewSubmitted ? <p className="safe-feedback"><CheckCircle2 size={16} />Your verified review has been submitted.</p> : (
                <form className="form-stack" onSubmit={leaveReview}>
                  <label className="field-label">Your rating
                    <select value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                      <option value={5}>5 — Excellent</option>
                      <option value={4}>4 — Good</option>
                      <option value={3}>3 — Okay</option>
                      <option value={2}>2 — Poor</option>
                      <option value={1}>1 — Very poor</option>
                    </select>
                  </label>
                  <label className="field-label">Review (optional)
                    <textarea rows="3" maxLength={500} value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="Describe your FoundIt handover experience…" />
                  </label>
                  <button className="button button-primary button-full" type="submit" disabled={reviewBusy}>{reviewBusy ? 'Submitting…' : 'Submit verified review'}</button>
                </form>
              )}
            </section>
          )}
        </div>
      )}
      {notice && <p className="safe-feedback"><CheckCircle2 size={15} />{notice}</p>}
      {error && contact && <p className="form-error"><CircleAlert size={15} />{error}</p>}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div>
    </ModalShell>
  );
}
