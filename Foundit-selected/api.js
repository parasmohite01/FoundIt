import { createClient } from '@supabase/supabase-js';
import { heicTo, isHeic } from 'heic-to';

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
    callback(toFoundItUser(session?.user || null), _event);
  });

  return () => subscription.unsubscribe();
}

function throwAuthError(error) {
  if (!error) return;
  const code = error.code || error.name || '';
  if (code === 'over_email_send_rate_limit') {
    throw new Error('FoundIt has reached its email sending limit. Please wait before requesting another verification email.');
  }
  if (error.status === 429 || code === 'over_request_rate_limit') {
    throw new Error('Too many account requests are happening right now. Please wait 10 minutes, then try again.');
  }
  throw error;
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

    if (error) throwAuthError(error);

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

  if (error) throwAuthError(error);

  return toFoundItUser(data.user);
}

export async function signOutUser() {
  if (!supabase) {
    throw new Error('Supabase connection is missing.');
  }

  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}

export async function resendSignupConfirmation(email) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: String(email || '').trim(),
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) throwAuthError(error);
  return { success: true };
}

export async function requestPasswordReset(email) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { error } = await supabase.auth.resetPasswordForEmail(
    String(email || '').trim(),
    { redirectTo: window.location.origin }
  );
  if (error) throwAuthError(error);
  return { success: true };
}

export async function updatePassword(newPassword) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  if (String(newPassword || '').length < 8) {
    throw new Error('Your new password must contain at least 8 characters.');
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throwAuthError(error);
  return { success: true };
}

export function subscribeToReports(callback) {
  if (!supabase) return () => {};
  const channel = supabase
    .channel('foundit-items-feed')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'items',
    }, (payload) => callback?.(payload))
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export async function getMyContactSettings() {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error('Please sign in first.');
  const { data, error } = await supabase
    .from('profiles')
    .select('phone, phone_share_enabled')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw error;
  return data || { phone: '', phone_share_enabled: false };
}

export async function updateHandoverContact(phone, sharePhone) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('update_foundit_contact', {
    p_phone: phone,
    p_share_phone: Boolean(sharePhone),
  });
  if (error) throw error;
  return data;
}

export async function getHandoverContact(claimId) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_handover_contact', {
    p_claim_id: claimId,
  });
  if (error) throw error;
  return data;
}

export async function setHandoverContactConsent(claimId, consent) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('set_foundit_handover_contact_consent', {
    p_claim_id: claimId,
    p_consent: Boolean(consent),
  });
  if (error) throw error;
  return data;
}

export async function updateHandoverProgress(claimId, progress) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('update_foundit_handover_progress', {
    p_claim_id: claimId,
    p_progress: progress,
  });
  if (error) throw error;
  return data;
}

function getImageStoragePath(value) {
  if (!value) return '';

  const marker = '/storage/v1/object/public/item-images/';
  const markerIndex = value.indexOf(marker);

  if (markerIndex !== -1) {
    return decodeURIComponent(
      value.slice(markerIndex + marker.length).split('?')[0]
    );
  }

  if (/^https?:\/\//i.test(value)) return '';

  return value.replace(/^\/+/, '').split('?')[0];
}

function mapDatabaseItem(row) {
  return {
    id: row.id,
    type: row.item_type,
    title: row.title,
    category: row.category,
    description: row.description,
    location: row.location,
    dateFound: row.date_found || row.created_at,
    imagePath: getImageStoragePath(row.image_url),
    imageURL: '',
    status: row.status === 'active' ? 'open' : row.status,
    ownerId: row.user_id,
    ownerName: row.owner_name || 'FoundIt member',
    createdAt: row.created_at,
  };
}

async function attachSignedImage(item) {
  if (!item.imagePath || !supabase) return item;

  const { data, error } = await supabase.storage
    .from('item-images')
    .createSignedUrl(item.imagePath, 900);

  if (error || !data?.signedUrl) {
    return { ...item, imageURL: '' };
  }

  return { ...item, imageURL: data.signedUrl };
}

export async function getHandoverItem(claimId) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_handover_item', {
    p_claim_id: claimId,
  });
  if (error) throw error;

  const imagePath = getImageStoragePath(data?.imagePath);
  let imageURL = '';
  if (imagePath) {
    const { data: imageData, error: imageError } = await supabase.storage
      .from('item-images')
      .createSignedUrl(imagePath, 900);
    if (!imageError) imageURL = imageData?.signedUrl || '';
  }

  return { ...data, imagePath, imageURL };
}

