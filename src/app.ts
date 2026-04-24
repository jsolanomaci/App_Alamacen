import type { StatusKey, StatusConfig, ToastType } from './types';
import DB from './db';
import { I18n } from './i18n';
import Scanner from './scanner';
import Email from './email';

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<StatusKey, StatusConfig> = {
  critical:   { color: '#EF4444', labelKey: 'statusCritical',   subKey: 'statusCriticalSub'   },
  damaged:    { color: '#F97316', labelKey: 'statusDamaged',    subKey: 'statusDamagedSub'    },
  acceptable: { color: '#EAB308', labelKey: 'statusAcceptable', subKey: 'statusAcceptableSub' },
  good:       { color: '#22C55E', labelKey: 'statusGood',       subKey: 'statusGoodSub'       },
  excellent:  { color: '#3B82F6', labelKey: 'statusExcellent',  subKey: 'statusExcellentSub'  },
};

// ── Photo compression config ──────────────────────────────────────────────────

const PHOTO_MAX_PX  = 1280;  // max width or height in pixels
const PHOTO_QUALITY = 0.72;  // JPEG quality (0–1)
const PHOTO_WARN_MB = 4;     // warn if localStorage usage exceeds this

// ── App state ─────────────────────────────────────────────────────────────────

interface AppState {
  barcode: string;
  status: StatusKey | '';
  photoDataUrl: string;
  manualOpen: boolean;
  scannerOpen: boolean;
}

const state: AppState = {
  barcode: '',
  status: '',
  photoDataUrl: '',
  manualOpen: false,
  scannerOpen: false,
};

// ── DOM helpers ───────────────────────────────────────────────────────────────

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

function showToast(msg: string, type: ToastType = 'success', duration = 3000): void {
  const toast = $('toast');
  toast.textContent = msg;
  toast.className = `toast toast--${type} toast--visible`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('toast--visible'), duration);
}

function setBarcode(code: string): void {
  state.barcode = code;
  $('barcodeValue').textContent = code;
  $('barcodeResult').style.display = 'flex';
  $('openScannerBtn').style.display = 'none';
  clearError('barcode');
}

function clearBarcode(): void {
  state.barcode = '';
  $('barcodeResult').style.display = 'none';
  $('openScannerBtn').style.display = 'flex';
  $<HTMLInputElement>('manualBarcode').value = '';
}

function setError(field: string, msg: string): void {
  const el = $(`error-${field}`);
  if (el) el.textContent = msg;
  const input = $(field);
  if (input) input.classList.add('error');
}

function clearError(field: string): void {
  const el = $(`error-${field}`);
  if (el) el.textContent = '';
  const input = $(field);
  if (input) input.classList.remove('error');
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

// ── Dealers ───────────────────────────────────────────────────────────────────

function populateDealers(): void {
  const select = $<HTMLSelectElement>('dealer');
  const dealers = DB.getDealers();
  while (select.options.length > 1) select.remove(1);
  dealers.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    select.appendChild(opt);
  });
}

// ── Scanner modal ─────────────────────────────────────────────────────────────

function openScanner(): void {
  $('scannerModal').style.display = 'flex';
  state.scannerOpen = true;
  Scanner.start('reader', (code) => {
    closeScanner();
    setBarcode(code);
  }).catch(() => {
    closeScanner();
    showManualEntry();
    showToast('⚠️ Cámara no disponible. Usa la entrada manual.', 'warning');
  });
}

function closeScanner(): void {
  void Scanner.stop();
  state.scannerOpen = false;
  $('scannerModal').style.display = 'none';
}

// ── Manual entry ──────────────────────────────────────────────────────────────

function showManualEntry(): void {
  state.manualOpen = true;
  $('manualEntry').style.display = 'block';
  $('toggleManualBtn').classList.add('active');
}

function toggleManualEntry(): void {
  state.manualOpen = !state.manualOpen;
  $('manualEntry').style.display = state.manualOpen ? 'block' : 'none';
  $('toggleManualBtn').classList.toggle('active', state.manualOpen);
}

// ── Status selection ──────────────────────────────────────────────────────────

function selectStatus(statusKey: StatusKey): void {
  state.status = statusKey;
  document.querySelectorAll<HTMLButtonElement>('.status-btn').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.status === statusKey);
  });
  clearError('status');
}

