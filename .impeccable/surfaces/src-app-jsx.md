---
version: 1
slug: "src-app-jsx"
primary_target: "src/App.jsx"
related_targets: ["src/components","src/index.css"]
---

# TopFrame app screen

Scope: the single-page TopFrame app (src/App.jsx + components), phone-first PWA. Visitor mode: Operate (complete a curation), with a first-run state that must also sell.

Audience/job: everyday posters turning a camera-roll dump into a ready-to-post carousel + caption. Constraints: PRODUCT.md (honest upsell, no fabricated proof, own identity, not Instagram's trade dress). Craft bar set by the user: makemypost (native iPhone polish). TopFrame must not clone it (their accent is iOS blue).

User steer: the dealt "Recap Cards" world was "too playful"; user pointed at makemypost, so the category standard is the commitment, executed at that craft level.

## Direction contract

THESIS: A native-feeling photo tool where the photos are the only color and a single gold accent marks what the AI chose. Refuses the Instagram-gradient SaaS dashboard and the playful sticker/story-card look.

OWN-WORLD: Light by default (paper-white ground, soft grey surfaces; dark is an opt-in toggle) from one neutral ramp; one warm gold accent for picks, primary actions and progress, plus a pale butter wash on a few warm surfaces; rounded Nunito for display type over the system SF/Segoe body stack; springy badge and press motion; large rounded photo tiles; numbered gold selection badges in the iOS Photos picker idiom; hairline separators; one family of 1.75px-stroke drawn icons. No emoji as icons, no gradients on UI.

STORY: Visitor understands "it picks your best photos and writes the caption" in one glance, taps Choose photos, sets vibe and count, taps Pick my best N, watches live progress, gets an ordered carousel + caption tabs + songs, copies or shares to Instagram. Trial: 3 free curations, then an honest Pro sheet ($9.99/mo, billing coming soon).

FIRST VIEWPORT: (390x844) Top bar: logo mark + wordmark left, trial pill right. Headline "Your best post is already in your camera roll." with one-line explainer. An illustrative example card (labelled Example): three photo tiles with gold numbered badges, a caption line. Primary "Choose photos" button pinned at thumb height. Desktop centers the same column (max ~560px).

FORM: Canon (standing exit, user-chosen), category standard at makemypost's craft level; seed:1300c98b6948f31e. Signature move: the progress sheet (thin gold bar + shimmering rotating status word + Score · Pick · Write stops), and gold numbered badges settling onto the picked photos when results land.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- Real billing provider; yearly price.
- Whether to keep a manual light/dark toggle long-term (kept; light is the default, dark is opt-in).


## Revision 2026-12-30
User steer: "too dark … make it lighter", then "lighter but also kind of playful but not too playful". Light became the default everywhere; display type moved to self-hosted Nunito (rounded, 800); butter wash and spring easing added. Playfulness stays in type, warmth and motion, never in stickers or extra colour.

Setup screen polish (user: "too plain"): "Your roll" header with count pill and a live repeat insight from on-device fingerprints (Similar tags on look-alike tiles), Add-more and loading tiles, a "What's the vibe?" card with drawn vibe icons and a custom-vibe input, a "How many to post?" card with a tappable 20-slot carousel strip, and a dock summary line (vibe · photo count).