export async function confirmClaimIdentity(claimId, isMine) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('confirm_foundit_claim_identity', {
    p_claim_id: claimId,
    p_is_mine: Boolean(isMine),
  });
  if (error) throw error;
  return data;
}

export async function confirmHandover(claimId) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('confirm_foundit_handover', {
    p_claim_id: claimId,
  });
  if (error) throw error;
  return data;
}

export async function getHandoverStatus(claimId) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_handover_status', {
    p_claim_id: claimId,
  });
  if (error) throw error;
  return data;
}

export function subscribeToHandover(claimId, callback) {
  if (!supabase || !claimId) return () => {};
  const channel = supabase
    .channel(`foundit-handover-${claimId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'handovers',
      filter: `claim_id=eq.${claimId}`,
    }, (payload) => callback?.(payload))
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export async function submitFounditReview(claimId, rating, reviewText = '') {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('submit_foundit_review', {
    p_claim_id: claimId,
    p_rating: Number(rating),
    p_review_text: String(reviewText || '').trim(),
  });
  if (error) throw error;
  return data;
}

export async function getFounditImpact() {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_impact');
  if (error) throw error;
  return data || { itemsReturned: 0, verifiedReviews: 0, averageRating: 0 };
}

export async function getFounditPublicReviews(limit = 20) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_public_reviews', {
    p_limit: Math.max(1, Math.min(Number(limit) || 20, 50)),
  });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function getReports() {
  if (!supabase) {
    throw new Error('Supabase connection is not configured.');
  }

  const { data, error } = await supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;

  const { data: authData } = await supabase.auth.getUser();
  const currentUserId = authData?.user?.id || null;

  return Promise.all((data || []).map(async (row) => {
    const item = mapDatabaseItem(row);

    // Public feed never signs found-item images. The finder sees their own image
    // in My Activity, and a claimant gets temporary access only after passing MCQs.
    if (row.item_type === 'found') {
      return row.user_id === currentUserId
        ? attachSignedImage(item)
        : { ...item, imageURL: '' };
    }

    // Active lost-item images may be displayed publicly, subject to Storage RLS.
    if (row.item_type === 'lost' && row.status === 'active') {
      return attachSignedImage(item);
    }

    return { ...item, imageURL: '' };
  }));
}
async function prepareImageForUpload(photo) {
  if (!photo) return null;
  let prepared = photo;
  const looksHeic = /\.(heic|heif)$/i.test(photo.name || '') ||
    /image\/(heic|heif)/i.test(photo.type || '');

  try {
    if (looksHeic || await isHeic(photo)) {
      const converted = await heicTo({
        blob: photo,
        type: 'image/jpeg',
        quality: 0.86,
      });
      prepared = new File(
        [converted],
        `${(photo.name || 'foundit-photo').replace(/\.(heic|heif)$/i, '')}.jpg`,
        { type: 'image/jpeg', lastModified: Date.now() }
      );
    }
  } catch (error) {
    throw new Error('This phone photo could not be converted. Please try saving it as JPG and upload again.');
  }

  const supported = ['image/jpeg', 'image/png', 'image/webp'];
  if (!supported.includes(prepared.type)) {
    throw new Error('Please choose a JPG, PNG, WEBP or HEIC photo.');
  }

  if (prepared.size > 5 * 1024 * 1024) {
    let bitmap;
    try {
      bitmap = await createImageBitmap(prepared);
      const maxDimension = 1920;
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image compression is unavailable.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
      if (!blob) throw new Error('Image compression failed.');
      prepared = new File(
        [blob],
        `${(photo.name || 'foundit-photo').replace(/\.[^.]+$/, '')}.jpg`,
        { type: 'image/jpeg', lastModified: Date.now() }
      );
    } catch (error) {
      throw new Error('This photo is too large. Please choose a smaller image (under 5 MB).');
    } finally {
      bitmap?.close?.();
    }
  }

  if (prepared.size > 5 * 1024 * 1024) {
    throw new Error('This photo is still larger than 5 MB after compression. Please choose another image.');
  }
  return prepared;
}


function makeOptionId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function generateMcqFromPrivateClues(category, privateClues) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  if (!Array.isArray(privateClues) || privateClues.length < 4 || privateClues.length > 8) {
    throw new Error('Enter 4 to 8 private details before generating questions.');
  }

  const clues = privateClues.map((value) => String(value || '').trim());
  if (clues.some((clue) => clue.length < 2 || clue.length > 180)) {
    throw new Error('Each private detail must contain 2 to 180 characters.');
  }

  const { data, error } = await supabase.functions.invoke('generate-mcq-distractors', {
    body: {
      category,
      privateClues: clues.map((clue, index) => ({ id: String(index + 1), clue })),
    },
  });

  if (error) {
    const detail = error.message || 'AI providers are unavailable.';
    throw new Error(`${detail} You can retry or use manual question entry.`);
  }
  if (!Array.isArray(data?.questions) || data.questions.length !== clues.length) {
    throw new Error('AI did not generate a question for every private detail. Please try again.');
  }

  const byId = new Map(data.questions.map((entry) => [String(entry?.id), entry]));
  return clues.map((correctText, index) => {
    const generated = byId.get(String(index + 1));
    const questionText = String(generated?.question || '').trim();
    const rawDistractors = Array.isArray(generated?.distractors) ? generated.distractors : [];
    if (!questionText || questionText.length > 240) {
      throw new Error(`Question ${index + 1} is not usable. Generate the questions again.`);
    }

    const normalize = (value) => String(value || '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const correctNormalized = normalize(correctText);
    const distractors = [...new Map(
      rawDistractors
        .map((value) => String(value || '').trim())
        .filter((value) => value && value.length <= 120)
        .filter((value) => normalize(value) !== correctNormalized)
        .map((value) => [normalize(value), value])
    ).values()];

    if (distractors.length !== 3) {
      throw new Error(`Question ${index + 1} needs three different wrong options. Please generate again.`);
    }

    const correctWords = correctText.trim().split(/\s+/).length;
    const badlyMismatched = distractors.some((value) => {
      const words = value.split(/\s+/).length;
      return Math.abs(words - correctWords) > (correctWords <= 2 ? 1 : 2);
    });
    if (badlyMismatched) {
      throw new Error(`The alternatives for question ${index + 1} are too different in length. Please generate again.`);
    }

    // The finder-supplied private detail is the correct option. AI never chooses or edits it.
    const correctOption = { id: makeOptionId(), text: correctText };
    const options = [
      correctOption,
      ...distractors.map((text) => ({ id: makeOptionId(), text })),
    ];
    for (let i = options.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }

    return {
      id: makeOptionId(),
      question: questionText,
      options,
      correct_option_id: correctOption.id,
    };
  });
}

function prepareMcqVerificationQuestions(entries) {
  if (!Array.isArray(entries) || entries.length < 4 || entries.length > 8) {
    throw new Error('A found-item report needs 4 to 8 reviewed questions.');
  }

  return entries.map((entry, index) => {
    const question = String(entry?.question || '').trim();
    const options = Array.isArray(entry?.options) ? entry.options : [];
    const correctId = String(entry?.correct_option_id || '');
    if (!question || question.length > 240 || options.length !== 4) {
      throw new Error(`Question ${index + 1} must have a question and exactly four choices.`);
    }
    const cleaned = options.map((option) => ({
      id: String(option?.id || ''),
      text: String(option?.text || '').trim(),
    }));
    if (cleaned.some((option) => !option.id || !option.text || option.text.length > 180)) {
      throw new Error(`Question ${index + 1} has an empty or oversized option.`);
    }
    if (new Set(cleaned.map((option) => option.id)).size !== 4 ||
        new Set(cleaned.map((option) => option.text.toLocaleLowerCase())).size !== 4 ||
        !cleaned.some((option) => option.id === correctId)) {
      throw new Error(`Question ${index + 1} needs four unique options and one correct option.`);
    }
    return {
      id: String(entry.id || makeOptionId()),
      question,
      options: cleaned,
      correct_option_id: correctId,
    };
  });
}

export async function createReport({ user, values, photo }) {
  if (!supabase) {
    throw new Error('Supabase connection is not configured.');
  }

  if (!user?.uid) {
    throw new Error('Please sign in before creating a report.');
  }

  let imagePath = null;
  let uploadedPath = null;
  const privateMcqQuestions = values.type === 'found'
    ? prepareMcqVerificationQuestions(values.verificationQuestions)
    : null;
  const uploadFile = photo ? await prepareImageForUpload(photo) : null;

  if (uploadFile) {
    const extension = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    }[uploadFile.type];

    const uniqueName = globalThis.crypto?.randomUUID?.() ||
      `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    uploadedPath = `${user.uid}/${uniqueName}.${extension}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('item-images')
      .upload(uploadedPath, uploadFile, {
        cacheControl: '3600',
        contentType: uploadFile.type,
        upsert: false,
      });

    if (uploadError) throw uploadError;
    imagePath = uploadData.path;
  }

  // Save the report and private clues through the database function
  const { data, error } = await supabase.rpc(
    'create_foundit_report',
    {
      p_title: values.title.trim(),
      p_description: values.description.trim(),
      p_category: values.category,
      p_item_type: values.type,
      p_location: values.location.trim(),
      p_date_found: values.dateFound || null,
      p_image_url: imagePath,
      p_owner_name: user.displayName || 'FoundIt member',
      p_private_clues: null,
      p_verification_questions: privateMcqQuestions,
    }
  );

  if (error) {
    // Remove the uploaded photo if saving the report failed
    if (uploadedPath) {
      try {
        await supabase.storage
          .from('item-images')
          .remove([uploadedPath]);
      } catch {
        // Keep the original database error
      }
    }

    throw error;
  }

  const savedItem = Array.isArray(data) ? data[0] : data;

  if (!savedItem) {
    throw new Error('The report was not returned by the database.');
  }

 return await attachSignedImage(mapDatabaseItem(savedItem));
}
export async function startClaim(report) {
  if (!supabase) {
    throw new Error('Supabase connection is not configured.');
  }

  const { data, error } = await supabase.rpc(
    'start_foundit_claim',
    {
      p_item_id: report.id,
    }
  );

  if (error) throw error;

  if (!data?.id || !Array.isArray(data.questions)) {
    throw new Error('Could not prepare claim verification.');
  }

  return data;
}

export async function submitClaimAnswers(claimId, answers) {
  if (!supabase) {
    throw new Error('Supabase connection is not configured.');
  }

  const { data, error } = await supabase.rpc(
    'submit_foundit_claim_answers',
    {
      p_claim_id: claimId,
      p_answers: answers,
    }
  );

  if (error) throw error;

  return data;
}

export async function requestManualReview(claimId, reason = '') {
  if (!supabase) {
    throw new Error('Supabase connection is not configured.');
  }

  const { data, error } = await supabase.rpc(
    'request_foundit_manual_review',
    {
      p_claim_id: claimId,
      p_reason: reason,
    }
  );

  if (error) throw error;

  return data;
}


export async function submitLead(report, message) {
  if (!supabase) throw new Error('Supabase is not configured.');

  if (!report?.id) {
    throw new Error('Item not found.');
  }

  const cleanMessage = String(message || '').trim();

  if (!cleanMessage || cleanMessage.length > 1000) {
    throw new Error('Message must be between 1 and 1000 characters.');
  }

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error('Please sign in first.');

  const { error } = await supabase
    .from('item_leads')
    .insert({
      item_id: report.id,
      message: cleanMessage
    });

  if (error) throw error;

  return { success: true };
}

export async function getMyActivity(user) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!user?.uid) {
    return { reports: [], claims: [], receivedClaims: [] };
  }

  const { data: reportRows, error: reportError } = await supabase
    .from('items')
    .select('*')
    .eq('user_id', user.uid)
    .order('created_at', { ascending: false });

  if (reportError) throw reportError;

  const { data: submittedRows, error: submittedError } = await supabase
    .from('claims')
    .select('id,item_id,claimant_id,status,verification_passed,created_at')
    .eq('claimant_id', user.uid)
    .order('created_at', { ascending: false });

  if (submittedError) throw submittedError;

  const ownedReports = reportRows || [];
  const submittedClaims = submittedRows || [];
  const ownedItemIds = ownedReports.map((item) => item.id);

  let receivedRows = [];
  if (ownedItemIds.length > 0) {
    const { data, error } = await supabase
      .from('claims')
      .select('id,item_id,claimant_id,status,verification_passed,created_at')
      .in('item_id', ownedItemIds)
      .order('created_at', { ascending: false });

    if (error) throw error;
    receivedRows = data || [];
  }

  const reportById = new Map(
    ownedReports.map((item) => [item.id, item])
  );

  return {
    reports: await Promise.all(
      ownedReports.map((row) => attachSignedImage(mapDatabaseItem(row)))
    ),
    claims: submittedClaims.map((claim) => ({
      id: claim.id,
      itemId: claim.item_id,
      reportTitle: 'Ownership claim',
      status: claim.status,
      verificationPassed: Boolean(claim.verification_passed),
      createdAt: claim.created_at,
    })),
    receivedClaims: receivedRows.map((claim) => {
      const report = reportById.get(claim.item_id);
      return {
        id: claim.id,
        itemId: claim.item_id,
        reportTitle: report?.title || 'Your found item',
        report: report ? mapDatabaseItem(report) : null,
        status: claim.status,
        verificationPassed: Boolean(claim.verification_passed),
        createdAt: claim.created_at,
      };
    }),
  };
}

export async function getClaimsForReport(itemId) {
  if (!supabase) {
    throw new Error('Supabase connection is not configured.');
  }

  const { data, error } = await supabase.rpc(
    'get_foundit_claims_for_item',
    {
      p_item_id: itemId,
    }
  );

  if (error) throw error;

  return Array.isArray(data) ? data : [];
}

export async function reviewClaim(claimId, decision) {
  if (!supabase) {
    throw new Error('Supabase connection is not configured.');
  }

  const { data, error } = await supabase.rpc(
    'review_foundit_claim',
    {
      p_claim_id: claimId,
      p_decision: decision,
    }
  );

  if (error) throw error;

  return data;
}
export async function getLeadsForReport(itemId) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!itemId) throw new Error('Item not found.');

  const { data, error } = await supabase.rpc('get_foundit_leads_for_item', {
    p_item_id: itemId,
  });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function respondToLostLead(leadId, decision) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('respond_foundit_lead', {
    p_lead_id: leadId,
    p_decision: decision,
  });
  if (error) throw error;
  return data;
}

export async function getLostLeadHandoverContact(leadId) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_lead_handover_contact', {
    p_lead_id: leadId,
  });
  if (error) throw error;
  return data;
}

export async function setLostLeadContactConsent(leadId, consent) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('set_foundit_lead_contact_consent', {
    p_lead_id: leadId,
    p_consent: Boolean(consent),
  });
  if (error) throw error;
  return data;
}

export async function getLostLeadHandoverStatus(leadId) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_lead_handover_status', {
    p_lead_id: leadId,
  });
  if (error) throw error;
  return data;
}

export async function updateLostLeadHandoverProgress(leadId, progress) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('update_foundit_lead_handover_progress', {
    p_lead_id: leadId,
    p_progress: progress,
  });
  if (error) throw error;
  return data;
}

export async function confirmLostLeadHandover(leadId) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('confirm_foundit_lead_handover', {
    p_lead_id: leadId,
  });
  if (error) throw error;
  return data;
}

export async function submitLostLeadReview(leadId, rating, reviewText = '') {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('submit_foundit_lead_review', {
    p_lead_id: leadId,
    p_rating: Number(rating),
    p_review_text: String(reviewText || '').trim(),
  });
  if (error) throw error;
  return data;
}

export function subscribeToLostLeadHandover(leadId, callback) {
  if (!supabase || !leadId) return () => {};
  const channel = supabase
    .channel(`foundit-lost-lead-handover-${leadId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'lead_handovers',
      filter: `lead_id=eq.${leadId}`,
    }, (payload) => callback?.(payload))
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}


