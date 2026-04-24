// ── Ambient declaration for the html5-qrcode UMD global ─────────────────────
// If you add @types/html5-qrcode or the library ships its own .d.ts,
// remove this block and let the package types take over.

declare class Html5Qrcode {
  constructor(elementId: string);
  start(
    cameraIdOrConstraints: { facingMode: string } | string,
    config: Html5QrcodeConfig,
    onSuccess: (decodedText: string, decodedResult: unknown) => void,
    onError: (errorMessage: string) => void,
  ): Promise<void>;
  stop(): Promise<void>;
}

declare const Html5QrcodeScanType: {
  SCAN_TYPE_CAMERA: number;
};

interface Html5QrcodeConfig {
  fps: number;
  qrbox: { width: number; height: number };
  aspectRatio?: number;
  supportedScanTypes?: number[];
}
// ─────────────────────────────────────────────────────────────────────────────

type ScanSuccessCallback = (decodedText: string) => void;

const Scanner = {
  instance: null as Html5Qrcode | null,
  onSuccess: null as ScanSuccessCallback | null,

  start(containerId: string, onSuccess: ScanSuccessCallback): Promise<void> {
    this.onSuccess = onSuccess;
    this.instance = new Html5Qrcode(containerId);

    const config: Html5QrcodeConfig = {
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
      .catch((err: unknown) => {
        console.error('Scanner error:', err);
        throw err;
      });
  },

  stop(): Promise<void> {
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

export default Scanner;
