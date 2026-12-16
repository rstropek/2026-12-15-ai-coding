---
name: Wichteln
description: The family is one glockenspiel, every person a lacquered bar with a tone, passed from hand to hand on one phone.
colors:
  frame: "#1d2f9c"
  deep: "#14206f"
  rail: "#4a5fd6"
  pale: "#e4eaff"
  ink: "#0d1445"
  soft: "#3b4478"
  mist: "#cdd6ff"
  white: "#ffffff"
  key: "#ffc91f"
  key-hover: "#ffdb66"
  key-disabled: "#33429f"
  tone-c: "#ff5a4a"
  tone-d: "#ff9a2e"
  tone-e: "#ffd338"
  tone-f: "#a5dc55"
  tone-g: "#2fc796"
  tone-a: "#55c8ff"
  tone-h: "#b78bff"
  alarm: "#ff5a4a"
  alarm-deep: "#c71f10"
  slot-line: "#8d9df0"
  divider: "#b9c4f2"
  segment-track: "#c8d3ff"
typography:
  display:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "92px"
    fontWeight: 900
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 900
    lineHeight: 1.1
  name:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 900
    lineHeight: 1.15
  action:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.15
  body:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.2
rounded:
  chip: "6px"
  field: "7px"
  plate: "10px"
  button: "12px"
  large: "22px"
spacing:
  bar-gap: "5px"
  key-gap: "8px"
  stack: "10px"
  form-gap: "14px"
  gutter: "16px"
components:
  button-primary:
    backgroundColor: "{colors.key}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "10px 20px"
    height: "58px"
    width: "100%"
  button-primary-hover:
    backgroundColor: "{colors.key-hover}"
  button-primary-disabled:
    backgroundColor: "{colors.key-disabled}"
    textColor: "{colors.mist}"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "8px 18px"
    height: "48px"
  name-field:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0 12px"
    height: "48px"
  key-bar:
    backgroundColor: "{colors.tone-c}"
    textColor: "{colors.ink}"
    typography: "{typography.name}"
    rounded: "{rounded.plate}"
    padding: "4px 10px"
    height: "60px"
  round-bar:
    backgroundColor: "{colors.tone-c}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.field}"
    padding: "6px 0 8px"
  round-bar-waiting:
    backgroundColor: "{colors.frame}"
    textColor: "{colors.white}"
  turn-plate:
    backgroundColor: "{colors.tone-c}"
    textColor: "{colors.ink}"
    rounded: "{rounded.large}"
    padding: "12px 16px 14px"
  name-chip:
    backgroundColor: "{colors.tone-c}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "1px 9px 3px"
  chapter-strip:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.mist}"
    typography: "{typography.label}"
    padding: "10px 6px 10px 10px"
  confirm-sheet:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    padding: "26px 16px 20px"
---

# Design System: Wichteln

Source of truth: the click dummy `spec/2026-12-16-wichteln-v2.html`. The tokens live there for now, in its `:root`, its rules and its `COLORS` array; the Next.js app is still a starter and contains none of them. Token names that do not exist as custom properties in the dummy (the tones, surfaces and states) were assigned here. The dummy's side panel, "Wechseln" toolbar and phone bezel are a presentation harness and not part of this system.

## Overview

**Creative North Star: "The Family Glockenspiel"**

The family is one instrument. Each person is a bar with a colour and a tone, and the round is played through bar by bar. The same bar returns at every scale: a row in the name list, a slim upright bar in the round, a chip in a rule, and a plate that fills the screen when it is that person's turn.

A deep blue instrument frame holds everything, so the lacquered bars carry the colour and the single yellow button carries the action. Bars are flat colour with white screws and one soft shadow. The Wichtel are illustrated SVG figures with a dark contour; each plays an instrument, sings or dances.

The mood is playful and loud in colour, calm in structure: a chapter strip above, the current task in the middle, the main action below. It rejects the red-and-snow Christmas app and anonymous progress dots.

**Key Characteristics:**

- Seven scale colours, C to H, starting again at the octave
- Ink text on every tone, white text on the blue frame
- One typeface, Rubik, with black weight for names and headings
- Bars that get shorter towards the high notes, on visible rails
- One yellow primary button in a fixed footer
- Illustrated musicians, a notes-and-ribbon gift, and motion that strikes, unties and leaps

## Colors

Lacquered rainbow bars on a deep blue instrument, with ink as the one dark text colour.

### Primary

- **Instrument Blue** (`frame`): the shell of every screen in the three chapters, and the selected half of the segmented control.
- **Mallet Yellow** (`key`): the main button, and text selection. It lightens on hover (`key-hover`) and becomes muted blue when disabled (`key-disabled`).

### Secondary

The scale identifies people by their position in the list; it does not signal status.

- **C Red** (`tone-c`), **D Orange** (`tone-d`), **E Yellow** (`tone-e`), **F Green** (`tone-f`), **G Teal** (`tone-g`), **A Sky** (`tone-a`), **H Violet** (`tone-h`): bars, plates, chips, confetti and gift paper. Person eight is red again, one octave higher.

