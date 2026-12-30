// Shared, platform-agnostic constants. Safe to import from web or React Native.

export const MAX_SELECT = 50; // up to 50 for SCRL-style layouts / splitting across posts
export const INSTAGRAM_CAROUSEL_MAX = 20; // Instagram's own per-post limit

export const MOOD_PRESETS = [
  'Golden hour',
  'Travel',
  'Night out',
  'Friends',
  'Food & drinks',
  'Summer',
  'Cozy',
  'Outdoors',
  'Minimal',
  'Fitness',
];

export const CAPTION_TONES = [
  { id: 'heartfelt', label: 'Heartfelt' },
  { id: 'witty', label: 'Witty' },
  { id: 'poetic', label: 'Poetic' },
];

// Trial + Pro (UI only until billing exists — never claim a successful payment).
export const FREE_CURATIONS = 3;
export const PRO_PRICE = { amount: '$9.99', period: 'month' };
// Pro is metered by photos, not runs: curate as often as you like up to this many photos a month.
export const PRO_MONTHLY_PHOTOS = 4000;
export const formatCount = (n) => n.toLocaleString('en-US');

export const scoreLevel = (score) => (score >= 8 ? 'high' : score >= 6 ? 'mid' : 'low');

// Rotating status words shown while each stage runs (the "· Transmuting…" idea).
export const STATUS_WORDS = {
  score: [
    'Checking who blinked',
    'Squinting at exposure',
    'Finding the main-character shot',
    'Spotting the blurry ones',
    'Weighing the light',
    'Judging composition',
    'Reading the vibe',
    'Admiring the framing',
  ],
  select: [
    'Hunting duplicates',
    'Sequencing the carousel',
    'Narrowing it down',
    'Finding the words',
    'Digging through crates',
    'Picking the soundtrack',
    'Polishing hashtags',
  ],
  captions: ['Finding the words', 'Rewriting', 'Digging through crates', 'Polishing hashtags', 'Picking the soundtrack'],
  review: [
    'Checking for blinks',
    'Looking closer at faces',
    'Spotting messy tables',
    'Making sure everyone looks good',
    'Swapping out the awkward ones',
  ],
};

// Honest reassurance for long runs (seconds elapsed → line).
export const PATIENCE_LINES = [
  [20, 'Big roll — worth the wait.'],
  [45, 'Still going. Bigger rolls take a minute.'],
  [90, 'Nearly there. The AI is being thorough.'],
];

export const STAGE_LABEL = {
  score: 'Scoring photos',
  select: 'Picking your set & writing captions',
  captions: 'Writing new captions',
  review: 'Double-checking your picks',
};
