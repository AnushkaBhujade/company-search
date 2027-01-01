# Company search data inspection

**Created:** 1/1/2027 19:21:28  
**Updated:** 1/1/2027 19:28:23  
**Exported:** 1/1/2027 19:43:16  
**Link:** [Original chat](<https://claude.ai/chat/ddade07e-0fae-3a00-a001-1e5f96910329>)  

## User:

> 1/1/2027 19:21:28

> File: [companies.csv](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/files/155da98d-f889-4cf6-baf3-0604c4ff6c8f/contents)

I have a hiring take-home due tonight: a company search page over the attached CSV of 600 made-up Indian companies and LLPs. Users are CAs, lawyers and business owners who rarely type the registered name exactly.
Don't write code yet. Inspect the CSV and tell me: the columns, missing or messy values, near-identical names, and how old names are stored. List the cases search must handle.

## Assistant:

> 1/1/2027 19:21:59 · claude-sonnet-5-6

I'll go through the CSV first and check the columns, data quality, similar names and old names before listing the search cases.

The main problem is that **names don't identify a company**: 600 records share only 424 distinct names. Also, **there are no LLPs in this file**, although the task mentions them. All 600 are unlisted companies, so say this in your submission.

**Columns** (600 rows)

| Column | What's in it |
|---|---|
| `company_number` | CIN-format ID, unique on every row |
| `name` | Current registered name |
| `old_name` | One former name, filled in on only 90 rows |
| `state` | 10 states, spelled consistently |
| `incorporated` | `YYYY-MM-DD`, 1985 to 2024, all valid |
| `status` | Active 339, Amalgamated 91, Strike Off 85, Under Liquidation 85 |
| `paid_up_capital_inr` | Whole rupees, ₹2 lakh to ₹4.99 crore |

**Missing or messy values**
- The only blanks are the 510 empty `old_name` cells. I found no stray or double spaces and no full duplicate rows.
- The state and year inside each CIN match their columns, and PTC/PLC matches Private Limited/Limited.
- The mess is mainly in naming: old names end in `Private Limited` (42), `Pvt Ltd` (35) or `Limited` (13).

**Near-identical names**
- **Exactly the same:** 132 names are used by 2 to 5 companies each. `Devgiri Chemicals Private Limited` appears 5 times, twice in Tamil Nadu.
- **Only the legal ending differs:** `Aarohan Agro Private Limited` and `Aarohan Agro Limited`.
- **"India" differs:** `X`, `X India` and `X (India)` all occur.
- **Similar but unrelated:** `Indrayani Chemicals India` and `Udayan Chemicals India`. Loose fuzzy matching would confuse them.

**Old names**
They're a single text value in `old_name`, with no rename date and no history beyond one name. Ignoring the legal ending, 65 of the 90 are also some company's *current* name. A search for an old name therefore has to show both, clearly labelled.

**Cases search must handle**
1. Case and extra spaces: `  devgiri CHEMICALS `.
2. Legal endings written as `Pvt Ltd`, `Pvt. Ltd.`, `(P) Ltd`, `Private Ltd` or left out. If the user does type one, use it to rank, not to exclude.
3. `India`, `(India)` or neither.
4. Partial names and word prefixes: `devgiri chem`, `chemicals devgiri`.
5. Typos and spelling variants: `Vasundhara` for `Vasundhra`, `Kaveria` for `Kaveriya`.
6. Joined or split words: `blue peak`, `lotus field`.
7. Old names: `Everline Foods` should find `Quillon Agro India`, marked "formerly".
8. Shared names: show every match with CIN, state, incorporation date and status.
9. CIN lookup, including lower case, spaces or a partial number.
10. Non-active companies: keep them visible with a status label, since CAs and lawyers may be looking for exactly those.
11. Very broad queries like `india` or `private limited`: limit or page the results and show the total.
12. Empty or nonsense queries: show a clear "no match" instead of weak guesses.

For ranking, I'd go exact current name, then exact old name, then prefix or all words, then typo matches. Should I build it that way, and does your brief require a particular stack or hosting?

## User:

> 1/1/2027 19:22:02

Requirements: search by name, old name and company number with spelling mistakes; show enough to tell similar companies apart; filter by state and status; clear no-match state with next steps; CSV download; works on phone and laptop; handles empty, wrong and very long input.
It must be a free static site that I can explain in simple words. Compare using a fuzzy search library with writing our own matching. Recommend one and say what we give up. No code yet.
DO FASTLY

## Assistant:

> 1/1/2027 19:22:13 · claude-sonnet-5-6

> Judging which library version features to mention.

I'll compare the two for your 600 rows and requirements.

> Used tool

**I recommend writing your own matching.** With 600 rows it can all run in the browser, and you can explain every result.

| | Fuzzy library (e.g. Fuse.js) | Own matching |
|---|---|---|
| Speed to build | Faster | A bit more work |
| Typos | Built in | You add edit distance (the number of letter changes between two words) |
| `Pvt Ltd`, `(India)`, joined words, CIN | You still write the clean-up | Same clean-up |
| Ranking | Scores and weights that are harder to explain | Plain tiers |
| Look-alikes | Needs careful threshold tuning | You control how loose each word can be |

**How it would work, in simple words**
1. Clean both the query and the records: lower case, remove punctuation and extra spaces, and treat legal endings separately.
2. If it looks like a company number, match it against CINs, allowing partial entries and a small typo.
3. Otherwise, match word by word against current and old names, in any order.
4. Allow no typos in very short words and one or two in longer ones. Compare with spaces removed too, so `blue peak` works.
5. Rank exact current name, exact old name, prefix, then typo matches, and show why each one matched.

**What we give up**
- A library's tested handling of odd cases, so you'll need a small set of test searches.
- Sound-alike matching beyond what edit distance catches, and heavily garbled queries.
- Easy scaling. Checking every record is fine for 600, but millions would need a search index or server.

**Rest of the requirements**
- **Telling companies apart:** show name, old name, CIN, state, incorporation date, status and paid-up capital.
- **No match:** suggest checking the spelling, trying fewer words or the CIN, and offer a button to clear filters.
- **Bad input:** an empty box shows a prompt or browse list, and very long text is cut off with a notice.
- **CSV download:** export all filtered results, not just those on screen.
- **Hosting:** plain HTML, CSS and JavaScript on GitHub Pages, which is free for a public repository.

If you're happy with this, say **"build it"** and I'll write it.

## User:

> 1/1/2027 19:22:45

Build it with our own matching, not a library. My reason: 600 rows run easily in the browser, I can explain every result, and we control how loosely look-alike names match. Plain HTML, CSS and JavaScript on GitHub Pages.

Give complete, copy-pasteable files: index.html, style.css, search.js, app.js and README.md. The page loads companies.csv from the same folder. Keep search logic in search.js and UI in app.js.

Search:
- Ignore case, punctuation and extra spaces
- Treat Pvt Ltd, Pvt. Ltd., (P) Ltd, Private Ltd and Private Limited as the same; use a typed ending to rank, not exclude
- Handle India / (India), any word order, partial words, joined or split words
- No typos allowed in very short words, one or two in longer ones
- Company number: lower case, spaces, partial or one small typo
- Rank: exact current name, exact old name, prefix or all words, then typos
- Label why each result matched, and show "formerly" for old names
- If an old name is also another company's current name, show both

UI:
- Show name, old name, company number, state, incorporation date, status and paid-up capital
- State and status filters with a clear button; keep non-active companies visible
- Show total matches and paginate
- Helpful empty and no-match states; cut off very long input with a notice
- CSV download of all filtered results, safe to open in Excel
- Works on phone and laptop, keyboard accessible, no unsafe innerHTML

In the README, mention that the data has only unlisted companies and no LLPs.
After the code, tell me how to run it locally.

## Assistant:

> 1/1/2027 19:23:52 · claude-sonnet-5-6

> Designing the CIN lookup mode.

I'll build the five files and test the search against your CSV.

> Checking the search results against the company name.

Your files are ready, with a copy of `companies.csv`; each can be opened and copied. I tested the search logic on your data: old names, spelling variants, joined words, company numbers and very long input behaved as expected. I haven't tried the page itself in a browser, so do that before submitting.

**Run it locally**
1. Put all the files in one folder.
2. Open a terminal in that folder and run `python3 -m http.server 8000` (on Windows, `py -m http.server 8000`).
3. Open `http://localhost:8000` in your browser.

**Quick check before you submit**
- Search `blue peak`, `Vasundhara`, `Everline Foods` and `u63241 up2023`.
- Try a state filter, Clear filters, pagination and Download CSV.
- Search `zzzz` to see the no-match screen.
- Open the GitHub Pages link on your phone.

> File: [/mnt/user-data/outputs/index.html](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Findex.html)

> File: [/mnt/user-data/outputs/style.css](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Fstyle.css)

> File: [/mnt/user-data/outputs/search.js](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Fsearch.js)

> File: [/mnt/user-data/outputs/app.js](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Fapp.js)

> File: [/mnt/user-data/outputs/README.md](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2FREADME.md)

> File: [/mnt/user-data/outputs/companies.csv](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Fcompanies.csv)

## User:

> 1/1/2027 19:26:31

Using real rows from the CSV, give me 15 test searches with expected results: typos, missing words, swapped words, old names, near-identical names, partial company numbers, spaces only, 300 characters and special characters.|
And give fast

## Assistant:

> 1/1/2027 19:26:45 · claude-sonnet-5-6

I'll run 15 searches on your real rows so the expected results are verified.

> Reviewing the remaining name matches and CIN lookups.

These counts come from running your `search.js` on the CSV. The page itself still needs a manual check, with both filters on "All".

| # | Type | Search | Expected result |
|---|---|---|---|
| 1 | Typo | `Quilon Agro` | 5 results, all Quillon Agro or Quillon Agro India, marked "spelling differs" |
| 2 | Typo | `Manthan Logstics` | 7 results, including Manthan Logistics (`U16488TG1997PTC100685`) |
| 3 | Typo | `Sahyadriya Helthcare` | 3 Sahyadriya Healthcare, 2 in Rajasthan and 1 in Telangana |
| 4 | Missing words | `Yashodeep` | 32 results over 2 pages |
| 5 | Swapped words | `Software Bluepeak` | 4 results: 2 Bluepeak Software and 2 Bluepeak Software India |
| 6 | Old name | `Everline Foods` | 1 result: Quillon Agro India, "formerly Everline Foods Pvt Ltd" |
| 7 | Old and current | `Harbourly Electricals` | 7 results; the 2 current names come first, then former names such as Manthan Logistics |
| 8 | Near-identical | `Aarohan Agro Ltd` | 3 results; Aarohan Agro **Limited** first, then 2 Private Limited |
| 9 | Near-identical | `Udayan Chemicals India` | 4 results; the 2 "India" companies first, and no Indrayani |
| 10 | Partial number | `100685` | 1 result: Manthan Logistics |
| 11 | Partial number | `U16488 TG1997` | The same single result |
| 12 | Spaces only | 5 spaces | All 600 companies, with the prompt to type a search |
| 13 | 300 characters | `a` repeated 300 times | Long-input notice and "No matching company" |
| 14 | Special characters | `(Bluepeak)  -- Chemicals!!` | 2 results: Bluepeak Chemicals, then Nilgirica Steels India (its former name) |
| 15 | Special characters | `<script>alert(1)</script>` | "No matching company", and no pop-up |

For a 300-character string, run `copy('a'.repeat(300))` in the browser console, then paste it into the search box.

## User:

> 1/1/2027 19:27:13

A first-time visitor (a CA, lawyer or business owner) must understand this page with no instructions. I've attached laptop and phone screenshots.
Problems I see: [for example: results look crowded, similar companies are hard to compare, filters take too much space on phone].
Improve layout, typography, spacing and colour. Make company number, state and status easy to compare across similar names. Check the empty, no-match and long-input states. Don't change the search logic. Give complete files for whatever you change.

## Assistant:

> 1/1/2027 19:28:23 · claude-sonnet-5-6

> Deciding whether to render screenshots myself.

I'll check the screenshots, then rework the page and test it at laptop and phone sizes.

> Ran command

The screenshots didn't attach and the problem list is still the example text, so I'll work from those three examples and take my own screenshots.

> Tightening the mobile example labels.

Replace `index.html`, `style.css` and `app.js`; `search.js` is unchanged.

- **Comparing:** on a laptop, results are now a table with company number, state and status in aligned columns. On a phone, each result is a card with those fields in the same order. Status is a labelled colour badge.
- **Phone:** State and Status sit side by side, and Clear filters appears only when a filter is set.
- **First visit:** clickable example searches show what the box accepts.
- **No match:** it now says when filters are hiding matches, and shows a Clear filters button only if one is set.
- **Empty and long input:** an empty box shows all 600 companies, and long input gets a plain notice.

I checked these states in a test browser at 1280px and 375px wide, with no script errors or sideways scrolling. I didn't check dark mode, CSV download or a real phone, so try those before you submit. If your screenshots show other problems, attach them again.

> File: [/mnt/user-data/outputs/index.html](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Findex.html)

> File: [/mnt/user-data/outputs/style.css](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Fstyle.css)

> File: [/mnt/user-data/outputs/app.js](https://claude.ai/api/organizations/835fd3ea-434e-4756-abf5-5ca26ffa6694/conversations/ddade07e-0fae-3a00-a001-1e5f96910329/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Fapp.js)

Powered by Claude Exporter (https://www.ai-chat-exporter.net)
