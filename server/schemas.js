// JSON Schemas for Gemini structured output (sent as `responseJsonSchema`).
// The response shape is guaranteed, so no markdown-fence stripping is needed.
// Keep these minimal: output tokens are the slowest part of each call.

export const scoresSchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      index: { type: 'integer', description: 'Global image index from the [Image N] label' },
      score: { type: 'number', minimum: 1, maximum: 10 },
      people: { type: 'integer', description: 'How many people are clearly visible (0 if none)' },
      scene: { type: 'string', description: 'What is happening, in at most 12 plain words' },
    },
    required: ['index', 'score', 'people', 'scene'],
  },
};

export const REVIEW_ISSUES = [
  'eyes_closed',
  'awkward_mouth',
  'asleep',
  'awkward_expression',
  'looking_away',
  'messy_scene',
  'cut_off',
  'obstructed',
  'blurry',
];

// Final check. Field order matters: the one-line note comes FIRST so the model describes what it
// sees before it judges (more accurate, ~15 words a photo), then plain true/false questions.
export const reviewSchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      photo: { type: 'integer', description: 'The number from the [Photo N] label' },
      eyes: { type: 'string', description: "Each main person's eyes, in a few words" },
      mouths: { type: 'string', description: "Each main person's mouth, in a few words" },
      foreground: { type: 'string', description: 'What is closest to the camera, and whether it covers part of the scene' },
      blocked: { type: 'boolean' },
      mid_word_or_bite: { type: 'boolean' },
      eyes_shut: { type: 'boolean' },
      awkward_face: { type: 'boolean' },
      cluttered: { type: 'boolean' },
      cut_off: { type: 'boolean' },
      blurry: { type: 'boolean' },
      borderline: { type: 'boolean', description: 'A close call that a picky friend might still reject' },
      overall: { type: 'integer', minimum: 1, maximum: 10, description: 'Would a friend proudly post this? 1–10' },
    },
    required: ['photo', 'eyes', 'mouths', 'foreground', 'blocked', 'mid_word_or_bite', 'eyes_shut', 'awkward_face', 'cluttered', 'cut_off', 'blurry', 'borderline', 'overall'],
  },
};

export const chosenSchema = {
  type: 'array',
  description: 'original_index values in carousel order',
  items: { type: 'integer' },
};

// Selection: group first (forces the model to compare candidates), then pick.
export const selectionSchema = {
  type: 'object',
  properties: {
    moments: {
      type: 'array',
      description: 'Every candidate, grouped into moments: each group is a list of original_index values',
      items: { type: 'array', items: { type: 'integer' } },
    },
    picks: {
      type: 'array',
      description: 'Chosen photos in carousel order, each with a one-line reason',
      items: {
        type: 'object',
        properties: { index: { type: 'integer' }, reason: { type: 'string' } },
        required: ['index', 'reason'],
      },
    },
  },
  required: ['moments', 'picks'],
};

export const captionSongSchema = {
  type: 'object',
  properties: {
    captions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tone: { type: 'string', enum: ['heartfelt', 'witty', 'poetic'] },
          text: { type: 'string' },
        },
        required: ['tone', 'text'],
      },
    },
    songs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          artist: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['title', 'artist', 'reason'],
      },
    },
    draft: {
      type: 'string',
      description: "The user's own caption, completed and polished; empty string if their words weren't a caption",
    },
  },
  required: ['captions', 'songs', 'draft'],
};
