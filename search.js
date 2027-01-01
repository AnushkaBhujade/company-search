// Search logic only. No page code here.
const MAX_QUERY = 100;

// Lower case, drop punctuation and extra spaces. "(P)" means "Private".
function clean(text) {
  return String(text || '').toLowerCase()
    .replace(/\(\s*p\s*\)/g, ' private ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Split a name into its words and its legal ending ("private", "public" or "").
function parseName(text) {
  const s = clean(text);
  const m = s.match(/(^| )(((private|pvt|p) )?(limited|ltd)|private|pvt)$/);
  let type = '';
  let body = s;
  if (m) {
    type = /private|pvt|^ ?p /.test(m[0]) ? 'private' : 'public';
    body = s.slice(0, m.index);
  }
  const all = body.split(' ').filter(Boolean);
  const core = all.filter(w => w !== 'india'); // "India" is optional
  const words = core.length ? core : all;
  return { type, all, words, joined: words.join(''), full: all.join(''), india: all.includes('india') };
}

function prepare(rows) {
  return rows.map(row => ({
    row,
    cin: row.company_number.toLowerCase(),
    current: parseName(row.name),
    old: row.old_name ? parseName(row.old_name) : null
  }));
}

// Number of edits (add, remove, change, or swap two neighbours).
function distance(a, b) {
  const d = [...Array(a.length + 1)].map((_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

const allowed = word => word.length <= 3 ? 0 : word.length <= 7 ? 1 : 2;

// Cost of one typed word against one name word: 0 = prefix, Infinity = no match.
function wordCost(q, w, typos) {
  if (w.startsWith(q)) return 0;
  const max = typos ? allowed(q) : 0;
  if (!max) return Infinity;
  let best = distance(q, w);
  if (q.length >= 5) { // a partly typed word with a typo
    for (let n = q.length - 1; n <= q.length + 1; n++) {
      best = Math.min(best, distance(q, w.slice(0, n)));
    }
  }
  return best <= max ? best : Infinity;
}

// Every typed word must match a different name word, in any order.
// Two typed words may also be glued together ("blue peak" -> "bluepeak").
function matchWords(query, words, typos, used = []) {
  if (!query.length) return 0;
  let best = Infinity;
  for (let take = 1; take <= Math.min(2, query.length); take++) {
    const q = query.slice(0, take).join('');
    words.forEach((w, i) => {
      if (used[i]) return;
      const cost = wordCost(q, w, typos);
      if (cost === Infinity) return;
      used[i] = true;
      best = Math.min(best, cost + matchWords(query.slice(take), words, typos, used));
      used[i] = false;
    });
  }
  return best;
}

// Typed text with spaces missing ("bluepeakchem"), starting at any name word.
function matchJoined(joined, words, typos) {
  let best = Infinity;
  words.forEach((_, i) => {
    const cost = wordCost(joined, words.slice(i).join(''), typos);
    best = Math.min(best, cost);
  });
  return best;
}

// Returns { level: 0 exact, 1 all words, 2 typo; cost } or null.
function matchName(q, name) {
  if (q.full === name.full) return { level: 0, cost: 0 };
  const words = q.words.every(w => w === 'india') ? name.all : name.words;
  for (const typos of [false, true]) {
    const cost = Math.min(matchWords(q.words, words, typos), matchJoined(q.joined, words, typos));
    if (cost !== Infinity) return { level: typos ? 2 : 1, cost };
  }
  return null;
}

function searchNumber(compact, records) {
  const hits = [];
  for (const r of records) {
    if (r.cin === compact) hits.push({ r, rank: 0, reason: 'Exact company number' });
    else if (compact.length >= 4 && r.cin.includes(compact)) hits.push({ r, rank: 2, reason: 'Part of company number' });
  }
  if (hits.length || compact.length < 6) return hits;
  // Nothing matched: allow one typo, in a full or part number.
  for (const r of records) {
    const n = compact.length;
    let close = n >= 19 && distance(compact, r.cin) <= 1;
    for (let len = n - 1; !close && n < 19 && len <= n + 1; len++) {
      for (let i = 0; !close && i + len <= r.cin.length; i++) {
        close = distance(compact, r.cin.slice(i, i + len)) <= 1;
      }
    }
    if (close) hits.push({ r, rank: 4, reason: 'Company number, one typo' });
  }
  return hits;
}

function search(text, records) {
  const raw = String(text || '').trim().slice(0, MAX_QUERY);
  if (!raw) return records.map(r => ({ r, reason: '' })); // browse all
  const compact = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!compact) return [];
  const q = parseName(raw);
  const typeMiss = name => q.type && name.type !== q.type ? 1 : 0;

  // Only a legal ending was typed, such as "Pvt Ltd".
  if (!q.words.length) {
    return records.filter(r => r.current.type === q.type)
      .map(r => ({ r, reason: 'Legal ending' }));
  }

  let hits;
  if (/\d{3}/.test(compact)) {
    hits = searchNumber(compact, records);
  } else {
    hits = [];
    const labels = [['Exact current name', 'Exact former name'],
      ['Current name', 'Former name'],
      ['Current name, spelling differs', 'Former name, spelling differs']];
    for (const r of records) {
      let best = null;
      [r.current, r.old].forEach((name, isOld) => {
        const m = name && matchName(q, name);
        if (!m) return;
        const hit = {
          r, rank: m.level * 2 + isOld, cost: m.cost,
          type: typeMiss(name), india: q.india !== name.india ? 1 : 0,
          extra: name.words.length - q.words.length, reason: labels[m.level][isOld]
        };
        if (!best || hit.rank < best.rank) best = hit;
      });
      if (best) hits.push(best);
    }
  }
  return hits.sort((a, b) =>
    a.rank - b.rank || (a.cost || 0) - (b.cost || 0) || (a.type || 0) - (b.type || 0) ||
    (a.india || 0) - (b.india || 0) || (a.extra || 0) - (b.extra || 0) ||
    a.r.row.name.localeCompare(b.r.row.name) || a.r.cin.localeCompare(b.r.cin));
}

if (typeof module !== 'undefined') module.exports = { search, prepare, MAX_QUERY };
