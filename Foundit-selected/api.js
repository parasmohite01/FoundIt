import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey)
    : null;
// Frontend demo data only. Connect your backend here later.
const REPORTS_KEY = 'foundit_reports';
const CLAIMS_KEY = 'foundit_claims';
const LEADS_KEY = 'foundit_leads';
const USER_KEY = 'foundit_user';
const PRIVATE_KEY = 'foundit_private_clues_demo';

const sampleReports = [
  {
    id: 'item-1', type: 'found', title: 'Navy everyday backpack', category: 'Bags',
    description: 'A medium-sized navy backpack was found near the main reading area. The owner can verify a few details before collection.',
    location: 'Main library · Reading hall', dateFound: '2026-12-11', createdAt: '2026-12-11T10:20:00.000Z',
    status: 'open', ownerId: 'demo-user', ownerName: 'Aarav M.', emoji: '🎒', tone: 'blue',
  },
  {
    id: 'item-2', type: 'found', title: 'Black leather wallet', category: 'Wallets',
    description: 'A black wallet was handed in at the student help desk. A verified owner can arrange a safe handover.',
    location: 'Student centre · Help desk', dateFound: '2026-12-10', createdAt: '2026-12-10T14:05:00.000Z',
    status: 'open', ownerId: 'demo-user-2', ownerName: 'Meera S.', emoji: '👛', tone: 'amber',
  },
  {
    id: 'item-3', type: 'lost', title: 'Silver smartwatch', category: 'Electronics',
    description: 'Lost a silver smartwatch with a dark strap. It may have been left around the sports complex.',
    location: 'Sports complex · Indoor court', dateFound: '2026-12-09', createdAt: '2026-12-09T08:40:00.000Z',
    status: 'open', ownerId: 'demo-user-3', ownerName: 'Rohan K.', emoji: '⌚', tone: 'violet',
  },
  {
    id: 'item-4', type: 'found', title: 'Set of house keys', category: 'Keys',
    description: 'A small keyring with several keys was found on the path near the east entrance.',
    location: 'East entrance · Garden path', dateFound: '2026-12-08', createdAt: '2026-12-08T16:15:00.000Z',
    status: 'open', ownerId: 'demo-user-4', ownerName: 'Isha P.', emoji: '🔑', tone: 'mint',
  },
  {
    id: 'item-5', type: 'lost', title: 'Brown notebook', category: 'Personal items',
    description: 'A brown spiral notebook with class notes inside. Last seen in the common study lounge.',
    location: 'Common study lounge', dateFound: '2026-12-08', createdAt: '2026-12-08T11:10:00.000Z',
    status: 'open', ownerId: 'demo-user-5', ownerName: 'Kabir D.', emoji: '📓', tone: 'rose',
  },
  {
    id: 'item-6', type: 'found', title: 'Wireless earbuds case', category: 'Electronics',
    description: 'A small white earbuds case was found near the cafeteria seating area.',
    location: 'Cafeteria · Outdoor seating', dateFound: '2026-12-07', createdAt: '2026-12-07T13:30:00.000Z',
    status: 'open', ownerId: 'demo-user-6', ownerName: 'Dev N.', emoji: '🎧', tone: 'sky',
  },
];

const questionTemplates = {
  Bags: ['Describe a detail on the bag that is not shown in the public report.', 'What was kept in one of its pockets?', 'Describe a mark, keychain, or accessory attached to it.'],
  Wallets: ['Describe a distinctive feature on the wallet.', 'What colour or pattern is on the inside?', 'Name one non-public item or detail that was inside it.'],
  Electronics: ['Describe a unique mark, setting, or accessory associated with the device.', 'What detail would help distinguish it from the same model?', 'Describe an item or feature that was paired with it.'],
  Keys: ['How many keys or key-like pieces were on the ring?', 'Describe the keyring or any attached accessory.', 'What distinctive mark or detail is on one of the keys?'],
  default: ['Describe one distinctive feature that is not visible in the public report.', 'What is one private detail about this item?', 'Was anything attached to or stored with the item? Describe it.'],
};

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Keep the demo usable if storage is full. */ }
}
function now() { return new Date().toISOString(); }
function readFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}


function toFoundItUser(authUser) {
  if (!authUser) return null;

  return {
    uid: authUser.id,
    email: authUser.email,
    displayName:
      authUser.user_metadata?.full_name ||
      authUser.email?.split('@')[0] ||
      'FoundIt member',
    isDemo: false,
  };
}

