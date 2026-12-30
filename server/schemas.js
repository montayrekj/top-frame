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
    },
    required: ['index', 'score'],
  },
};

export const chosenSchema = {
  type: 'array',
  description: 'original_index values in carousel order',
  items: { type: 'integer' },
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
