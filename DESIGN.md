---
name: TopFrame
description: A light, native-feeling photo tool where the photos are the only colour and one warm gold marks what the AI picked.
colors:
  gold: "#f5b83d"
  gold-press: "#e5a526"
  on-gold: "#1c1300"
  gold-ink: "#9a6400"
  gold-soft: "rgba(245, 184, 61, 0.2)"
  butter: "#fff6df"
  butter-line: "rgba(214, 150, 20, 0.18)"
  paper: "#ffffff"
  surface: "#f5f5f6"
  surface-2: "#ececee"
  ink: "#111113"
  ink-2: "#56565b"
  ink-3: "#6e6e73"
  line: "rgba(17, 17, 19, 0.09)"
  night: "#0b0b0c"
  night-surface: "#161618"
  night-surface-2: "#222225"
  night-ink: "#f5f5f7"
  night-ink-2: "#b4b4b9"
  night-ink-3: "#8f8f95"
  night-line: "rgba(255, 255, 255, 0.09)"
  night-butter: "rgba(245, 184, 61, 0.08)"
  night-butter-line: "rgba(245, 184, 61, 0.18)"
  danger: "#c4321f"
  night-danger: "#ff7a66"
  scrim: "rgba(0, 0, 0, 0.45)"
typography:
  display-hero:
    fontFamily: "'Nunito', ui-rounded, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "clamp(34px, 9.4vw, 84px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  display:
    fontFamily: "'Nunito', ui-rounded, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "clamp(30px, 8.2vw, 40px)"
    fontWeight: 800
    lineHeight: 1.06
    letterSpacing: "-0.02em"
  headline-section:
    fontFamily: "'Nunito', ui-rounded, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "clamp(30px, 7.4vw, 54px)"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Nunito', ui-rounded, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "clamp(28px, 7.5vw, 36px)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "'Nunito', ui-rounded, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title-sm:
    fontFamily: "'Nunito', ui-rounded, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title-card:
    fontFamily: "'Nunito', ui-rounded, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    letterSpacing: "-0.01em"
  section:
    fontFamily: "'Nunito', ui-rounded, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    letterSpacing: "-0.02em"
  body-lg:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  body-sm:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.45
    fontFeature: "tnum"
rounded:
  xs: "6px"
  tile: "9px"
  sm: "10px"
  track: "12px"
  md: "14px"
  lg: "22px"
  full: "999px"
spacing:
  hair: "3px"
  xs: "6px"
  sm: "8px"
  md: "12px"
  gutter: "16px"
  lg: "22px"
  xl: "28px"
  section: "88px"
  column: "560px"
  wrap: "1232px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    typography: "{typography.body}"
    rounded: "{rounded.full}"
    padding: "0 18px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.gold-press}"
  button-primary-dock:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    rounded: "{rounded.full}"
    height: "56px"
    width: "100%"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 18px"
    height: "46px"
  button-quiet:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "0 18px"
    height: "46px"
  button-quiet-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
  button-link:
    textColor: "{colors.gold-ink}"
    height: "36px"
  icon-button:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    size: "40px"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 15px 0 12px"
    height: "40px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 12px"
    height: "32px"
  pill-gold:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
  count-pill:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    padding: "0 9px"
    height: "28px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "46px"
  pick-badge:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    rounded: "{rounded.full}"
    size: "26px"
  slot:
    rounded: "{rounded.xs}"
  slot-filled:
    backgroundColor: "{colors.gold-soft}"
    rounded: "{rounded.xs}"
  slot-chosen:
    backgroundColor: "{colors.gold}"
    rounded: "{rounded.xs}"
  pick-thumb:
    backgroundColor: "{colors.surface-2}"
    rounded: "{rounded.sm}"
    width: "56px"
    height: "70px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "16px"
  setup-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "18px"
  insight-note:
    backgroundColor: "{colors.butter}"
    textColor: "{colors.ink}"
    rounded: "{rounded.track}"
    padding: "7px 12px"
  card-butter:
    backgroundColor: "{colors.butter}"
    rounded: "{rounded.lg}"
    padding: "16px"
  plan:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "24px"
  plan-pro:
    backgroundColor: "{colors.butter}"
    rounded: "{rounded.lg}"
    padding: "24px"
  print:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.xs}"
    padding: "5px"
  sheet:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    padding: "26px 16px 18px"
---

# Design System: TopFrame

## Overview

**Creative North Star: "The Gold Pick"**

