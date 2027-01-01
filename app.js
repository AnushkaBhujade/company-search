// Page behaviour only. Search rules live in search.js.
const PAGE_SIZE = 20;
const $ = id => document.getElementById(id);
let records = [], results = [], page = 1, nameCounts = new Map(), timer;

function parseCSV(text) {
  const rows = [[]];
  let value = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i + 1] === '"') { value += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1).push(value); value = ''; }
    else if (c === '\n') { rows.at(-1).push(value); value = ''; rows.push([]); }
    else if (c !== '\r') value += c;
  }
  rows.at(-1).push(value);
  const [head, ...body] = rows;
  return body.filter(r => r.length === head.length)
    .map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

// textContent only, so data can never run as HTML.
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

const money = n => new Intl.NumberFormat('en-IN',
  { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(n));
const date = d => new Date(d).toLocaleDateString('en-IN',
  { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const COLUMNS = ['Company', 'Company number', 'State', 'Status', 'Incorporated', 'Paid-up capital'];

function resultRow({ r, reason }) {
  const row = r.row;
  const tr = el('tr');
  const company = el('th', '', 'company');
  company.scope = 'row';
  company.append(el('span', row.name, 'name'));
  if (row.old_name) company.append(el('span', 'formerly ' + row.old_name, 'note'));
  if (reason) company.append(el('span', 'Matched: ' + reason, 'note'));
  const same = nameCounts.get(row.name);
  if (same > 1) company.append(el('span', `${same} companies share this name`, 'note warn'));
  tr.append(company);
  const values = [row.company_number, row.state, row.status, date(row.incorporated), money(row.paid_up_capital_inr)];
  values.forEach((value, i) => {
    const td = el('td', '', ['number', '', '', '', 'amount'][i]);
    td.dataset.label = COLUMNS[i + 1];
    const kind = i === 2 ? 'badge ' + value.toLowerCase().replaceAll(' ', '-') : '';
    td.append(el('span', value, kind));
    tr.append(td);
  });
  return tr;
}

function render(hidden = 0) {
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  page = Math.min(page, pages);
  $('results').replaceChildren(...results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(resultRow));
  const total = `${results.length} ${results.length === 1 ? 'company' : 'companies'}`;
  let message = $('query').value.trim() ? `${total} found` : `Showing all ${total}`;
  if (!$('query').value.trim() && ($('state').value || $('status').value)) message = `${total} match your filters`;
  if (hidden && results.length) message += ` (${hidden} more hidden by filters)`;
  $('summary').textContent = message;
  $('hidden').textContent = hidden
    ? `Your filters are hiding ${hidden} ${hidden === 1 ? 'match' : 'matches'}.` : '';
  $('empty').hidden = results.length > 0;
  $('table').hidden = !results.length;
  $('examples').hidden = !!$('query').value.trim();
  $('clear').disabled = !$('state').value && !$('status').value;
  $('emptyClear').hidden = $('clear').disabled;
  $('pager').hidden = pages < 2;
  $('pageInfo').textContent = `Page ${page} of ${pages}`;
  $('prev').disabled = page === 1;
  $('next').disabled = page === pages;
  $('download').disabled = !results.length;
}

function update() {
  const text = $('query').value;
  const state = $('state').value, status = $('status').value;
  $('notice').hidden = text.trim().length <= MAX_QUERY;
  const matches = search(text, records);
  results = matches.filter(({ r }) =>
    (!state || r.row.state === state) && (!status || r.row.status === status));
  page = 1;
  render(matches.length - results.length);
}

function download() {
  const columns = Object.keys(records[0].row);
  // A leading = + - @ could run as a formula in Excel, so add an apostrophe.
  const cell = v => '"' + String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
  const lines = [[...columns, 'matched'].map(cell).join(',')];
  results.forEach(({ r, reason }) =>
    lines.push([...columns.map(c => r.row[c]), reason].map(cell).join(',')));
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const link = el('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'company-search-results.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function fillSelect(select, values) {
  [...new Set(values)].sort().forEach(v => select.append(new Option(v, v)));
}

function turnPage(step) {
  page += step;
  const text = $('summary').textContent;
  render();
  $('summary').textContent = text;
  $('summary').scrollIntoView();
}

async function start() {
  try {
    const response = await fetch('companies.csv');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const rows = parseCSV(await response.text());
    if (!rows.length || !rows[0].company_number) throw new Error('Unexpected file');
    records = prepare(rows);
    rows.forEach(r => nameCounts.set(r.name, (nameCounts.get(r.name) || 0) + 1));
    fillSelect($('state'), rows.map(r => r.state));
    fillSelect($('status'), rows.map(r => r.status));
    $('controls').disabled = false;
    update();
  } catch (error) {
    $('table').hidden = true;
    $('summary').textContent = 'Could not load companies.csv. Check it is in the same folder and open the page through a web server, then reload.';
  }
}

$('query').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 200); });
$('form').addEventListener('submit', e => { e.preventDefault(); clearTimeout(timer); update(); });
$('state').addEventListener('change', update);
$('status').addEventListener('change', update);
function clearFilters() {
  $('state').value = '';
  $('status').value = '';
  update();
}
$('clear').addEventListener('click', clearFilters);
$('emptyClear').addEventListener('click', () => { clearFilters(); $('query').focus(); });
document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  if ($('controls').disabled) return;
  $('query').value = button.dataset.example;
  clearFilters();
}));
$('prev').addEventListener('click', () => turnPage(-1));
$('next').addEventListener('click', () => turnPage(1));
$('download').addEventListener('click', download);
start();
