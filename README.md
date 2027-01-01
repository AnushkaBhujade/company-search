# Company search

A static search page over `companies.csv` (600 made-up companies). Plain HTML, CSS and JavaScript; no server, build step or libraries.

**About the data:** it contains only unlisted companies (private and public limited) and **no LLPs**. Each record has at most one former name, with no rename date.

## Run locally
    python3 -m http.server 8000
Then open http://localhost:8000. Opening `index.html` directly will not load the CSV.

## Files
- `search.js`: matching and ranking
- `app.js`: loading, filters, pages, CSV download
- `index.html`, `style.css`: the page

## How search works
1. Text is lower-cased and punctuation removed. Legal endings (`Pvt Ltd`, `(P) Ltd` and so on) are set aside and used only for ranking. "India" is optional.
2. Words match in any order, partly typed, joined or split.
3. Typos: none in words of up to 3 letters, one for 4 to 7, two for longer words.
4. Input with 3 digits in a row is treated as a company number (part number, or one typo).
5. Ranking: exact current name, exact former name, all words (current, then former), then typos.

## Why our own matching
600 rows run easily in the browser, every result can be explained, and we control how loosely look-alike names match. The trade-off: less tested than a library, no sound-alike matching, and it checks every record, so it would not scale to millions.

## Deploy on GitHub Pages
Put all files in the root of a public repository. In Settings > Pages, choose "Deploy from a branch", then `main` and `/ (root)`.
