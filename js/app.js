import { SAMPLE_INPUT } from './constants.js';
import { parseBulkInput } from './parser.js';

const PAGE_SIZE = 250;
const DEBOUNCE_MS = 160;

const state = {
  items: [],
  summary: {
    total: 0,
    valid: 0,
    invalid: 0,
    companies: 0,
    llps: 0,
    duplicates: 0,
  },
  filter: 'all',
  search: '',
  sortKey: 'row',
  sortDir: 'asc',
  visibleLimit: PAGE_SIZE,
};

const el = {
  input: document.getElementById('bulk-input'),
  inputStats: document.getElementById('input-stats'),
  btnSample: document.getElementById('btn-sample'),
  btnEmptySample: document.getElementById('btn-empty-sample'),
  btnClear: document.getElementById('btn-clear'),
  btnCopyValid: document.getElementById('btn-copy-valid'),
  btnExportCsv: document.getElementById('btn-export-csv'),
  searchInput: document.getElementById('search-input'),
  filterTabs: document.querySelectorAll('.filter-tab'),
  sortBtns: document.querySelectorAll('.sort-btn'),
  kpiTotal: document.getElementById('kpi-total'),
  kpiValid: document.getElementById('kpi-valid'),
  kpiInvalid: document.getElementById('kpi-invalid'),
  kpiCompanies: document.getElementById('kpi-companies'),
  kpiLlps: document.getElementById('kpi-llps'),
  kpiDuplicates: document.getElementById('kpi-duplicates'),
  emptyState: document.getElementById('empty-state'),
  noMatchesState: document.getElementById('no-matches-state'),
  tableContainer: document.getElementById('table-container'),
  tbody: document.getElementById('results-tbody'),
  loadMoreBar: document.getElementById('load-more-bar'),
  showingCount: document.getElementById('showing-count'),
  btnShowMore: document.getElementById('btn-show-more'),
  btnShowAll: document.getElementById('btn-show-all'),
  toast: document.getElementById('toast'),
};

let debounceTimer = null;
let toastTimer = null;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.remove('show');
  }, 2400);
}

function debounce(fn, wait) {
  return (...args) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => fn(...args), wait);
  };
}

function updateInputStats(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    el.inputStats.textContent = '0 lines';
    el.btnClear.disabled = true;
    return;
  }
  const nonEmptyCount = text.split(/\r?\n/).filter((line) => line.trim().length > 0).length;
  el.inputStats.textContent = `${nonEmptyCount.toLocaleString()} non-empty line${nonEmptyCount === 1 ? '' : 's'}`;
  el.btnClear.disabled = false;
}

function updateKpis() {
  const { summary } = state;
  el.kpiTotal.textContent = summary.total.toLocaleString();
  el.kpiValid.textContent = summary.valid.toLocaleString();
  el.kpiInvalid.textContent = summary.invalid.toLocaleString();
  el.kpiCompanies.textContent = summary.companies.toLocaleString();
  el.kpiLlps.textContent = summary.llps.toLocaleString();
  el.kpiDuplicates.textContent = summary.duplicates.toLocaleString();

  const countMap = {
    all: summary.total,
    valid: summary.valid,
    invalid: summary.invalid,
    company: summary.companies,
    llp: summary.llps,
  };

  for (const [key, val] of Object.entries(countMap)) {
    const badge = document.querySelector(`[data-count-for="${key}"]`);
    if (badge) {
      badge.textContent = val.toLocaleString();
    }
  }

  el.btnCopyValid.disabled = summary.valid === 0;
  el.btnExportCsv.disabled = summary.total === 0;
}

function matchesFilter(item) {
  switch (state.filter) {
    case 'valid':
      return item.isValid;
    case 'invalid':
      return !item.isValid;
    case 'company':
      return item.entityType === 'Company';
    case 'llp':
      return item.entityType === 'LLP';
    default:
      return true;
  }
}

function matchesSearch(item, query) {
  if (!query) return true;
  if (item.code.toLowerCase().includes(query)) return true;
  if (item.entityType.toLowerCase().includes(query)) return true;

  if (item.details) {
    const d = item.details;
    const haystack = [
      d.listingStatus,
      d.nicCode,
      d.rocCode,
      d.stateName,
      d.rocOffice,
      d.rocCategory,
      d.year ? String(d.year) : '',
      d.companyTypeCode,
      d.companyTypeName,
      d.regNumber,
      d.llpPrefix,
      d.llpNumber,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (haystack.includes(query)) return true;
  }

  if (item.errors.length > 0) {
    return item.errors.join(' ').toLowerCase().includes(query);
  }

  return false;
}

function getSortValue(item, key) {
  switch (key) {
    case 'row':
      return item.row;
    case 'code':
      return item.code;
    case 'entityType':
      return item.entityType;
    case 'isValid':
      return item.isValid ? 1 : 0;
    case 'roc':
      return item.details?.stateName || item.details?.rocCode || '';
    case 'year':
      return item.details?.year || 0;
    default:
      return item.row;
  }
}

function getFilteredAndSortedItems() {
  const query = state.search.trim().toLowerCase();
  const filtered = state.items.filter(
    (item) => matchesFilter(item) && matchesSearch(item, query)
  );

  const { sortKey, sortDir } = state;
  const dir = sortDir === 'asc' ? 1 : -1;

  if (sortKey === 'row' && sortDir === 'asc') {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    const va = getSortValue(a, sortKey);
    const vb = getSortValue(b, sortKey);

    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }
    return String(va).localeCompare(String(vb)) * dir;
  });
}

