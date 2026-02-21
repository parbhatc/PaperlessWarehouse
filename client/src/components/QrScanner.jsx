import { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { Html5Qrcode } from 'html5-qrcode';

export default function QrScanner({ onScan, onClose }) {
  const html5QrRef = useRef(null);

  useEffect(() => {
    const stopScanner = () => {
      if (html5QrRef.current?.isScanning) {
        html5QrRef.current.stop().catch(() => {});
        html5QrRef.current = null;
      }
    };

    const startScanner = async () => {
      try {
        const html5Qr = new Html5Qrcode('qr-reader');
        html5QrRef.current = html5Qr;
        await html5Qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            onScan(String(decodedText).trim());
            stopScanner();
            onClose?.();
          },
          () => {}
        );
      } catch (e) {
        toast.error(e.message || 'Could not start camera');
      }
    };

    startScanner();
    return () => {
      stopScanner();
    };
  }, [onScan, onClose]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4"
      style={{ top: 0, left: 0, right: 0, bottom: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div id="qr-reader" className="rounded-xl overflow-hidden bg-industrial-panel" />
        <p className="text-center text-gray-400 mt-2 text-sm">
          Position the LP code within the frame
        </p>
        <button
          type="button"
          onClick={() => {
            if (html5QrRef.current?.isScanning) html5QrRef.current.stop().catch(() => {});
            onClose?.();
          }}
          className="mt-4 w-full py-3 rounded-xl bg-industrial-panel border border-industrial-border text-white font-medium"
        >
          Close scanner
        </button>
      </div>
    </div>
  );
}