TopFrame is a native-feeling phone tool in the register of the iOS Photos picker, set on a light paper-white ground: one neutral ramp, pill controls, bottom sheets, and the user's photos as the only real colour on screen. One warm gold does all the remaining work: it marks the photos the AI chose (numbered badges), the action to tap next (the primary button), and the work in progress (the progress bar, the "picked" counter). Everything else is greyscale and recedes. The same world runs the app and the landing page; they share one token file.

The register is lighter and "kind of playful but not too playful". That playfulness is confined to three things: a rounded display face (Nunito at 800) over the plain system body stack, a pale butter wash (the gold heavily diluted) on a few showcase surfaces, and spring motion on badges and presses. The one place objects tilt is the landing's fanned burst of photo prints. Nothing else bounces, tilts or adds colour.

Density is phone-first and calm: in the app, one centred column of at most 560px with a 16px gutter, 22 to 28px between groups, and a sticky bottom dock that keeps the primary action at thumb height. The landing widens to a 1232px wrap but keeps the same rhythm, dock and controls. Depth is quiet: hairline borders and tonal surfaces at rest, real shadow only on things that float above the page (sheets, toasts, badges riding on photos, loose prints).

The world refuses the Instagram-gradient SaaS look and the sticker/story-card look. Gradients never decorate UI; the only gradients are the dock fades to ground (legibility) and the shimmer sweeps that say "working" (the status word's mask and the pending photo tiles).

**Key Characteristics:**
- Photos are the colour; UI is one neutral ramp plus one gold and its butter wash.
- Gold means "picked", "tap this next" or "working", nothing else.
- Numbered gold badges in the iOS Photos picker idiom are the recurring signature.
- Rounded Nunito 800 for display type, the system SF stack for everything read or tapped, tabular numerals wherever a number counts.
- Pill-shaped controls, generously rounded photo frames, hairline borders.
- Spring motion on badges and button presses; everything else eases out.
- One drawn icon family: 24px grid, 1.75 stroke, round caps and joins.
- Light by default everywhere; dark is an explicit opt-in in the app only.

## Colors

A colourless neutral ramp with a single warm gold accent and its diluted butter wash; the photos supply every other hue.

### Primary
- **Pick Gold** (`gold`): the one accent. Fills the numbered pick badges, the primary button, the progress fill, the selected-tile outline (2px), the pick ring around the active pick-strip thumbnail and the landing roll's picks, the filled carousel slots on the setup screen, the "Go Pro" pill, the focus ring and the input caret. Text sitting on it is always **Gold Shadow** (`on-gold`), a near-black brown, never white.
- **Pressed Gold** (`gold-press`): hover/pressed state of gold fills.
- **Gold Ink** (`gold-ink`): gold used as text on light grounds (5:1 on Paper): text links such as "New captions", the reached progress stops, the landing's "picked" counter and its finished status word ("Ready to post."), glyphs in Gold Wash wells. In dark mode it resolves to Pick Gold itself.
- **Gold Wash** (`gold-soft`, 0.16 alpha in dark): tinted wells behind gold-ink glyphs (song icon, Pro checkmarks), the fill of the carousel slots that will be posted, the input focus halo, and text selection.

### Secondary
- **Butter** (`butter`, with **Butter Line** `butter-line` as its 1px border): the gold, diluted to a pale cream, for warm moments: the surfaces that show the product off (the app's welcome example card, the landing's how-it-works step cards, the landing's Pro plan) and two small setup touches (the repeat-insight note and the Add more tile's hover). In dark it becomes an 8% gold tint (`night-butter`) with an 18% gold line (`night-butter-line`).

### Neutral
- **Paper** / **Night** (`paper` / `night`): page ground and sheet ground, and the fill of controls sitting inside a Surface card (vibe chips, the stepper, the custom-vibe input), so they read one step lighter than their card. Paper is also the fixed white border of the landing's burst prints.
- **Surface** / **Night Surface**: first tonal step: working cards (setup cards, caption, songs, the landing's free plan and caption demo), free-standing inputs, the segmented control, hover fills for quiet controls.
- **Surface 2** / **Night Surface 2**: second step: secondary buttons, the selected segment or tab, empty photo tiles, the progress track, small availability chips.
- **Ink** / **Night Ink**: primary text. Also the fill of a selected chip (ink fill, paper text), the roll's count pill, and the toast; the border of a custom-vibe input that holds text.
- **Ink 2** (`ink-2` / `night-ink-2`): secondary text: ledes, subtitles, quiet buttons, idle icon buttons, plan list items.
- **Ink 3** (`ink-3` / `night-ink-3`): tertiary text: hints, placeholders, stats, idle progress stops, sample-photo notes. Holds 4.7:1 on Butter.
- **Hairline** (`line` / `night-line`, 9% ink): every border and divider.

### Functional
- **Danger** (`danger` / `night-danger`): error text on a 10 to 12% wash of itself. Used only for alerts.
- **Scrim** (0.45 light, 0.6 dark): sheet backdrop. Photo overlays (score chip, Similar tag, tile remove, the preview close button) use fixed white on 42 to 62% black or ink regardless of theme, because they sit on photographs, not on the page.

### Named Rules
**The Gold Means Picked Rule.** Gold marks only three things: what the AI chose (including the carousel slots that preview how many picks it will make), the next action, and progress. If a gold element is neither of those, it should be neutral.

**The Photos Are The Colour Rule.** No other hue enters the UI. Status, categories and decoration stay in the neutral ramp; Butter is the gold diluted, not a new hue, and the only non-gold hue in the system is Danger, reserved for errors.

**The Warm Showcase Rule.** Butter is for warmth, never for work: surfaces that show the product off (the welcome example, the how-it-works steps, the Pro plan) and small good-news touches (the repeat-insight note, the Add more tile's hover). Surfaces that hold the user's own settings, caption and songs stay on neutral Surface.

**The Light First Rule.** Light is the default on every surface; there is no system-preference dark. Dark is an explicit opt-in (`data-theme="dark"`, set by the app's toggle and remembered under `topframe.theme`). The landing is always light. Browser chrome follows: theme colour and manifest colours are Paper (#FFFFFF), the iOS status bar style is `default`.

## Typography

**Display Font:** Nunito, self-hosted variable (OFL, `/fonts/nunito-latin*.woff2`, weights 200 to 1000, `font-display: swap`, latin subset preloaded), falling back to `ui-rounded` then the system stack
**Body Font:** SF Pro Text via the system stack (`-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`)
**Label/Mono Font:** none; numerals use `font-variant-numeric: tabular-nums` on the body stack

**Character:** A rounded, heavy (800) display voice with slightly tight tracking (-0.02em) gives the warmth; the plain native body stack keeps the tool feeling like part of the phone. Display weight and tracking are tokens (`--display-weight`, `--display-tracking`), never hand-set per element except the hero (-0.025em) and small card titles (-0.01em).

### Hierarchy
- **Display Hero** (Nunito 800, clamp 34 to 84px, 1, -0.025em, max 15ch): the landing's first headline only. 30px on short phones.
- **Display** (Nunito 800, clamp 30 to 40px, 1.06, balanced): the app's first-run headline.
- **Headline Section** (Nunito 800, clamp 30 to 54px, 1.04, max 18ch, balanced): landing section headings. The landing's "Why" terms use Nunito 800 at clamp 21 to 28px / 1.15; the founder quote uses it at clamp 22 to 32px / 1.25.
- **Headline** (Nunito 800, clamp 28 to 36px, 1.1): the results title ("Your top 5").
- **Title** (Nunito 800, 26px): screen and sheet titles: the photo-count roll title, the progress status word, the Pro sheet title. Prices use the same face at 32px (app) and 44px (landing plans), tabular. The wordmark is Nunito 800 at 18px; the landing's hero status line is Nunito 800 at 19px.
- **Title Small** (Nunito 800, 20px, 1.2): setup card titles ("What's the vibe?", "How many to post?"), each followed by a 14px Ink 3 hint. The stepper numeral uses Nunito 800 at 21px, tabular.
- **Title Card** (Nunito 800, 21 to 22px, -0.01em): landing step and plan headings.
- **Section** (Nunito 800, 20px, -0.02em): block titles inside an app screen (Caption, Songs, How every photo scored), matching the setup card titles.
- **Body Large** (17px): the landing's body size (17px / 1.5), the app's welcome lede (max 44ch), large buttons (17px/600). Landing FAQ questions run 18px/600.
- **Body** (16px, 1.45): default app text, buttons (600, -0.01em), inputs (16px to avoid iOS focus zoom). Caption copy runs 16.5px, max 62ch.
- **Body Small** (14 to 15.5px): secondary lines, the roll insight, chips (500), toast, progress detail, alerts, tab labels.
- **Label** (11 to 15px, 600 to 700, tabular): pills, the count pill (15px/700), badges, stops, the dock hint and summary, stats, counters, tile tags (11px), sample-photo notes (12.5px, Ink 3).

### Named Rules
**The Counting Numerals Rule.** Every number that counts (badges, pill counts, stepper, scores, progress detail, live counters, prices) uses tabular numerals so it does not jitter as it changes.

**The Rounded Voice Rule.** Headings, the wordmark, the status word and prices are Nunito at the display weight and tracking tokens. Everything people read at length or tap (body, buttons, chips, labels, FAQ questions, pills and chips inside headings) stays on the system SF stack. Nunito is the only web face loaded, and it is self-hosted.

## Layout

**App.** A single centred column: content max 560px (`--col`) plus a 16px gutter each side; the top bar pads to the same column with `max(16px, (100% - 560px) / 2)`. The top bar is sticky with a translucent ground (Paper at 88% with `saturate(1.6) blur(18px)`) and a hairline bottom border, honouring `safe-area-inset-top`. The main column stacks groups with a 28px gap; within screens the rhythm tightens (welcome 18px, results 22px, setup cards 14px apart with 14px inside, blocks 12px, chip rows 8px). Bottom padding reserves the dock height (124px plus the safe-area inset).

**Dock.** Fixed to the bottom, carrying a full-width 56px primary button, fading the page out behind it with a gradient from ground (70 to 72%) to transparent, with a 13px Ink 3 hint line beneath. On the app's setup screen that line becomes a summary of what will run: the vibe in 600 ink, then "· from N photos". In the app the welcome hint's drag-and-drop clause is shown only on hover-capable devices. On the landing the dock is phone-only (hidden from 760px) and slides away (translateY 100%, 350ms) whenever the pricing section or the closing call to action is on screen, so the page never shows its own CTA twice.

**Landing.** A 1232px wrap (1200 content plus gutters). Sections pad 88px above and 24px below (closer 110 / 72px, centred). From 900px the text-led sections (problem, why, pricing, FAQ, founder) split into a 5fr / 7fr grid with a 56px gap, the heading sticky at 96px in the left column. How-it-works steps and the two plans go side by side from 760px; the nav's section links appear at 760px. The hero is a 260svh scroll track with its content sticky under the 58px nav.

**Photo grids.** App grids are 4 columns on phones, 5 from 520px (always 5 in the compact results grid), with a 4px gap between individually rounded tiles; the grid itself is not clipped. Chip rows scroll horizontally edge-to-edge (bleeding to the setup card's edge, 18px, with snap) on phones and wrap from 600px. Carousels bleed to the screen edge and snap (app: one full 4:5 slide; landing: 72%-wide slides with a 10px gap, becoming a 3-up grid from 900px). The pick strip scrolls horizontally inside the gutter with an 8px gap.

Breakpoints observed: 520px (app grid density), 600px (chips wrap), 640px (sheets become centred panels), 760px (landing nav links, steps and plans side by side, dock hidden, hero roll becomes a 10-column strip, except on portrait screens (`min-width: 760px` and `max-aspect-ratio: 1/1`, i.e. iPads held upright), where it stays 5×4 and is sized by screen height), 900px (landing split sections and result grid), and `(max-width: 759px) and (max-height: 720px)` for short phones.

## Elevation & Depth

Flat by default, tonal layering at rest: page ground, then Surface (or Butter), then Surface 2, separated by hairline borders. Shadow appears only on elements that physically float above the page or above a photo.

### Shadow Vocabulary
- **Sheet lift** (`0 -8px 40px rgba(0,0,0,0.18)`, 0.5 in dark): bottom sheets and centred panels.
- **Float** (`0 6px 20px rgba(0,0,0,0.16)`, 0.5 in dark): the toast.
- **Badge lift** (`0 2px 8px rgba(0,0,0,0.35)`): pick badges, so the gold reads on any photograph.
- **Print lift** (`0 6px 18px rgba(17,17,19,0.14)`): the landing's loose burst prints.
- **Segment lift** (`0 1px 3px rgba(0,0,0,0.18)`; 0.12 on the landing's tone tabs): the selected segment or tab.
- **Pick ring** (`0 0 0 2px ground, 0 0 0 4px gold`): not elevation but a ring drawn with box-shadow: a 2px ground-coloured gap then a 2px gold band around the active pick-strip thumbnail and the landing roll's picked tiles, so it follows the radius.

### Named Rules
**The Float Only Rule.** Cards, chips, plans and inputs never carry shadow. Shadow belongs only to what floats over the page or a photo: sheets, the toast, pick badges, and photo prints lying loose on the page. Everything else separates with a tonal step and a hairline.

## Shapes

Soft, iOS-like geometry. Every control is a full pill (999px): buttons, chips, pills, icon buttons, the stepper, badges, the toast, the progress track. Containers use three main radii (plus a 12px track radius for the segmented control, tone tabs and the insight note): 10px for inputs, alerts, icon wells and pick-strip thumbnails; 14px for working cards (caption, song list, the landing's caption demo and post card) and mid-size photos; 22px for showcase surfaces (the butter example card, step cards, plans), the app carousel slides and sheet tops. Grid tiles round individually at 9px (as do the segmented control's segments inside a 12px track) and the picked outline inherits that radius. 6px is the small-tag radius (the Example tag, the score chip), the corner of a carousel slot and of a burst print.

Dashed borders mean "empty, fill me": 1.5px dashed ink at 18 to 22% on unfilled carousel slots and the Add more tile, 2px dashed gold on the drag-and-drop overlay.

Photos are always cropped with `object-fit: cover` at fixed aspect ratios: 1:1 in grids, rolls and prints, 4:5 for carousels, the pick strip (56 by 70px) and the example strip (Instagram's portrait ratio).

The burst prints are the one silhouette that breaks the grid: square photos in a 5px Paper border, fanned at -6°, -2°, 3° and 7° with small overlapping offsets, settling flat on hover.

The logo mark shares the language: a crowned frame. An ink-stroked rounded frame (paper fill) holds four round-capped crop corners and one rounded gold square, the pick; a gold crown with an ink outline sits on its top edge ("top frame"); two faded photo cards fan out behind it at ±18° (picking from many). Its colours come from tokens (`.lm-*` classes in `src/tokens.css`), so it works in light and dark. The app icon / favicon (`public/favicon.svg`) is the simplified form for small sizes: gold crown over a paper-white frame and gold pick on an ink tile, no crop corners or cards. Tagline: "Your best post, picked." (never uses Instagram's name or gradient).

## Components

### Buttons
Confident, thumb-sized and pill-shaped.
- **Shape:** full pill (999px), 46px tall, 18px side padding (20px on the landing), 600 weight at 16px (650 on the landing).
- **Primary:** Pick Gold fill with Gold Shadow text. The docked and large variants are 56px tall at 17px. In the app, one primary per view.
- **Hover / Active:** hover deepens to Pressed Gold; press scales to 0.95 on the spring curve (`--ease-spring`), so it gives a small bounce on release; disabled drops to 45% opacity.
- **Secondary:** Surface 2 fill, ink text; hover mixes 12% ink into the fill. On the landing this is the Pro plan's "Try free first".
- **Quiet:** no fill, Ink 2 text; hover gains a Surface fill and ink text.
- **Small:** 36px tall (38px on the landing nav), 14px padding, 14.5px text, used for in-card actions (Copy, Clear).
- **Text link:** Gold Ink, 15px/600, with a 16px leading icon ("New captions").
- **Icon button:** 40px circle, Ink 2 glyph; hover fills Surface. Inside the stepper it is 38px and ink.

### Chips
- **Style:** Paper fill (they sit on a Surface card), hairline border, ink text at 15px/500, 40px pill, led by a 17px drawn vibe icon in Ink 3 (12px left padding, 7px gap).
- **State:** hover darkens the border to 25% ink; press scales to 0.95 on the spring; selected (`aria-pressed`) inverts to an ink fill with ground-coloured text. Selection is neutral: the icon inverts with the text.

### Pills
- **Trial pill:** 32px, Surface fill, Ink 2 label, tabular ("3 free left").
- **Count pill:** 28px ink pill with a Paper 15px/700 tabular numeral, set inline after the roll title ("Your roll 24").
- **Gold pill:** the out-of-trial "Go Pro" state, gold fill with a 15px crown icon.
- **Availability chip:** 12.5 to 13px/600 on Surface 2, 3px by 9px, beside a price or plan name ("Sign-up opens soon"), always in the body face.

### Cards / Containers
- **Setup card:** 22px corners, Surface fill, 1px hairline, 18px padding, 14px internal gap; a Title Small heading with an Ink 3 hint, then its controls on Paper.
- **Working card:** 14px corners, Surface fill, 1px hairline, no shadow, 16px padding (caption card, caption demo), or 14px rows divided by hairlines (songs). While captions regenerate, the card fades to 45% opacity.
- **Showcase card:** 22px corners, Butter fill, 1px Butter Line: the welcome example card (12px padding, a white "Example" tag), the how-it-works step cards (112px tall, 16px padding, holding a miniature of the step: thumbnails, chips, or badged picks with a caption line).

### Inputs / Fields
- **Style:** 46px tall, 10px radius, Surface fill, hairline border, 16px text, gold caret, Ink 3 placeholder.
- **Focus:** border turns gold with a 3px Gold Wash halo; no outline. Elsewhere focus is a 2px gold outline offset 2px (3px on the landing).
- **Custom-vibe input:** the input on Paper inside the vibe card, with an 18px pencil icon at 13px from the left (40px text inset); once it holds text the border and icon turn ink.
- **Stepper:** a pill group (Paper, hairline, 3px inset) holding two 38px icon buttons around a Nunito 21px tabular value.
- **Segmented control / tone tabs:** a track with hairline and 3px inset (Surface in the app, Paper on the landing's Surface card); segments 36px (app) or 7px-padded (landing), 14 to 14.5px/600 Ink 2; the selected segment lifts onto Surface 2 with ink text and segment lift. The landing's caption tone tabs are real ARIA tabs (arrow keys move between Heartfelt, Witty and Poetic) swapping the caption below.

### Navigation
- **App:** a sticky translucent top bar: logo mark (34px) plus the Nunito wordmark on the left; the trial pill and a 40px theme toggle (moon / sun) on the right. No other navigation; the app moves between states (welcome, setup, results) through the dock action and sheets.
- **Landing:** the same translucent bar (86% ground) with a 34px mark and wordmark; the footer carries the mark (40px) with the wordmark and tagline, 15px Ink 2 section links from 760px (hover to ink), and a small primary "Try it free" on the right.

### Disclosure
Used for "How every photo scored" in the app and the landing FAQ: a `<details>` row with no marker, a 9px chevron drawn from two Ink 3 borders that rotates from down to up over 200ms ease-out. FAQ rows are 60px minimum, 18px/600 questions, hairlines above the first and between each, answers in Ink 2 at max 62ch.

### Pick Badge (signature)
A gold pill with a near-black tabular numeral marking a photo's place in the carousel, in the iOS Photos picker idiom. Sized to its photo: 26px (13.5px numeral) on the welcome example, 24px on the landing roll and carousel, 22px on grid tiles and pick-strip thumbnails, 20px in the step-card miniature; always top-right, inset 5 to 8px on photos or overhanging the corner by 6 to 7px on thumbnails and roll tiles, with badge lift. Badges arrive with a scale-from-0.4 settle (0.3 on the landing) over 550ms on the spring curve, staggered 45ms per position. Once results exist, unpicked grid tiles fade to 35% opacity and 0.4 saturation, and picked tiles gain a 2px inset gold outline, so the chosen set reads at a glance.

### Pick Strip (signature)
The results carousel's index: one 56 by 70px (4:5) thumbnail per pick, 10px radius, each carrying its 22px numbered gold badge overhanging the top-right corner. Inactive thumbnails sit at 55% opacity; the active one returns to full opacity and gains the pick ring. Opacity changes over 200ms. Tapping a thumbnail smooth-scrolls the carousel to that slide; scrolling the carousel moves the active state. The strip replaces any "1 / 5" count or per-slide badge.

### Roll Header and Grid Extras (setup)
"Your roll" in Title type with the count pill, a quiet Clear on the right, and an insight line in 15px Ink 2 beneath ("Reading 3 photos…", "No obvious repeats. Nice variety."). When on-device fingerprints find look-alikes (a difference hash plus an 8 by 8 centre colour thumbnail), the line becomes a Butter note with a Butter Line border, 12px radius, 7 by 12px padding and ink text ("4 look like repeats. TopFrame keeps the best of each."), and each look-alike tile gets a **Similar tag**: an 11px/600 white pill on 62% ink, bottom-left at 5px, led by a 12px layers icon. Tiles still being read are **pending tiles**: Surface 2 with a 1.4s linear shimmer sweeping a Surface band across. The grid ends in an **Add more tile**: a 1.5px dashed 22% ink border, a 22px plus and 12.5px/600 Ink 2 label; hover fills Butter with a gold border. The tile remove control is a 22px white circle on 42% ink holding a 14px close icon.

### Carousel Slots (setup signature)
The count control drawn as the carousel itself: 20 tappable 4:5 slots (one Instagram carousel) in a 10-column grid, growing by a row of 10 as the count passes each row, up to 50 (5px gap, 6px radius) under the stepper. Empty slots are 1.5px dashed ink at 18%; slots up to the chosen count fill with Gold Wash and a 1.5px gold border, scaling to 1.04 on the spring curve (350ms) with a 12ms stagger per slot; the slot at the chosen count is solid gold. Slots beyond the number of photos added are disabled at 35% opacity. Hover on an enabled slot turns its border gold. Tapping a slot sets the count; the stepper stays in sync.

### Progress Sheet (signature)
The waiting state, shown as a bottom sheet. A rotating status word (Title type) changes every 2.6s, enters with a 6px rise and 4px blur clearing over 450ms, and carries a light sweep: a moving mask over solid ink (1.8s linear loop), never coloured text. Beneath it, the progress bar IS the steps: four equal 6px pill segments (Score, Pick, Write, Check; 6px gaps) on Surface 2, each with a gold fill that grows by `scaleX` over 600ms ease-out, and its label underneath (13px). A done step is full gold with a Gold Ink label and a check glyph; the step(s) in progress have a bold ink label and a light sweep over the gold only; a step without a count (a single request: Pick, Write) creeps toward 90% over 24s until it returns; upcoming steps are empty with Ink 3 labels. Write runs alongside Check, so two segments can fill at once. Then a detail line that names the real work ("Picking 50 from your top 100, one per moment", "Checking faces up close · 12 of 50 · writing captions").

The edit bay above is live commentary from the AI's real results, never filler. Scoring: the viewfinder flips through the roll ("Taking a first look"). Picking (one request with nothing else to show): the best-scored photos play highest first, 1.5s each, under the crop marks, with the real score springing on at the bottom centre (ink chip, 15px/700 tabular, `--ease-spring`, 300ms delay) and the AI's scene description typing out underneath (14px Ink 2, 24ms a letter, blinking caret). Checking: each pick gets a gold sweep (a 34% Gold Wash band with a 2px gold edge, 900ms, the "working" sweep), then the real verdict stamps on top right after 750ms: "Looks great" with a check on gold (a confirmed pick), or "Eyes closed · swapping" on ink; the line under it says what happens next. Finished steps' checks pop on the spring curve. Under reduced motion the sweep and caret are hidden and chips appear without motion. A quiet full-width Cancel closes it. Under reduced motion the sweep is removed and all motion collapses.

### Self-Editing Roll (landing signature)
The landing hero is the product working. Twenty square photos in a roll (9px tiles, 4px gap) edit themselves as the visitor scrolls the 260svh track: near-duplicates are cut (30% opacity, greyscale, scale 0.9), then six picks earn the pick ring and a 24px badge in posting order, then unpicked keepers fade to 50%. Above the roll, the same shimmering status word as the progress sheet (Nunito 19px) walks "Reading your roll…" to "Ready to post.", which turns Gold Ink and stops shimmering, beside tabular counters (photos, near-duplicates cut, and a Gold Ink "picked"). When the edit finishes, a Surface post card (caption plus song, 14px radius) rises 12px into place over 500ms and the roll compacts from 4 to 5 columns on phones (and shrinks its 5×4 width on portrait tablets); each tile carries its own view-transition name so View Transitions animate the reflow over 500ms ease-out, run only when the roll's size actually changes. Finishing uses hysteresis (finish at 84% of the track, un-finish below 78%) so Safari's toolbar resizing the viewport can't flip the state back and forth. Roll width is capped by screen height so each state fits one phone screen; short phones hold 5 columns throughout. From 760px it is a 10 by 2 contact strip with a 6px gap. Without JavaScript or with reduced motion the page shows the finished edit. A 12.5px Ink 3 note labels it "Example roll · sample photos".

### Burst Prints (landing)
Four near-identical square photos shown as physical prints: 5px Paper border, 6px radius, print lift, fanned at -6°, -2°, 3° and 7° with overlapping offsets. On hover they settle flat over 400ms on the spring curve. A 14px Ink 3 line beneath poses the problem ("Same sunset, four times. Which one?").

### Pricing Plans (landing)
Two cards, stacked on phones and side by side from 760px: 22px corners, 24px padding, 14px internal gap. Free sits on Surface with a hairline and a primary block button; Pro sits on Butter with Butter Line and a secondary block button, with an availability chip in its heading. Prices are Nunito 800 at 44px, tabular, with an Ink 2 period. Feature lists use a drawn checkmark (two 2px Ink 2 borders rotated -45°), not an icon font.

### Pro Sheet
Title type heading, Ink 2 lede, three benefit rows each led by a 24px Gold Wash circle holding a 16px Gold Ink check, then the price in Nunito at 32px (tabular) with an Ink 2 period. An availability chip beside the price, a 14px Ink 2 note line that says plainly what is and isn't live, and a full-width primary button that simply closes the sheet.

### Sheets
Built on the native `<dialog>`. Bottom-anchored on phones (22px top corners, max 92dvh, sheet lift, scrim backdrop), centred 460px panels with all corners rounded from 640px. Open with a 40px rise and fade over 420ms on the shared ease-out; backdrop fades over 300ms. A 40px close icon button sits top-right. The photo preview variant goes full black with a translucent close.

### Toast
An ink pill with ground-coloured 15px/600 text and float shadow, centred above the bottom safe area; it rises 16px into place over 350ms.

### Iconography
One drawn family: 24px viewBox rendered at 20px (16px inline, 15px in pills), `currentColor` stroke at 1.75, round caps and joins, no fills. Icons inherit text colour; gold icons appear only inside Gold Wash wells or gold buttons. Lists lead with a drawn icon rather than a numbered circle: the welcome how-it-works rows use a 20px Ink 3 icon in a 22px column with a 12px gap.

### Motion
Two curves. `--ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`) for everything that moves into place: sheets, toast, progress, roll states, view transitions, disclosure chevrons. `--ease-spring` (`cubic-bezier(0.34, 1.56, 0.64, 1)`) only for the small playful moments: pick badges settling, button and chip presses, carousel slots filling, burst prints settling. Colour and background transitions run 150 to 200ms; arrivals 350 to 600ms. `prefers-reduced-motion` collapses every animation and transition to near-zero, removes the shimmer, and shows the landing roll finished.

## Do's and Don'ts

### Do:
- **Do** keep gold to picks, the next action and progress; put gold text on light grounds in Gold Ink, never in Pick Gold.
- **Do** set text on gold in Gold Shadow (`on-gold`), never white.
- **Do** keep Butter for showcase surfaces and small good-news touches, and Surface for working ones.
- **Do** set headings, wordmark, status words and prices in Nunito with `--display-weight` and `--display-tracking`; keep body, buttons and labels on the system stack.
- **Do** make every control a full pill and every touch target at least 36px (46px for primary actions, 56px in the dock).
- **Do** use the tabular-numeral treatment on every changing number.
- **Do** separate surfaces with a tonal step plus a 1px hairline; save shadow for things that float.
- **Do** use the spring curve only for badges, presses, slots and prints; ease everything else out.
- **Do** draw empty "fill me" states as 1.5px dashed ink outlines (carousel slots, the Add more tile).
- **Do** sit controls on Paper when they live inside a Surface card.
- **Do** crop photos to fixed ratios (1:1 grid and roll, 4:5 carousel and pick strip) with `object-fit: cover`, on a Surface 2 placeholder.
- **Do** draw new icons in the existing family: 24px grid, 1.75 stroke, round caps and joins, `currentColor`.
- **Do** ship light first; define every app colour for the opt-in dark theme too and test both. Photo overlays stay white on translucent black in either theme.
- **Do** label illustrative content as an example (the neutral "Example" tag, "sample photos" notes), since no real proof exists.

### Don't:
- **Don't** use Instagram's gradient, logo or trade dress, or any decorative gradient on UI surfaces; the dock fades and the "working" shimmer sweeps (status word, pending tiles) are the only gradients.
- **Don't** introduce a second accent hue; selection that isn't an AI pick (chips, segments, tabs) is neutral, and new chip states shouldn't add gold.
- **Don't** make it more playful than type, butter and spring: no stickers, emoji icons, extra colours, or tilted controls and cards. Rotation belongs to photo prints only.
- **Don't** use emoji or filled/glyph icon sets as interface icons.
- **Don't** load any web face other than the self-hosted Nunito, or set body copy and buttons in it.
- **Don't** follow the system dark preference or put the landing in dark; dark is the app's explicit opt-in.
- **Don't** add shadows to cards, plans, chips or inputs.
- **Don't** colour the status word while it works; its shimmer is a mask over solid ink, and only the finished "Ready to post." turns Gold Ink.
