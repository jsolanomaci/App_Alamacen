// ── TAW App · app.js  (compiled from src/app.ts) ─────────────────────────────
// Source of truth: TAW app/src/app.ts
// Improvements vs original: image compression, storage quota warning,
// typed status config, void Scanner.stop(), robust photo fallback.

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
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

const state = {
  barcode: '',
  status: '',
  photoDataUrl: '',
  manualOpen: false,
  scannerOpen: false,
};

// ── DOM helpers ───────────────────────────────────────────────────────────────

const $ = id => document.getElementById(id);
let toastTimer = null;

function showToast(msg, type = 'success', duration = 3000) {
  const toast = $('toast');
  toast.textContent = msg;
  toast.className = `toast toast--${type} toast--visible`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('toast--visible'), duration);
}

function setBarcode(code) {
  state.barcode = code;
  $('barcodeValue').textContent = code;
  $('barcodeResult').style.display = 'flex';
  $('openScannerBtn').style.display = 'none';
  clearError('barcode');
}

function clearBarcode() {
  state.barcode = '';
  $('barcodeResult').style.display = 'none';
  $('openScannerBtn').style.display = 'flex';
  $('manualBarcode').value = '';
}

function setError(field, msg) {
  const el = $(`error-${field}`);
  if (el) el.textContent = msg;
  const input = $(field);
  if (input) input.classList.add('error');
}

function clearError(field) {
  const el = $(`error-${field}`);
  if (el) el.textContent = '';
  const input = $(field);
  if (input) input.classList.remove('error');
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// ── Dealers ───────────────────────────────────────────────────────────────────

function populateDealers() {
  const select = $('dealer');
  const dealers = DB.getDealers();
  while (select.options.length > 1) select.remove(1);
  dealers.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    select.appendChild(opt);
  });
}

// ── Scanner modal ─────────────────────────────────────────────────────────────

function openScanner() {
  $('scannerModal').style.display = 'flex';
  state.scannerOpen = true;
  Scanner.start('reader', (code) => {
    closeScanner();
    setBarcode(code);
  }).catch(() => {
    closeScanner();
    showManualEntry();
    showToast('Cámara no disponible. Usa la entrada manual.', 'warning');
  });
}

function closeScanner() {
  void Scanner.stop();
  state.scannerOpen = false;
  $('scannerModal').style.display = 'none';
}

// ── Manual entry ──────────────────────────────────────────────────────────────

function showManualEntry() {
  state.manualOpen = true;
  $('manualEntry').style.display = 'block';
  $('toggleManualBtn').classList.add('active');
}

function toggleManualEntry() {
  state.manualOpen = !state.manualOpen;
  $('manualEntry').style.display = state.manualOpen ? 'block' : 'none';
  $('toggleManualBtn').classList.toggle('active', state.manualOpen);
}

// ── Status selection ──────────────────────────────────────────────────────────

function selectStatus(statusKey) {
  state.status = statusKey;
  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.status === statusKey);
  });
  clearError('status');
}

// ── Photo compression ─────────────────────────────────────────────────────────

function compressImage(file) {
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
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', PHOTO_QUALITY));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function checkStorageQuota() {
  try {
    const used = new Blob(Object.values(localStorage)).size;
    const usedMB = used / 1024 / 1024;
    if (usedMB >= PHOTO_WARN_MB) {
      showToast(
        `Almacenamiento casi lleno (${usedMB.toFixed(1)} MB). Exporta y limpia el dashboard.`,
        'warning',
        6000,
      );
    }
  } catch {
    // best-effort
  }
}

function handlePhoto(file) {
  const label = $('photoUploadLabel');
  label.style.opacity = '0.5';
  label.style.pointerEvents = 'none';

  const applyPhoto = (dataUrl) => {
    state.photoDataUrl = dataUrl;
    $('photoImg').src = dataUrl;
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
      reader.onload = (e) => applyPhoto(e.target.result);
      reader.readAsDataURL(file);
    });
}