### Tertiary

- **Alarm** (`alarm`): the 3px ring around an invalid name field. It has the same value as C Red, so it is always accompanied by an icon and a written message.
- **Deep Alarm** (`alarm-deep`): the blocking icon on a white status box.

### Neutral

- **Night Blue** (`deep`): chapter strip and footer, one step darker than the frame.
- **Rail Blue** (`rail`): the rails behind the bars and the chapter line.
- **Pale Field** (`pale`): the rules area and the whole Organisation area, where reading and editing happen.
- **Ink** (`ink`): text on tones, yellow, pale and white; outlines of secondary buttons, selects and figures.
- **Soft Ink** (`soft`): secondary text on pale surfaces.
- **Mist** (`mist`): secondary text on blue surfaces.
- **White** (`white`): headings on blue, screws, fields, secondary buttons and the confirmation sheet.
- **Slot Line** (`slot-line`): dashed outline of a free place. **Divider** (`divider`): 1px lines between rules and sections on pale. **Segment Track** (`segment-track`): the unselected ground of the segmented control.

### Named Rules

**The Opener's Colour Rule.** An open gift uses only the opener's colour: the plate is their tone, and the gift paper and ribbon are calculated from their position. The recipient appears as a name and a figure, never through their bar colour or tone, and every reveal plays the same neutral C major chord.

**The Octave Rule.** Colour and tone come from list position, `index % 7`. Never add an eighth colour; repeat the scale. Colour alone therefore does not identify a person, so the name is always written on the bar.

**The Ink on Lacquer Rule.** Text and icons on any tone are ink, never white. All seven pairs reach at least 5.6:1.

## Typography

**Display / Body / Label Font:** Rubik (with system-ui, sans-serif), variable weight, embedded in the dummy under the SIL Open Font License.

Rounded corners and a very heavy black weight make names look like part of the toy instrument. Weight and size create the hierarchy; there is no second family.

### Hierarchy

- **Display** (900, 34 to 92px, 1.02): the name on a turn plate. The token records the upper limit. The size is calculated from the longest word and also capped at 11% of the phone height. The fixed line "Pack dein Geschenk aus" uses the same role at up to 40px.
- **Headline** (900, 32px, 1.1): the question or statement of a screen. The closing screen uses 38px.
- **Title** (900, 24px, 1.1): sections and confirmation questions.
- **Name** (900, 19px, 1.15): a person in the name list.
- **Action** (700, 20px, 1.15): the main button. Secondary buttons use 17px at the same weight.
- **Body** (500, 17px, 1.4): explanations, limited to 36 to 40 characters per line. Hints use 15px, status messages 16px.
- **Label** (700, 14px, 1.2): chapter names and names on round bars. The instrument line under a name uses 14px at body weight.

Headings have slightly wider word spacing (0.08em) and balanced line breaks. The lead-in on a turn plate ("Gib das Handy an") is 21px bold, directly above the name in the same heading.

### Named Rules

**The Name Is the Headline Rule.** On a turn, the largest type on the screen is a person's name. Long names shrink to fit and may wrap; they are never cut off on the turn plate.

## Layout

Designed for one portrait phone (390 by 844px) and checked down to 320px wide. Each chapter screen has three zones: a fixed chapter strip, one flexible working area, and a footer (12px 16px 20px padding) with at most a short status and the main action. The drawing animation has no footer. Organisation replaces the chapter strip with a "Zurück zur Runde" header.

The side gutter is 16px; turn plates go wider, with 12px. Name bars are 8px apart and round bars 5px. Only the working area scrolls; personal turns and the closing screen fit without scrolling.

Name bars taper in width from 100% to 80%, distributed over at least eight places so that a small group still reads as the start of a scale. Round bars taper in length from 100% to 80%, and to 66% on the large instrument, over at least six places. Round bars are at most 60px wide. Above eight people they use single-line names, shortened with an ellipsis where needed; the full name remains on the turn plate.

Adaptation uses the phone container, not the window: below 700px height the instrument, figures and headings get smaller; below 600px the decorative screws on plates disappear too; below 350px width chapter labels become 13px.

### Named Rules

**The Three Chapters Rule.** Vorbereiten, Herumreichen and Feiern stay visible throughout the round, with past, current and future distinguished by shape as well as colour.

**The Separate Desk Rule.** Organisation is its own pale area. Link to it only from the handover and closing screens, never while a gift is closed or open.

## Elevation & Depth

Flat colour with little depth. Blue tonal steps separate strip, working area and footer. Only bars, and buttons that are bars, sit above the frame.

### Shadow Vocabulary

