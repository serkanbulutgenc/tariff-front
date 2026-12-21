---
version: 1
slug: "src-routes-index-tsx"
primary_target: "src/routes/index.tsx"
related_targets: []
---

# Surface brief: whole site (public tariff pages, posts, profile, admin)

Mode: operate. Audience: import professionals. Job: find a GTİP code, read rates, estimate tax, keep codes/lists/history, read related posts; admin manages posts, users, data/editions.
Scope: front-end only. Posts, auth, profile, admin use typed mock data (synthetic) in src/lib/mock behind a thin store; tariff data stays on the real API.
Constraints: PRODUCT.md (non-binding, never look official, WCAG AA, SSR public pages, Turkish strings in messages.ts).

## Direction contract

THESIS: A customs declaration set (pale blue, green and pink copies) turned into a working tool. It refuses the white-card-and-blue-accent tax-tool default and refuses to read as an official document.
OWN-WORLD: Ink-navy print on tinted copy grounds (blue, green, pink), hairline-boxed cells with small-caps labels inside the top-left corner, GTİP codes in comb cells, a red rubber stamp reading "Bilgi amaçlıdır" (uppercased in CSS). Archivo for text, a monospace for codes and amounts. Standard web controls only.
STORY: Visitor types a code or goods name, lands on the code, reads rates in the blue copy, calculates in the green copy, reads related posts in the pink copy, saves to a list. Registered users manage lists and history; admins manage posts, users, editions.
FIRST VIEWPORT: Header on every page: brand comb, Yazılar and Hakkında links, theme select, account links, and a full-width search box on its own row. Below it the home page opens with the edition, the page title and the stamp, then a blue-copy sheet listing the 21 sections beside a pink-copy sheet of the latest posts. Primary action is the header search button.
FORM: Declaration set, IMPECCABLE'S PICK card, chosen by the user. seed: 4daf66035199b76d
FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
