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

<!-- impeccable:design-map -->
Name: GTİP Tarife Bilgi
Colors: primary: ink-blue oklch(0.27 0.07 265); secondary: copy-blue oklch(0.93 0.035 240); tertiary: stamp-red oklch(0.5 0.19 27); secondary: copy-green oklch(0.94 0.04 150) (+1 more in the sidecar)
Fonts: Archivo (display, title, body, label); JetBrains Mono (code)
Type sizes: display 2.25rem, title 1.5rem, body 1rem, label 0.75rem, code 1rem
Spacing: sm 8px, md 16px, lg 20px, page 32px
Radius: sm 1px, md 2px, lg 3px
North Star: "The Declaration Set"
Rules:
- The Copy Rule. A tint means a job: blue reads, green calculates, pink warns or publishes.
- The One Red Rule. Red belongs to the stamp and to destruction.
Don't:
- Don't add shadows, gradients or glass.
- Don't put official-looking form numbers or seals on any sheet.
- Don't use red for anything but the stamp and destruction.
- Don't nest sheets inside sheets.
Do:
- Do tint a sheet's label strip by its job (blue, green, pink).
- Do set codes, rates and amounts in JetBrains Mono with tabular figures.
- Do keep destructive actions alone, below the content they affect, outlined until hovered.
- Do keep a page's facts from the API; never invent figures, posts or users to fill a sheet.
Components (8): Sheet, Comb, Buttons, Inputs, Navigation, Tables, Stamp, Primary Button
Full: .impeccable/design-full.md (read a section when you need its detail)