// ── Photo compression ─────────────────────────────────────────────────────────

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > PHOTO_MAX_PX || height > PHOTO_MAX_PX) {
          if (width >= height) {
            height = Math.round((height * PHOTO_MAX_PX) / width);
            width = PHOTO_MAX_PX;
          } else {
            width = Math.round((width * PHOTO_MAX_PX) / height);
            height = PHOTO_MAX_PX;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', PHOTO_QUALITY));
      };
      img.src = e.target!.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function checkStorageQuota(): void {
  try {
    const used = new Blob(Object.values(localStorage)).size;
    const usedMB = used / 1024 / 1024;
    if (usedMB >= PHOTO_WARN_MB) {
      showToast(
        `⚠️ Almacenamiento casi lleno (${usedMB.toFixed(1)} MB). Exporta y limpia el dashboard.`,
        'warning',
        6000,
      );
    }
  } catch {
    // best-effort
  }
}

function handlePhoto(file: File): void {
  const label = $('photoUploadLabel');
  label.style.opacity = '0.5';
  label.style.pointerEvents = 'none';

  const applyPhoto = (dataUrl: string) => {
    state.photoDataUrl = dataUrl;
    $<HTMLImageElement>('photoImg').src = dataUrl;
    $('photoPreview').style.display = 'block';
    label.style.display = 'none';
    label.style.opacity = '';
    label.style.pointerEvents = '';
    clearError('photo');
  };

  compressImage(file)
    .then(applyPhoto)
    .catch(() => {
      // Fallback: store original without compression
      const reader = new FileReader();
      reader.onload = (e) => applyPhoto(e.target!.result as string);
      reader.readAsDataURL(file);
    });
}

function removePhoto(): void {
  state.photoDataUrl = '';
  $<HTMLInputElement>('photoInput').value = '';
  $('photoPreview').style.display = 'none';
  $('photoUploadLabel').style.display = 'flex';
}

// ── Validation ────────────────────────────────────────────────────────────────

function validate(): boolean {
  let valid = true;

  if (!$<HTMLInputElement>('orderId').value.trim()) {
    setError('orderId', I18n.t('errorOrderId'));
    valid = false;
  } else clearError('orderId');

  if (!$<HTMLSelectElement>('dealer').value) {
    setError('dealer', I18n.t('errorDealer'));
    valid = false;
  } else clearError('dealer');

  if (!$<HTMLInputElement>('operator').value.trim()) {
    setError('operator', I18n.t('errorOperator'));
    valid = false;
  } else clearError('operator');

  const manualCode = $<HTMLInputElement>('manualBarcode').value.trim();
  if (!state.barcode && !manualCode) {
    setError('barcode', I18n.t('errorBarcode'));
    valid = false;
  } else {
    if (!state.barcode && manualCode) state.barcode = manualCode;
    clearError('barcode');
  }

  if (!state.status) {
    setError('status', I18n.t('errorStatus'));
    valid = false;
  } else clearError('status');

  if (!state.photoDataUrl) {
    setError('photo', I18n.t('errorPhoto'));
    valid = false;
  } else clearError('photo');

  return valid;
}

// ── Submit ────────────────────────────────────────────────────────────────────

function handleSubmit(e: Event): void {
  e.preventDefault();
  if (!validate()) {
    showToast(I18n.t('toastError'), 'error');
    return;
  }

  const cfg = STATUS_CONFIG[state.status as StatusKey];
  const record = DB.saveRecord({
    orderId:     $<HTMLInputElement>('orderId').value.trim(),
    dealer:      $<HTMLSelectElement>('dealer').value,
    operator:    $<HTMLInputElement>('operator').value.trim(),
    date:        $<HTMLInputElement>('date').value || todayISO(),
    barcode:     state.barcode,
    status:      state.status as StatusKey,
    statusLabel: I18n.t(cfg.labelKey as Parameters<typeof I18n.t>[0]),
    photoUrl:    state.photoDataUrl,
  });

  showToast(I18n.t('toastSuccess'), 'success');
  checkStorageQuota();

  try { Email.send(record); } catch (err) { console.warn('Email error:', err); }

  setTimeout(() => showResetDialog(record.orderId), 600);
}

// ── Reset dialog ──────────────────────────────────────────────────────────────

function showResetDialog(orderId: string): void {
  $('dialogOrderId').textContent = orderId;
  $('resetDialog').style.display = 'flex';
}

function resetForSameOrder(): void {
  $('resetDialog').style.display = 'none';
  state.barcode = '';
  state.status = '';
  state.photoDataUrl = '';
  clearBarcode();
  removePhoto();
  document.querySelectorAll<HTMLButtonElement>('.status-btn').forEach((b) => b.classList.remove('selected'));
  ['barcode', 'status', 'photo'].forEach(clearError);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetFull(): void {
  $('resetDialog').style.display = 'none';
  ($('registrationForm') as HTMLFormElement).reset();
  state.barcode = '';
  state.status = '';
  state.photoDataUrl = '';
  state.manualOpen = false;
  clearBarcode();
  removePhoto();
  document.querySelectorAll<HTMLButtonElement>('.status-btn').forEach((b) => b.classList.remove('selected'));
  $('manualEntry').style.display = 'none';
  ['orderId', 'dealer', 'operator', 'barcode', 'status', 'photo'].forEach(clearError);
  $<HTMLInputElement>('date').value = todayISO();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Init ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  I18n.init();
  populateDealers();
  $<HTMLInputElement>('date').value = todayISO();

  document.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => I18n.setLang(btn.dataset.lang as Parameters<typeof I18n.setLang>[0]));
  });

  $('openScannerBtn').addEventListener('click', openScanner);
  $('closeScannerBtn').addEventListener('click', closeScanner);
  $('scannerModal').addEventListener('click', (e) => {
    if (e.target === $('scannerModal')) closeScanner();
  });

  $('clearBarcode').addEventListener('click', clearBarcode);
  $('toggleManualBtn').addEventListener('click', toggleManualEntry);
  $<HTMLInputElement>('manualBarcode').addEventListener('input', (e) => {
    if ((e.target as HTMLInputElement).value.trim()) clearError('barcode');
  });

  document.querySelectorAll<HTMLButtonElement>('.status-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectStatus(btn.dataset.status as StatusKey));
  });

  $<HTMLInputElement>('photoInput').addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) handlePhoto(file);
  });
  $('removePhotoBtn').addEventListener('click', removePhoto);

  $('registrationForm').addEventListener('submit', handleSubmit);

  $('btnSameOrder').addEventListener('click', resetForSameOrder);
  $('btnNewOrder').addEventListener('click', resetFull);

  $<HTMLInputElement>('orderId').addEventListener('input', () => clearError('orderId'));
  $<HTMLInputElement>('operator').addEventListener('input', () => clearError('operator'));
  $<HTMLSelectElement>('dealer').addEventListener('change', () => clearError('dealer'));
});
