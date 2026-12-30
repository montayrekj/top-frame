# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Installable PWA today (phones first). A React Native app is planned once the owner has Apple/Google developer accounts; keep product logic portable (see README → Project structure).

## Users

Everyday posters: people with a camera roll full of shots from a trip, a night out, or a weekend, who want to post a great photo dump or carousel quickly without agonizing over which photos make the cut or what to write. They are usually on their phone, often right after the event, and not photography or marketing experts.

## Product Purpose

TopFrame turns a pile of photos into a ready-to-post Instagram carousel: it scores every photo, removes near-duplicates and burst shots, picks the best set (up to 20, Instagram's carousel limit) in a sensible order, and writes three caption options (heartfelt, witty, poetic) plus five song suggestions that fit the vibe.

Success: a user goes from "I have 80 photos" to "posted" in minutes and feels the result is better than what they'd have picked themselves.

## Positioning

It does the editing judgment, not just filters or caption templates: it looks at the whole set, collapses near-duplicates, and chooses a varied, well-sequenced carousel for a mood the user names. Caption and song come from the same chosen photos, so the post is finished in one step.

## Operating Context

- Used mostly on a phone, often in a hurry, sometimes on mobile data.
- Input: 10–200 photos picked from the camera roll; optional mood (preset chips or free text); number of photos to post (1–20).
- Output: the chosen photos in carousel order, captions to copy, song picks to add in Instagram.
- A curation run takes tens of seconds (AI calls), so waiting is part of the experience and is shown with live progress.

## Capabilities and Constraints

- AI: Google Gemini Flash via the TopFrame server; photos are downsized on-device before upload.
- Monetization: the first 3 curations are free with every feature; after that, **TopFrame Pro at $9.99/month** is required. Upsell UI only for now; real billing is not built yet, so nothing may claim a successful payment.
- No accounts yet. Trial usage is tracked on the device.
- Undecided: yearly pricing, refund policy, payment provider.

## Brand Commitments

- Name: TopFrame.
- Must have its own identity. It must not imitate Instagram's logo, gradient, or trade dress (it is a tool *for* Instagram, not part of it), both for trust and for future app-store approval.

## Evidence on Hand

No testimonials, user counts, ratings, press, or sample customer posts exist. Do not invent any. Example content must be clearly illustrative.

## Product Principles

1. The pick is the product: make the chosen set and its reasoning feel trustworthy and obviously better than random.
2. Phone-first and fast: one hand, few decisions, and visible progress while the AI works.
3. Finish the post: always end with something ready to paste and post.
4. Honest upsell: show what Pro unlocks and what's left in the trial; never block or trick mid-task.