function renderRowHtml(item) {
  const statusBadge = item.isValid
    ? '<span class="badge badge-valid">Valid</span>'
    : '<span class="badge badge-invalid">Invalid</span>';

  const duplicateBadge = item.isDuplicate
    ? `<span class="badge badge-duplicate" title="First seen at row #${item.firstSeenRow}">Duplicate (#${item.firstSeenRow})</span>`
    : '';

  const entityBadge = `<span class="badge badge-entity">${escapeHtml(item.entityType)}</span>`;

  let rocCell = '<span class="roc-sub">—</span>';
  let yearCell = '<span class="roc-sub">—</span>';
  let detailsCell = '';

  if (item.isValid && item.entityType === 'Company' && item.details) {
    const d = item.details;
    const newRocTag =
      d.rocCategory === 'Feb 2026'
        ? '<span class="badge badge-roc-new">Feb 2026 ROC</span>'
        : d.rocCategory === 'Legacy'
          ? '<span class="badge badge-entity">Legacy</span>'
          : '';

    rocCell = `
      <div class="roc-primary">${escapeHtml(d.rocCode)} · ${escapeHtml(d.stateName)}</div>
      <div class="roc-sub">${escapeHtml(d.rocOffice)} ${newRocTag}</div>
    `;
    yearCell = `<strong>${escapeHtml(d.year)}</strong>`;
    detailsCell = `
      <div class="details-list">
        <span class="detail-chip"><strong>${escapeHtml(d.listingStatus)}</strong> (${escapeHtml(d.listingCode)})</span>
        <span class="detail-chip">Type: <strong>${escapeHtml(d.companyTypeCode)}</strong> (${escapeHtml(d.companyTypeName)})</span>
        <span class="detail-chip">NIC: <code>${escapeHtml(d.nicCode)}</code></span>
        <span class="detail-chip">Reg: <code>${escapeHtml(d.regNumber)}</code></span>
      </div>
    `;
  } else if (item.isValid && item.entityType === 'LLP' && item.details) {
    const d = item.details;
    rocCell = '<span class="roc-sub">MCA Central (LLP)</span>';
    yearCell = '<span class="roc-sub">N/A</span>';
    detailsCell = `
      <div class="details-list">
        <span class="detail-chip"><strong>Limited Liability Partnership</strong></span>
        <span class="detail-chip">Series: <code>${escapeHtml(d.llpPrefix)}</code></span>
        <span class="detail-chip">Number: <code>${escapeHtml(d.llpNumber)}</code></span>
      </div>
    `;
  } else {
    const errorsHtml = item.errors.map((err) => `<li>${escapeHtml(err)}</li>`).join('');
    detailsCell = `<ul class="error-list">${errorsHtml}</ul>`;
  }

  return `
    <tr class="${item.isValid ? 'row-valid' : 'row-invalid'}">
      <td class="col-row" data-label="#">${item.row}</td>
      <td class="col-code" data-label="Identifier">
        <div class="code-cell">
          <span class="code-mono">${escapeHtml(item.code)}</span>
        </div>
      </td>
      <td class="col-entity" data-label="Entity">${entityBadge}</td>
      <td class="col-status" data-label="Status">
        <div class="badge-group">${statusBadge}${duplicateBadge}</div>
      </td>
      <td class="col-roc" data-label="State / ROC">${rocCell}</td>
      <td class="col-year" data-label="Year">${yearCell}</td>
      <td class="col-details" data-label="Details / Errors">${detailsCell}</td>
    </tr>
  `;
}

function renderResults() {
  if (state.items.length === 0) {
    el.emptyState.classList.remove('hidden');
    el.noMatchesState.classList.add('hidden');
    el.tableContainer.classList.add('hidden');
    el.loadMoreBar.classList.add('hidden');
    el.tbody.innerHTML = '';
    return;
  }

  el.emptyState.classList.add('hidden');

  const filtered = getFilteredAndSortedItems();

  if (filtered.length === 0) {
    el.noMatchesState.classList.remove('hidden');
    el.tableContainer.classList.add('hidden');
    el.loadMoreBar.classList.add('hidden');
    el.tbody.innerHTML = '';
    return;
  }

  el.noMatchesState.classList.add('hidden');
  el.tableContainer.classList.remove('hidden');

  const slice = filtered.slice(0, state.visibleLimit);
  el.tbody.innerHTML = slice.map(renderRowHtml).join('');

  if (filtered.length > slice.length) {
    const remaining = filtered.length - slice.length;
    el.showingCount.textContent = `Showing ${slice.length.toLocaleString()} of ${filtered.length.toLocaleString()} matching records`;
    el.btnShowMore.textContent = `Show ${Math.min(PAGE_SIZE, remaining)} more`;
    el.loadMoreBar.classList.remove('hidden');
  } else {
    el.loadMoreBar.classList.add('hidden');
  }
}

