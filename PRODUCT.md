# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Import professionals (customs brokers, importers, forwarders) who look up a GTİP code, check its duty rates, and estimate the import tax burden for a shipment. Secondary audiences not confirmed.

## Product Purpose
GTİP Tarife Bilgi lets people query the Turkish Customs Tariff Schedule (GTİP) and related tax information, and compute an approximate tax burden. Success: a user finds the right code quickly and leaves with a clearly caveated estimate.

## Positioning
One place to find a code by number or goods name and see the approximate duty and tax burden, free and public, with each calendar year's edition kept as its own Cetvel Sürümü. It is explicit about what it does not compute (conditional rates are never guessed).

## Operating Context
Data comes from the tariff-back Django REST API (OpenAPI in `openapi/openapi.json`). The tariff tree is Section (Bölüm) → Chapter (Fasıl) → Heading (Pozisyon) → Subheading (Alt Pozisyon) → GTİP. Only the current edition (Geçerli Sürüm) is shown. Rates come from lists I–IV of the İthalat Rejimi Kararı. Stack: TanStack Start (React 19, SSR), Tailwind 4, shadcn/Radix, Biome, Sentry on the server with personal data off.

## Capabilities and Constraints
- Browse by section, chapter and GTİP page; search by code or goods name (/ara); Gümrük Vergisi rates by Menşe Grubu; tax calculator (CIF in TL, KDV chosen by the user, optional İGV entered by the user).
- Not computed: EMY, Damga Vergisi, ÖTV, surveillance and anti-dumping. Conditional, footnoted or compound rates are not estimated.
- Rates have not been verified against the Resmî Gazete text.
- UI is Turkish only; every string lives in `src/lib/messages.ts`. Light, dark and system themes.

## Brand Commitments
Name: "GTİP Tarife Bilgi". Never imply official or binding status; the non-binding disclaimer stays in the footer and on /hakkinda.

## Evidence on Hand
No testimonials, usage data or case studies; do not fabricate any. Real content is the tariff data served by the API.

## Product Principles
- Never overstate: every figure is an estimate and says what it excludes.
- Findable in seconds: code or goods name to the right GTİP with minimal steps.
- Source is visible: show where each rate and amount comes from (data, user choice, user input, computed).
- Public pages are server-rendered and indexable.

## Accessibility & Inclusion
Target WCAG 2.1 AA: keyboard navigation, visible focus, sufficient contrast in light and dark themes, skip link.
