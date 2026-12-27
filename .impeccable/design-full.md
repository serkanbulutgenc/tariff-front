---
name: GTİP Tarife Bilgi
description: A customs-declaration set turned into a working tariff tool: ink-blue print on blue, green and pink copies.
colors:
  ink-blue: "oklch(0.27 0.07 265)"
  ink-blue-action: "oklch(0.37 0.13 265)"
  copy-ground: "oklch(0.955 0.016 245)"
  sheet-white: "oklch(0.992 0.005 245)"
  copy-blue: "oklch(0.93 0.035 240)"
  copy-green: "oklch(0.94 0.04 150)"
  copy-pink: "oklch(0.94 0.035 18)"
  stamp-red: "oklch(0.5 0.19 27)"
  form-line: "oklch(0.8 0.03 255)"
  control-line: "oklch(0.55 0.07 262)"
  muted-ink: "oklch(0.46 0.05 262)"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.15
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.2
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    letterSpacing: "0.06em"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "1rem"
    fontWeight: 700
    letterSpacing: "0.04em"
    fontFeature: "tnum"
rounded:
  sm: "1px"
  md: "2px"
  lg: "3px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "20px"
  page: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink-blue-action}"
    textColor: "{colors.sheet-white}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "8px 16px"
  button-outline:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.ink-blue}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "8px 16px"
  input:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.ink-blue}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "4px 12px"
  sheet:
    backgroundColor: "{colors.sheet-white}"
    rounded: "{rounded.lg}"
    padding: "20px"
  sheet-label:
    backgroundColor: "{colors.copy-blue}"
    typography: "{typography.label}"
    padding: "8px 16px"
---

# Design System: GTİP Tarife Bilgi

## Overview
**Creative North Star: "The Declaration Set"**

A customs declaration comes as a set of copies: pale blue, green and pink, each boxed into labelled cells. This system keeps that grammar and makes it work as a screen. Every area of a page is a boxed sheet with a label strip on top, and the strip's tint says which copy it is. Blue is for reading the tariff, green for calculating, pink for notes, warnings and posts. Type is ink-blue print on a faintly tinted ground.

The set must never pass for an official document. A red rubber stamp reading "BİLGİ AMAÇLIDIR" sits on rate and result sheets and in the footer, and no box carries an official form number. Controls are plain web controls. The world supplies type, palette, density and one signature move: the GTİP shown in comb cells.

**Key Characteristics:**
- Hairline-boxed sheets with small-caps label strips; square corners.
- Three copy tints, each tied to a job, never decorative.
- GTİP codes always in comb cells or monospace, with tabular figures.
- A stamp marks every figure as informational.
- Dense, scannable tables; no shadows.

## Colors
Ink-blue print on cool, faintly tinted paper, with three copy tints and one stamp red.

### Primary
- **Ink Blue** (oklch(0.27 0.07 265)): body text and headings. Brightens to a pale blue-white in dark theme.
- **Action Ink** (oklch(0.37 0.13 265)): primary buttons, selected states, links on hover.

### Secondary
- **Blue Copy** (oklch(0.93 0.035 240)): tariff reading sheets, active nav item.
- **Green Copy** (oklch(0.94 0.04 150)): calculator and calculation history.
- **Pink Copy** (oklch(0.94 0.035 18)): disclaimers, posts, destructive areas, footer.

### Tertiary
- **Stamp Red** (oklch(0.5 0.19 27)): the stamp only, plus destructive controls.

### Neutral
- **Copy Ground** (oklch(0.955 0.016 245)): page background.
- **Sheet White** (oklch(0.992 0.005 245)): the sheet surface and every input.
- **Form Line** (oklch(0.8 0.03 255)): hairline borders and row dividers.
- **Control Line** (oklch(0.55 0.07 262)): input and select outlines, kept at 3:1.
- **Muted Ink** (oklch(0.46 0.05 262)): secondary text.

### Named Rules
**The Copy Rule.** A tint means a job: blue reads, green calculates, pink warns or publishes. Never use a tint for decoration.
**The One Red Rule.** Red belongs to the stamp and to destruction. It is never an accent.

## Typography
**Display / Body / Label Font:** Archivo (variable, self-hosted), sans-serif fallback. **Code Font:** JetBrains Mono (variable, self-hosted) for codes, rates, amounts and emails.

### Hierarchy
- **Display** (800, 2.25rem, 1.15): page titles.
- **Title** (800, 1.5rem): section and area titles.
- **Body** (400, 1rem, 1.5): running text, as wide as its container; no character-measure cap.
- **Label** (700, 0.75rem, 0.06em, uppercase): sheet label strips.
- **Code** (mono 700, tabular figures): GTİP, percentages, amounts.

## Layout
Pages sit in a 72rem container with 1rem to 2rem side padding. Content pages use a main column plus a 20 to 22rem side column (save panel, related posts, latest posts) at 1024px and up. Profile and admin use a 13rem side nav that becomes a horizontal strip below 768px. Spacing runs on 8, 16, 20 and 24px steps; sheets stack with 24px gaps.

## Elevation & Depth
No shadows. Depth is a 1px hairline and a tint change between ground, sheet and label strip. Focus is a 2px ring offset 2px.

## Shapes
Square, form-like: 1 to 3px corners. Comb cells are divided by 1px rules. The stamp is a 2px outline tilted 2 degrees; it is the only rotated element and never a control.

## Components
### Sheet
A bordered white box with a tinted label strip. The strip holds the heading and, at right, a count or small action. Body padding is 16px (20px from 640px).
### Comb
A GTİP split by its dots into cells, monospace bold, 1px dividers; shown on code pages and in lists.
### Buttons
Primary: Action Ink fill, white text, 40px tall, 2px corners, semi-bold. Outline: white fill, Control Line border, tinted hover. Destructive: outlined red, fills red only on hover, always set apart from neighbouring actions.
### Inputs
White cell, Control Line border, 40px tall, ring on focus, red border and message on error.
### Navigation
Top bar on white with the brand comb, links, theme select and account links; the search box takes its own row. Area nav items are bordered pills that take Blue Copy when current.
### Tables
Hairline rows, sticky-free, scroll horizontally inside the sheet on narrow screens; figures right-aligned in mono.
### Stamp
Red outline, uppercase, tilted. Reads "Bilgi amaçlıdır".

## Do's and Don'ts
### Do:
- **Do** tint a sheet's label strip by its job (blue, green, pink).
- **Do** set codes, rates and amounts in JetBrains Mono with tabular figures.
- **Do** keep destructive actions alone, below the content they affect, outlined until hovered.
- **Do** keep a page's facts from the API; never invent figures, posts or users to fill a sheet.
### Don't:
- **Don't** add shadows, gradients or glass.
- **Don't** put official-looking form numbers or seals on any sheet.
- **Don't** use red for anything but the stamp and destruction.
- **Don't** nest sheets inside sheets.
