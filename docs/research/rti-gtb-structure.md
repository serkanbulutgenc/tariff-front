# GTB Bağlayıcı Tarife Bilgisi (BTB / RTI) list: structure, volume, terms

Research for serkanbulutgenc/tariff-infra#129 (map #128). Facts only, no design decisions.
Read on 2026-12-23 with a GET-only web-fetch tool: 5 requests, read-only, one site (`uygulama.gtb.gov.tr`).
Each claim is tagged with the URL it came from. **Fetched through a summarising fetch tool, not raw HTML**, so markup details (hidden fields, exact IDs) are as reported by that tool and should be re-checked against raw HTML before building on them.

## What could NOT be determined (and why)

The tool can only issue GET requests. The list paginates and opens details by ASP.NET postback (POST), so these were not observable:

- Page 2+ of the list, total page count, total record count.
- Any detail page (fields, attachments, status).
- Page size beyond page 1 (page 1 showed 20 rows).
- Whether any JSON/XHR endpoint exists beyond what the HTML references (none referenced).
- GTİP formats other than 12-digit (only page 1 seen; 20 rows).
- Rate limits (none stated; none probed).
- Change rate (only one date snapshot; see "Volume hints").

No workaround was attempted (no scraping of postbacks, no endpoint guessing).

## Pages

| Page | URL | Role |
|---|---|---|
| Home | `https://uygulama.gtb.gov.tr/BTBBasvuru/main_page2.aspx` | Menu: "BTB Sorgulama İşlemleri" and "BTB Başvuru İşlemleri" (both postback links) |
| List ("Geçerli Kayıtlar") | `https://uygulama.gtb.gov.tr/BTBBasvuru/Btbler` | Paged grid of BTB records |
| Search | `https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama` | Search form; no results table visible on GET |

Evidence: the three pages above, as fetched.

## List page (`Btbler`)

- Technology: ASP.NET WebForms GridView, control `ctl00$ContentPlaceHolder1$GridView1`. A "Liste Görünümü / Fotoğraf Görünümü" toggle is present (not explored).
- Columns (4): `DETAY` (BTB number as a postback link), `GTIP`, `EŞYANIN TANIMI` (description, truncated with `...`), `GEÇERLİLİK BAŞLAMA TARİHİ` (`DD/MM/YYYY`).
- Page 1 rows (first 5, as shown):

| DETAY (BTB no) | GTIP | EŞYANIN TANIMI (truncated) | Validity start |
|---|---|---|---|
| TR060000260028 | 850440839019 | SMARTGİFT MARKA SPS-C605S MODE ... | 22/12/2026 |
| TR060000260029 | 850440839019 | SMARTGİFT MARKA SPS-C3010 MODE ... | 22/12/2026 |
| TR350000260083 | 820740109000 | "Sakai marka G98734 model Tapp ... | 22/12/2026 |
| TR350000260085 | 392690979029 | safeTmade marka, WB/5 su balon ... | 22/12/2026 |
| TR350000260088 | 841590009019 | ''37060439 parça kodlu 4YV Ser ... | 22/12/2026 |

- Descriptions can start with stray quote characters (`"`, `''`) and are truncated in the list.
- No status column, no end/expiry date column, no attachment column on the list.
- No terms-of-use text or notice on the page; only "best viewed at 1280 x 1024".

## Pagination mechanics

- Not URL-driven. Page links are `javascript:__doPostBack('ctl00$ContentPlaceHolder1$GridView1','Page$N')`.
- Pager shows pages 1 to 10, then `...` targeting `Page$11`. Total pages/records not displayed.
- Page 1 had 20 rows (controls `ctl02` to `ctl21`).
- Implication stated by the evidence only: a client has to POST back with ASP.NET state (`__VIEWSTATE`, `__EVENTTARGET=…GridView1`, `__EVENTARGUMENT=Page$N`, and typically `__EVENTVALIDATION`). The fetch tool did not return the hidden fields, so their presence/size is unverified.

## Machine-readable endpoint

None found. The HTML references only `__doPostBack` handlers, `WebResource.axd`, images (`images/yeni_logo.png`, `images/loading.gif`), and the pages above. No JSON/XHR/API/RSS URL appears. Not exhaustively probed (e.g. `.asmx`, `/api`), by design.

## Detail page

Each BTB number is a postback (e.g. `ctl00$ContentPlaceHolder1$GridView1$ctl02$btn`), so there is no direct URL. Fields on the detail page **not observed**. The search form hints at fields that exist in the data model: Gümrük İdaresi, BTB No, Geçerlilik Başlangıç Tarihi, GTİP, Sınıflandırmanın Gerekçesi, Eşyanın Tanımı.

## Search form (`BtbWebArama`)

Inputs: Gümrük İdaresi (dropdown, seven options, from Gümrükler Genel Müdürlüğü to Orta Akdeniz Gümrük ve Ticaret Bölge Müdürlüğü), BTB No, Geçerlilik Başlangıç Tarihi, Gtip Numarası (no mask/length/example), Sınıflandırmanın Gerekçesi (keywords), Eşyanın Tanımı (keywords), Herhangi Biri/Hepsi, Geçerlilik Başlangıç Yılı (dropdown 2026 down to 2020). Keywords are comma-separated, no quotes, case-insensitive (example `CEP TELEFONU,BİLGİSAYAR`).

## BTB number format (inferred from 5 rows, unverified)