export function subscribeToAuth(callback) {
  if (!supabase) {
    callback(null);
    return () => {};
  }

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(toFoundItUser(session?.user || null));
  });

  return () => subscription.unsubscribe();
}

export async function signInUser({
  email,
  password,
  name,
  createAccount,
}) {
  if (!supabase) {
    throw new Error('Supabase connection is missing. Please check configuration.');
  }

  if (createAccount) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name?.trim() || '',
        },
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) throw error;

    if (!data.session) {
      throw new Error(
        'Account created! Please check your email and confirm your account. Then return and sign in.'
      );
    }

    return toFoundItUser(data.user);
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;

  return toFoundItUser(data.user);
}

export async function signOutUser() {
  if (!supabase) {
    throw new Error('Supabase connection is missing.');
  }

  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}


export async function getReports() {
  return read(REPORTS_KEY, sampleReports);
}

export async function createReport({ user, values, photo }) {
  const imageURL = await readFile(photo);
  const report = {
    id: `item-${Date.now()}`,
    type: values.type,
    title: values.title.trim(),
    category: values.category,
    description: values.description.trim(),
    location: values.location.trim(),
    dateFound: values.dateFound,
    imageURL,
    status: 'open',
    ownerId: user.uid,
    ownerName: user.displayName || 'FoundIt member',
    createdAt: now(),
  };
  const reports = read(REPORTS_KEY, sampleReports);
  write(REPORTS_KEY, [report, ...reports]);

  // Demo only: this is browser storage, not secure storage. Move clues to a private backend later.
  const clues = read(PRIVATE_KEY, {});
  if (values.type === 'found' && values.privateClues) clues[report.id] = values.privateClues;
  write(PRIVATE_KEY, clues);
  return report;
}

export async function startClaim(report) {
  const claim = {
    id: `claim-${Date.now()}`,
    reportId: report.id,
    reportTitle: report.title,
    claimantId: read(USER_KEY, {})?.uid || 'demo-user',
    claimantName: read(USER_KEY, {})?.displayName || 'Demo member',
    questions: questionTemplates[report.category] || questionTemplates.default,
    status: 'questions_generated',
    attemptsRemaining: 3,
    createdAt: now(),
  };
  write(CLAIMS_KEY, [claim, ...read(CLAIMS_KEY, [])]);
  return claim;
}

export async function submitClaimAnswers(claimId, answers) {
  const claims = read(CLAIMS_KEY, []);
  const updated = claims.map((claim) => claim.id === claimId
    ? { ...claim, status: 'awaiting_owner_review', submittedAt: now(), answerCount: answers.length }
    : claim);
  write(CLAIMS_KEY, updated);
  return {
    status: 'awaiting_owner_review',
    safeMessage: 'Your claim has been submitted. The finder can review it before arranging a handover.',
  };
}

export async function requestManualReview(claimId, reason = '') {
  const claims = read(CLAIMS_KEY, []);
  write(CLAIMS_KEY, claims.map((claim) => claim.id === claimId
    ? { ...claim, status: 'manual_review_requested', manualReason: reason, submittedAt: now() }
    : claim));
  return {
    status: 'manual_review_requested',
    safeMessage: 'Your request has been sent for manual review.',
  };
}

export async function submitLead(report, message) {
  const leads = read(LEADS_KEY, []);
  leads.unshift({ id: `lead-${Date.now()}`, reportId: report.id, message, createdAt: now() });
  write(LEADS_KEY, leads);
}

export async function getMyActivity(user) {
  const reports = read(REPORTS_KEY, sampleReports).filter((item) => item.ownerId === user.uid);
  const claims = read(CLAIMS_KEY, []).filter((item) => item.claimantId === user.uid);
  return { reports, claims };
}

export async function getClaimsForReport(reportId) {
  return read(CLAIMS_KEY, []).filter((claim) => claim.reportId === reportId);
}

export async function reviewClaim(claimId, decision) {
  const claims = read(CLAIMS_KEY, []);
  const status = decision === 'approve' ? 'approved_pending_handover' : 'rejected';
  write(CLAIMS_KEY, claims.map((claim) => claim.id === claimId ? { ...claim, status, reviewedAt: now() } : claim));
}