function processInput(text) {
  const parsed = parseBulkInput(text);
  state.items = parsed.items;
  state.summary = parsed.summary;
  state.visibleLimit = PAGE_SIZE;

  updateKpis();
  renderResults();
}

const debouncedProcessInput = debounce(processInput, DEBOUNCE_MS);

function csvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function exportCsv() {
  const rows = getFilteredAndSortedItems();
  if (rows.length === 0) return;

  const headers = [
    'Row',
    'Line',
    'Identifier',
    'Entity Type',
    'Status',
    'Duplicate',
    'First Seen Row',
    'Listing Status',
    'NIC Code',
    'ROC Code',
    'State / Jurisdiction',
    'ROC Office',
    'Incorporation Year',
    'Company Type Code',
    'Company Type',
    'Registration Number',
    'Errors',
  ];

  const lines = [headers.map(csvCell).join(',')];

  for (const item of rows) {
    const d = item.details || {};
    lines.push(
      [
        item.row,
        item.lineNumber,
        item.code,
        item.entityType,
        item.isValid ? 'Valid' : 'Invalid',
        item.isDuplicate ? 'Yes' : 'No',
        item.firstSeenRow ?? '',
        d.listingStatus ?? '',
        d.nicCode ?? '',
        d.rocCode ?? '',
        d.stateName ?? '',
        d.rocOffice ?? '',
        d.year ?? '',
        d.companyTypeCode ?? '',
        d.companyTypeName ?? '',
        d.regNumber ?? d.llpNumber ?? '',
        item.errors.join(' | '),
      ]
        .map(csvCell)
        .join(',')
    );
  }

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `filesure-cin-llpin-check-${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`Exported ${rows.length.toLocaleString()} rows to CSV`);
}

async function copyValidCodes() {
  const seen = new Set();
  const validCodes = [];

  for (const item of state.items) {
    if (item.isValid && !seen.has(item.code)) {
      seen.add(item.code);
      validCodes.push(item.code);
    }
  }

  if (validCodes.length === 0) return;

  try {
    await navigator.clipboard.writeText(validCodes.join('\n'));
    showToast(`Copied ${validCodes.length.toLocaleString()} valid identifier${validCodes.length === 1 ? '' : 's'}`);
  } catch {
    showToast('Unable to access clipboard in this browser');
  }
}

function loadSampleData() {
  el.input.value = SAMPLE_INPUT;
  updateInputStats(SAMPLE_INPUT);
  processInput(SAMPLE_INPUT);
  showToast('Loaded sample CINs & LLPINs');
}

function clearAll() {
  el.input.value = '';
  el.searchInput.value = '';
  state.search = '';
  state.filter = 'all';
  state.sortKey = 'row';
  state.sortDir = 'asc';
  syncFilterTabs();
  syncSortIndicators();
  updateInputStats('');
  processInput('');
  el.input.focus();
}

function syncFilterTabs() {
  el.filterTabs.forEach((tab) => {
    const isActive = tab.dataset.filter === state.filter;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });
}

function syncSortIndicators() {
  el.sortBtns.forEach((btn) => {
    if (btn.dataset.sort === state.sortKey) {
      btn.setAttribute('data-dir', state.sortDir);
    } else {
      btn.removeAttribute('data-dir');
    }
  });
}

function bindEvents() {
  el.input.addEventListener('input', (e) => {
    const val = e.target.value;
    updateInputStats(val);
    debouncedProcessInput(val);
  });

  el.btnSample.addEventListener('click', loadSampleData);
  el.btnEmptySample.addEventListener('click', loadSampleData);
  el.btnClear.addEventListener('click', clearAll);
  el.btnExportCsv.addEventListener('click', exportCsv);
  el.btnCopyValid.addEventListener('click', copyValidCodes);

  el.filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.filter = tab.dataset.filter;
      state.visibleLimit = PAGE_SIZE;
      syncFilterTabs();
      renderResults();
    });
  });

  el.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    state.visibleLimit = PAGE_SIZE;
    renderResults();
  });

  el.sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sort;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortKey = key;
        state.sortDir = 'asc';
      }
      syncSortIndicators();
      renderResults();
    });
  });

  el.btnShowMore.addEventListener('click', () => {
    state.visibleLimit += PAGE_SIZE;
    renderResults();
  });

  el.btnShowAll.addEventListener('click', () => {
    state.visibleLimit = Infinity;
    renderResults();
  });
}

// Initialize
bindEvents();
syncSortIndicators();
updateInputStats(el.input.value);
if (el.input.value.trim()) {
  processInput(el.input.value);
}
