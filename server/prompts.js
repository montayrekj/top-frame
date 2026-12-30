// Prompt builders for the three curation passes. Pure string functions — no I/O.

const moodLine = (mood, withMood, withoutMood) => (mood ? withMood(mood) : withoutMood);

export function scoringPrompt({ mood, batchStart }) {
  return `You are an expert Instagram curator and photographer. Analyze the images above (labeled [Image 0], [Image 1], etc. with global indices starting at ${batchStart}).

${moodLine(mood, (m) => `The user's desired mood / theme for the post: "${m}"`, 'No specific mood provided — judge purely on photo quality and aesthetic.')}

For EACH image, assign a score from 1–10 based on:
- Technical quality (sharpness, exposure, focus)
- Composition and framing
- Aesthetic appeal and Instagram-worthiness
- ${mood ? 'Relevance to the stated mood/theme' : 'General visual storytelling strength'}

Sharpness is a hard requirement: if the main subject shows motion blur, camera shake, missed focus or smeared detail, score it 4 or lower, however good the moment or mood. Intentionally blurred backgrounds behind a sharp subject are fine.

Return a JSON array with one {"index": <global_index>, "score": <1-10, decimals allowed>} per image.`;
}

export function diversityPrompt({ mood, poolSize, targetCount }) {
  return `You are an expert Instagram curator. From the ${poolSize} candidate photos above (labeled [Candidate 0 … ${poolSize - 1}]), select exactly ${targetCount} for an Instagram carousel post.

${moodLine(mood, (m) => `Post mood / theme: "${m}"`, 'No specific mood — prioritise quality and variety.')}

STRICT RULES — you must follow all of these:
1. NEVER select two photos that look nearly identical or are clearly taken within seconds of each other (burst shots, slight pan/zoom, same scene same angle).
2. If you see a group of near-duplicate shots (like multiple sunset photos from the same spot), pick ONLY the single best one from that group.
3. Maximise visual variety across the final set: mix of subjects, angles, distances, and moments.
4. REJECT any candidate whose main subject is blurry — motion blur, camera shake, missed focus — even if its score is high. Look closely: scores came from a low-resolution pass that can miss blur. A sharp subject against an intentionally blurred background is fine.
5. Within those constraints, prefer higher-scored candidates.
6. The FIRST photo is the cover that people see in their feed: make it the sharpest, most striking image of the set.
7. Return ${targetCount} indices, or fewer if there aren't enough sharp, distinct photos.

Return a JSON array of the chosen original_index values, in the order they should appear in the carousel.`;
}

export function captionSongPrompt({ mood, selectedCount }) {
  return `You are a creative Instagram content strategist. I've selected ${selectedCount} photos for an Instagram carousel post.

${moodLine(mood, (m) => `Post mood / theme: "${m}"`, 'No specific mood — derive the vibe from the photos.')}

Generate:
1. Three distinct Instagram captions (vary the tone: one heartfelt, one punchy/witty, one poetic). Each caption should include relevant emojis and 5–8 hashtags.
2. Five song recommendations that perfectly match the vibe of this post (include artist name and a brief reason why it fits).

Keep each song reason to one short sentence.`;
}