`TR` + 4 digits + `0000` + 2-digit year (`26`) + 4-digit sequence, e.g. `TR060000260028`, `TR350000260083`. The 4-digit prefix differs between rows (`0600`, `3500`), consistent with an issuing customs administration code, but that mapping is not documented on the pages read. The `26` matches 2026 validity; the page's year dropdown starts at 2020.

## GTİP formats

- All 5 rows seen: 12 digits, no dots/spaces (e.g. `850440839019`), repeated across rows (`850440839019` twice).
- Not observed: shorter codes, several codes per BTB, dotted formatting. Undetermined.

## Status / validity

- List shows only the validity **start** date. No end date, no status field on the list or search form.
- The list page is labelled "Geçerli Kayıtlar" (valid records) in the navigation, so it presumably shows only currently valid BTBs; how revoked/expired ones appear (or disappear) is not stated.
- The year filter 2020 to 2026 suggests the online record set begins around 2020; unconfirmed.

## Volume hints

- No count is shown. Page 1 is all dated 22/12/2026 (the day before the read), with BTB sequence numbers in the 0083 to 0088 range for prefix `3500` and 0028/0029 for `0600`, i.e. sorted newest-first and new records arriving on at least a daily basis. Sequence numbers within a year are per prefix, so these give a rough lower bound of dozens per customs administration per year, not a total. Total volume and change rate remain undetermined.

## Terms of use, robots, rate limits

- `https://uygulama.gtb.gov.tr/robots.txt` returned **HTTP 404** (no robots.txt at host root).
- No terms of use, licence or copyright statement on the home, list or search pages; footer reads "T.C. Ticaret Bakanlığı, Bilgi İşlem Daire Başkanlığı, © 2026" (home page).
- Two linked documents on the home page: `docs/btb_not.pdf` ("Başvuru Yapmadan Önce Lütfen Okuyunuz!") and `docs/klvzyy.pdf` ("BTB E-Başvuru Kılavuzu!"). Only `btb_not.pdf` was fetched; the tool returned its raw binary (one A4 page, Turkish, created 2020-08-16, contains a link to java.com) and could not extract text, so its content is **unread**. `klvzyy.pdf` was not fetched. Neither is confirmed to hold terms.
- No rate limit or throttling statement found; none was exercised (5 requests total, no errors other than the robots 404).
- Any legal basis for reuse (e.g. Turkish open-data rules, KVKK relevance of descriptions) was not researched.

## Sources

All fetched 2026-12-23: the three pages in the Pages table, `/robots.txt`, and `/BTBBasvuru/docs/btb_not.pdf`.

## Addendum, 2026-12-23: browser-saved samples

The person driving the effort saved list page 1, list page 2 (async response plus request payload), one detail page (async response plus request payload) and the two PDFs from a browser. The files are kept outside the repos and are not committed.

### Mechanics (confirmed)

- Paging and opening a detail page are both **Microsoft AJAX UpdatePanel async postbacks** to `/BTBBasvuru/Btbler`. The response is the pipe-delimited delta format (`updatePanel` section plus refreshed hidden fields), not a full page.
- A request carries the form with `__EVENTTARGET`, `__EVENTARGUMENT`, `__LASTFOCUS`, the full `__VIEWSTATE`, `__VIEWSTATEGENERATOR`, scroll fields, `__PREVIOUSPAGE` and `__EVENTVALIDATION`, plus the ScriptManager field naming the UpdatePanel. The request payload is about 7.6 KB, almost all of it `__VIEWSTATE`.
- Paging target: `GridView1`, argument `Page$N`. Opening a record: target `GridView1$ctlNN$btn`, where NN is the row's position on the page (row 1 is `ctl02`), empty argument. Both are only valid against the `__VIEWSTATE` and `__EVENTVALIDATION` of the page they were rendered from, so a client has to carry state from each response into the next request.
- **A detail page has no URL of its own.** It exists only as the response to a postback on a list row.
- The pager shows pages 1 to 11 from page 1; no total count or last-page control was seen.

### Detail page fields (one record observed)

| Field label | Content |
|---|---|
| BTB Numarası | the BTB number |
| Gtip No | one 12-digit code (the label is singular) |
| Geçerlilik Bşg. Tarihi | validity start date, DD/MM/YYYY |
| Sınıflandırmanın Gerekçesi | classification rationale, free text (133 characters in this record) |
| Eşyanın Tanımı | the full goods description (286 characters here, not truncated; the list truncates it with "...") |
| image | a goods photo served from `resim2.aspx?btbno=<BTB number>`, a plain GET URL keyed by the BTB number |

- No end date, no status and no attachment list appear on the detail page.
- The list is the "Geçerli Kayıtlar" tab. Per the e-application guide it lists only currently valid records, ordered by validity start date, newest first. Nothing on any page says how a record that stops being valid is shown, so the working reading is that it disappears from the list.

### Terms and reuse

- Neither PDF contains terms of use or a reuse licence. `btb_not.pdf` is applicant guidance (field length limits, photo format, e-signature requirements). `klvzyy.pdf` is the e-application guide.
- The guide calls the query and detail pages public ("herkese açık") and names the public search filters: customs administration, BTB number, validity start date and year, GTİP, classification rationale, description.
- Still no licence or reuse statement anywhere, and `robots.txt` is 404.

### Still undetermined

- Total record count and change rate.
- Whether a BTB can cite several codes or a code shorter than 12 digits (one detail page and 40 list rows seen: all single 12-digit codes).
- How a record that ceases to be valid leaves the list, and whether it ever reappears.
- Whether later list pages (12 onward) behave like pages 1 to 11.
- Request-rate tolerance, which was not exercised.
