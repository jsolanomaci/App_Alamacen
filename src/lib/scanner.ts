import { Html5Qrcode } from 'html5-qrcode';

class ScannerService {
  private instance: Html5Qrcode | null = null;

  async start(containerId: string, onSuccess: (text: string) => void, onError?: (msg: string) => void): Promise<void> {
    try {
      this.instance = new Html5Qrcode(containerId);
      await this.instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 280, height: 160 }, aspectRatio: 1.5 },
        (decodedText) => {
          this.stop();
          onSuccess(decodedText);
        },
        () => {} // ignore frame errors
      );
    } catch (err: any) {
      console.error('Scanner error:', err);
      if (onError) onError(err.message || 'Error al iniciar la cámara');
    }
  }

  async stop(): Promise<void> {
    if (this.instance) {
      try {
        await this.instance.stop();
        this.instance.clear();
      } catch (e) {
        // ignore
      } finally {
        this.instance = null;
      }
    }
  }
}

export const Scanner = new ScannerService();
