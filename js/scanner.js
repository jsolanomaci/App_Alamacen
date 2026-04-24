// ── TAW App · scanner.js  (compiled from src/scanner.ts) ─────────────────────
// Source of truth: TAW app/src/scanner.ts

const Scanner = {
  instance: null,
  onSuccess: null,

  start(containerId, onSuccess) {
    this.onSuccess = onSuccess;
    this.instance = new Html5Qrcode(containerId);

    const config = {
      fps: 10,
      qrbox: { width: 280, height: 160 },
      aspectRatio: 1.5,
      supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
    };

    return this.instance
      .start(
        { facingMode: 'environment' },
        config,
        (decodedText) => {
          void this.stop();
          this.onSuccess?.(decodedText);
        },
        () => {}, // ignore per-frame errors
      )
      .catch((err) => {
        console.error('Scanner error:', err);
        throw err;
      });
  },

  stop() {
    if (this.instance) {
      return this.instance
        .stop()
        .catch(() => {})
        .finally(() => {
          this.instance = null;
        });
    }
    return Promise.resolve();
  },
};