// Persistent in-app notifications. The database creates them using trusted triggers;
// browser clients can only read their own notifications and mark them as read.
export async function getNotifications(limit = 50) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return [];

  const { data, error } = await supabase
    .from('notifications')
    .select('id,user_id,message,is_read,created_at,notification_type,title,body,item_id,claim_id,lead_id')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(Math.max(1, Math.min(Number(limit) || 50, 100)));

  if (error) throw error;
  return data || [];
}

export async function markNotificationRead(notificationId) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error('Please sign in first.');

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', user.id);

  if (error) throw error;
  return { success: true };
}

export async function markAllNotificationsRead() {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error('Please sign in first.');

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false);

  if (error) throw error;
  return { success: true };
}

export function subscribeToNotifications(userId, callback) {
  if (!supabase || !userId) return () => {};
  const channel = supabase
    .channel(`foundit-notifications-${userId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'notifications',
      filter: `user_id=eq.${userId}`,
    }, (payload) => callback?.(payload))
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

/* --------------------------------------------------------------------------
   FoundIt administrator functions
   These are called by AdminPage.jsx. The database RPCs enforce permissions.
   Only a Platform Admin can manage administrator accounts.
   -------------------------------------------------------------------------- */

export async function getFounditAdminAccess() {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_admin_access');
  if (error) throw error;
  return data || { allowed: false, role: null };
}

export async function getFounditAdminDashboard() {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_admin_dashboard');
  if (error) throw error;
  return data || {};
}

export async function getFounditAdminReports(limit = 100) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const safeLimit = Math.max(1, Math.min(Number(limit) || 100, 200));
  const { data, error } = await supabase.rpc('get_foundit_admin_reports', {
    p_limit: safeLimit,
  });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function setFounditAdminItemVisibility(itemId, isVisible, reason = '') {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  if (!itemId) throw new Error('Report ID is missing.');
  const { data, error } = await supabase.rpc('set_foundit_admin_item_visibility', {
    p_item_id: itemId,
    p_is_visible: Boolean(isVisible),
    p_reason: String(reason || '').trim(),
  });
  if (error) throw error;
  return data || { success: true };
}

export async function getFounditAdminManagement() {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  const { data, error } = await supabase.rpc('get_foundit_admin_management');
  if (error) throw error;
  return data || { platformAdmins: [], collegeAdmins: [], colleges: [] };
}

export async function manageFounditAdmin(action, userIdentifier, collegeId = null) {
  if (!supabase) throw new Error('Supabase connection is not configured.');

  const allowedActions = new Set([
    'add_platform_admin',
    'remove_platform_admin',
    'add_college_admin',
    'remove_college_admin',
  ]);

  if (!allowedActions.has(action)) {
    throw new Error('Unsupported administrator action.');
  }
  if (!String(userIdentifier || '').trim()) {
    throw new Error('Enter the user UID or account email.');
  }

  const { data, error } = await supabase.rpc('manage_foundit_admin', {
    p_action: action,
    p_user_identifier: String(userIdentifier).trim(),
    p_college_id: collegeId || null,
  });

  if (error) throw error;
  return data || { success: true };
}


/* FoundIt Admin Activity API: claims, handovers, lost-item leads and reviews. */
export async function getFounditAdminActivity(limit = 500) {
  if (!supabase) throw new Error('Supabase connection is not configured.');

  const safeLimit = Math.max(1, Math.min(Number(limit) || 500, 1000));
  const { data, error } = await supabase.rpc('get_foundit_admin_activity', {
    p_limit: safeLimit,
  });

  if (error) throw error;
  return data || { claims: [], leads: [], reviews: [] };
}

/* Platform Admin-only contact reveal.
   The database verifies both participants' case-specific consent and profile
   phone-sharing settings, then writes an audit record for every successful reveal. */
export async function getFounditAdminCaseContacts(caseType, caseId) {
  if (!supabase) throw new Error('Supabase connection is not configured.');
  if (!['claim', 'lead'].includes(caseType)) {
    throw new Error('Unsupported case type.');
  }
  if (!caseId) throw new Error('Case ID is missing.');

  const { data, error } = await supabase.rpc('get_foundit_admin_case_contacts', {
    p_case_type: caseType,
    p_case_id: caseId,
  });

  if (error) throw error;
  return data || { available: false, message: 'Contact information is not available.' };
}

