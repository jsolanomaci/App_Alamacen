import type { WarehouseRecord, StatusKey } from './types';
import DB from './db';
import { I18n } from './i18n';

// ── Status badge colors ───────────────────────────────────────────────────────

interface BadgeStyle { bg: string; text: string }

const STATUS_COLORS: Record<StatusKey, BadgeStyle> = {
  critical:   { bg: '#EF4444', text: '#fff' },
  damaged:    { bg: '#F97316', text: '#fff' },
  acceptable: { bg: '#EAB308', text: '#000' },
  good:       { bg: '#22C55E', text: '#000' },
  excellent:  { bg: '#3B82F6', text: '#fff' },
};

const FALLBACK_BADGE: BadgeStyle = { bg: '#444', text: '#fff' };

// ── State ─────────────────────────────────────────────────────────────────────

const $ = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;

let allRecords: WarehouseRecord[] = [];
let filterQuery = '';

// ── Render ────────────────────────────────────────────────────────────────────

function escHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderTable(records: WarehouseRecord[]): void {
  const tbody = $('recordsBody');
  const noData = $('noData');
  const tableWrap = $('tableWrap');

  if (!records.length) {
    noData.style.display = 'flex';
    tableWrap.style.display = 'none';
    return;
  }

  noData.style.display = 'none';
  tableWrap.style.display = 'block';

  tbody.innerHTML = records
    .map((r) => {
      const sc = STATUS_COLORS[r.status] ?? FALLBACK_BADGE;
      const dateStr = r.date ?? r.timestamp?.slice(0, 10) ?? '';
      const photoCell = r.photoUrl
        ? `<img src="${r.photoUrl}" class="thumb" onclick="openPhoto('${r.id}')" title="Ver foto">`
        : '—';
      return `<tr>
        <td><span class="order-badge">${escHtml(r.orderId)}</span></td>
        <td>${escHtml(r.dealer)}</td>
        <td>${escHtml(r.operator)}</td>
        <td>${escHtml(dateStr)}</td>
        <td><code class="barcode-cell">${escHtml(r.barcode)}</code></td>
        <td><span class="status-badge" style="background:${sc.bg};color:${sc.text}">${escHtml(r.statusLabel ?? r.status)}</span></td>
        <td>${photoCell}</td>
        <td><button class="del-btn" onclick="deleteRecord('${r.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
          </svg>
        </button></td>
      </tr>`;
    })
    .join('');

  renderSummary(records);
}

function renderSummary(records: WarehouseRecord[]): void {
  const orderIds = [...new Set(records.map((r) => r.orderId))];
  $('statOrders').textContent = String(orderIds.length);
  $('statParts').textContent = String(records.length);

  const statusCounts: Partial<Record<StatusKey, number>> = {};
  records.forEach((r) => {
    statusCounts[r.status] = (statusCounts[r.status] ?? 0) + 1;
  });

  const topStatus = Object.entries(statusCounts).sort((a, b) => (b[1] as number) - (a[1] as number))[0];
  $('statTopStatus').textContent = topStatus ? `${topStatus[0]} (${topStatus[1]})` : '—';
}

// ── Filter ────────────────────────────────────────────────────────────────────

function filterRecords(): WarehouseRecord[] {
  if (!filterQuery) return allRecords;
  return allRecords.filter((r) => r.orderId.toLowerCase().includes(filterQuery.toLowerCase()));
}

function populateOrderFilter(): void {
  const sel = $('orderFilter') as HTMLSelectElement;
  const orders = [...new Set(allRecords.map((r) => r.orderId))].sort();
  sel.innerHTML = `<option value="">${I18n.t('dashAll')}</option>`;
  orders.forEach((id) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = id;
    sel.appendChild(opt);
  });
}

// ── Actions (called from inline onclick in generated HTML) ────────────────────

(window as unknown as { deleteRecord: (id: string) => void }).deleteRecord = (id: string) => {
  if (!confirm(I18n.t('confirmDelete'))) return;
  DB.deleteRecord(id);
  allRecords = DB.getAllRecords();
  populateOrderFilter();
  renderTable(filterRecords());
};

(window as unknown as { openPhoto: (id: string) => void }).openPhoto = (id: string) => {
  const rec = allRecords.find((r) => r.id === id);
  if (!rec?.photoUrl) return;
  const w = window.open('', '_blank');
  w?.document.write(`<img src="${rec.photoUrl}" style="max-width:100%;height:auto;">`);
};

// ── Storage warning banner ────────────────────────────────────────────────────

function checkDashboardStorageWarning(): void {
  try {
    const used = new Blob(Object.values(localStorage)).size;
    const usedMB = (used / 1024 / 1024).toFixed(1);
    const pct = Math.min(100, Math.round((used / (5 * 1024 * 1024)) * 100));
    if (pct < 70) return;

    const color = pct >= 90 ? '#EF4444' : '#F59E0B';
    const bar = document.createElement('div');
    bar.style.cssText = `margin-bottom:14px;background:var(--bg-card);border:1px solid ${color}40;border-radius:10px;padding:12px 16px;display:flex;align-items:center;gap:12px;`;
    bar.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" style="flex-shrink:0">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
        <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
      </svg>
      <div style="flex:1">
        <span style="font-size:13px;font-weight:600;color:${color}">Almacenamiento al ${pct}%</span>
        <span style="font-size:12px;color:var(--text-2);margin-left:8px">${usedMB} MB usados</span>
        <div style="margin-top:6px;height:4px;background:var(--border-2);border-radius:2px">
          <div style="width:${pct}%;height:100%;background:${color};border-radius:2px;transition:width .3s"></div>
        </div>
      </div>
      <span style="font-size:12px;color:var(--text-2)">Exporta CSV y limpia registros antiguos para liberar espacio.</span>`;

    const hero = document.querySelector('.dash-hero');
    hero?.after(bar);
  } catch {
    // best-effort
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  I18n.init();
  allRecords = DB.getAllRecords();
  populateOrderFilter();
  renderTable(allRecords);
  checkDashboardStorageWarning();

  document.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      I18n.setLang(btn.dataset.lang as Parameters<typeof I18n.setLang>[0]);
      renderTable(filterRecords());
    });
  });

  ($('orderFilter') as HTMLSelectElement).addEventListener('change', (e) => {
    filterQuery = (e.target as HTMLSelectElement).value;
    renderTable(filterRecords());
  });

  ($('searchInput') as HTMLInputElement).addEventListener('input', (e) => {
    filterQuery = (e.target as HTMLInputElement).value;
    renderTable(filterRecords());
  });

  $('exportBtn').addEventListener('click', () => {
    DB.exportCSV(filterRecords());
  });
});