function removePhoto() {
  state.photoDataUrl = '';
  $('photoInput').value = '';
  $('photoPreview').style.display = 'none';
  $('photoUploadLabel').style.display = 'flex';
}

// ── Validation ────────────────────────────────────────────────────────────────

function validate() {
  let valid = true;

  if (!$('orderId').value.trim()) {
    setError('orderId', I18n.t('errorOrderId'));
    valid = false;
  } else clearError('orderId');

  if (!$('dealer').value) {
    setError('dealer', I18n.t('errorDealer'));
    valid = false;
  } else clearError('dealer');

  if (!$('operator').value.trim()) {
    setError('operator', I18n.t('errorOperator'));
    valid = false;
  } else clearError('operator');

  const manualCode = $('manualBarcode').value.trim();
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

function handleSubmit(e) {
  e.preventDefault();
  if (!validate()) {
    showToast(I18n.t('toastError'), 'error');
    return;
  }

  const cfg = STATUS_CONFIG[state.status];
  const record = DB.saveRecord({
    orderId:     $('orderId').value.trim(),
    dealer:      $('dealer').value,
    operator:    $('operator').value.trim(),
    date:        $('date').value || todayISO(),
    barcode:     state.barcode,
    status:      state.status,
    statusLabel: I18n.t(cfg.labelKey),
    photoUrl:    state.photoDataUrl,
  });

  showToast(I18n.t('toastSuccess'), 'success');
  checkStorageQuota();

  try { Email.send(record); } catch (err) { console.warn('Email error:', err); }

  setTimeout(() => showResetDialog(record.orderId), 600);
}

// ── Reset dialog ──────────────────────────────────────────────────────────────

function showResetDialog(orderId) {
  $('dialogOrderId').textContent = orderId;
  $('resetDialog').style.display = 'flex';
}

function resetForSameOrder() {
  $('resetDialog').style.display = 'none';
  state.barcode = '';
  state.status = '';
  state.photoDataUrl = '';
  clearBarcode();
  removePhoto();
  document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('selected'));
  ['barcode', 'status', 'photo'].forEach(clearError);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetFull() {
  $('resetDialog').style.display = 'none';
  $('registrationForm').reset();
  state.barcode = '';
  state.status = '';
  state.photoDataUrl = '';
  state.manualOpen = false;
  clearBarcode();
  removePhoto();
  document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('selected'));
  $('manualEntry').style.display = 'none';
  ['orderId', 'dealer', 'operator', 'barcode', 'status', 'photo'].forEach(clearError);
  $('date').value = todayISO();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Init ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  I18n.init();
  populateDealers();
  $('date').value = todayISO();

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => I18n.setLang(btn.dataset.lang));
  });

  $('openScannerBtn').addEventListener('click', openScanner);
  $('closeScannerBtn').addEventListener('click', closeScanner);
  $('scannerModal').addEventListener('click', e => {
    if (e.target === $('scannerModal')) closeScanner();
  });

  $('clearBarcode').addEventListener('click', clearBarcode);
  $('toggleManualBtn').addEventListener('click', toggleManualEntry);
  $('manualBarcode').addEventListener('input', e => {
    if (e.target.value.trim()) clearError('barcode');
  });

  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.addEventListener('click', () => selectStatus(btn.dataset.status));
  });

  $('photoInput').addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (file) handlePhoto(file);
  });
  $('removePhotoBtn').addEventListener('click', removePhoto);

  $('registrationForm').addEventListener('submit', handleSubmit);

  $('btnSameOrder').addEventListener('click', resetForSameOrder);
  $('btnNewOrder').addEventListener('click', resetFull);

  $('orderId').addEventListener('input', () => clearError('orderId'));
  $('operator').addEventListener('input', () => clearError('operator'));
  $('dealer').addEventListener('change', () => clearError('dealer'));
});