- **Bar** (`box-shadow: 0 4px 9px -2px rgba(13, 20, 69, .45)`): every bar and turn plate.
- **Current bar** (`box-shadow: 0 0 0 3px #fff, 0 6px 10px rgba(13, 20, 69, .5)`): whose turn it is, raised by 5px.
- **Waiting bar** (`box-shadow: inset 0 0 0 2px <tone>`): an outline in the person's tone on the blue frame, without elevation.

Confirmation sheets have no shadow; a veil (`rgba(13, 20, 69, .72)`) separates them from the screen.

### Named Rules

**The Flat Lacquer Rule.** A bar is one flat colour with one soft shadow. No bevels, gradients or gloss.

## Shapes

Small, even corners like cut metal bars: chips 6px, fields and round bars 7px, name bars 10px, buttons 12px. Large surfaces use 22px: the turn plate on all corners, the confirmation sheet only at the top. Large-instrument bars use 9px and selects 10px.

White round screws with a slanted ink slot mark a bar's ends; each slot has a different angle. A dashed 2px outline means a free place. A solid 2px ink outline marks secondary buttons and selects on light surfaces. Interface icons are 24-unit line SVGs with round caps and a stroke of 3.

## Components

### Buttons

Large, plain and easy to hit.

- **Primary:** full width, 58px high, yellow with ink text, 12px corners. Hover lightens, press moves down 2px, disabled changes to muted blue with mist text. A disabled label says what is missing where possible ("Noch 2 Personen").
- **Secondary:** white with a 2px ink outline, at least 48px high (54px in sheets). Hover is `#f1f4ff`, press is mist.
- **Link:** bold and underlined (2px, 3px on hover) with a 44px touch height.
- **Icon button:** 44 by 44px, 24px icon.
- **Focus:** a 3px outline with 3px offset, white on blue and ink on light or lacquered surfaces. Buttons inside a bar place it 2px inwards.

### Name Bar

The glockenspiel grows with the family. A bar holds screws, the Wichtel (54px), name, instrument and tone, and a remove button. Tapping the figure changes the instrument. A new bar is struck once when it appears.

### Name Field

The next free bar on the rails: a dashed outline around a white 48px field and a "Dazu" button. An error adds the alarm ring and an icon with a message directly below.

### Round Glockenspiel

Progress and cast in one. Filled with a check means finished, white ring and raised means now, outlined means still to come. Each state also has text for screen readers. At the end the figures stand on the large bars, and each bar can be played.

### Turn Plate

The person's own bar fills the working area: screw, lead-in, large name, figure or gift, screw. It rises into place in 0.45s.

### Gift

A two-tone box with notes on the paper and a bow. It nudges now and then while closed. Tapping unties the bow, throws off the lid and raises the recipient's figure; the name follows after 0.8s. The gift itself is the control, so the footer gives an instruction instead of a button.

### Wichtel

One SVG construction with varied clothing, hat, face, hair and skin tone. A 2-unit ink contour surrounds the whole silhouette. The eight activities are violin, guitar, flute, singing, drum, trumpet, accordion and dancing.

### Name Chips

A person's name on their tone with 6px corners. Used in rule sentences and in the overview behind the spoiler warning. Chips are not buttons and have no shadow.

### Rule Controls

A two-part segmented control (44px, selected half blue) and two 52px selects form a sentence. Contradicting rules carry an ink "Widerspruch" tag; the footer explains the conflict in a white status box.

### Navigation

The chapter strip shows three stops on a rail: a white disc with a check for past, a white bar with two dots for current, an empty ring for future. It shows progress and is not clickable. The sound switch sits beside it.

### Confirmation Sheet

A white sheet from the bottom, 22px top corners, over the ink veil. The safe choice is the yellow button and comes first; the consequential choice is secondary. Escape or tapping the veil cancels.

### Motion

Motion imitates the instrument. Movements settle quickly with `cubic-bezier(.16, 1, .3, 1)`: a strike takes 0.42 to 0.5s, a plate 0.45s, a sheet 0.32s. With reduced motion, animations end immediately, confetti is hidden and the draw shows a still instrument for 1.4s.

## Do's and Don'ts

### Do:

- **Do** colour a person by list position everywhere their bar or chip appears, and restart at C Red after H Violet.
- **Do** write the name on every bar, because colours repeat from the eighth person.
- **Do** use ink (`#0d1445`) on all tones and on yellow.
- **Do** keep one yellow main button per screen in the footer, or in the confirmation sheet for the safe choice.
- **Do** keep touch targets at least 44px high.
- **Do** keep setup quiet and save the largest type and strongest movement for turns, the reveal and the finale.
- **Do** show state through shape, icon or text as well as colour.

### Don't:

- **Don't** hint at the recipient through background colour, gift colour or sound on the reveal.
- **Don't** link to Organisation from the closed or open gift.
- **Don't** add bevels, gradients or gloss to bars.
- **Don't** replace the round glockenspiel with anonymous progress dots.
- **Don't** turn the shell into a red-and-snow Christmas theme.
- **Don't** put white text on a tone.
- **Don't** carry the dummy's side panel, toolbar or phone bezel into the app.
