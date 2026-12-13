import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X } from 'lucide-react';

interface QrCameraModalProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

export default function QrCameraModal({ onScanSuccess, onClose }: QrCameraModalProps) {
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const hasScannedRef = useRef(false);

  useEffect(() => {
    const elementId = 'parada-qr-reader';
    const html5QrCode = new Html5Qrcode(elementId);
    scannerRef.current = html5QrCode;

    html5QrCode
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (hasScannedRef.current) return;
          hasScannedRef.current = true;

          html5QrCode
            .stop()
            .catch(() => {})
            .finally(() => {
              onScanSuccess(decodedText);
            });
        },
        () => {
          // Ignore per-frame decode misses while aiming camera
        }
      )
      .catch((err) => {
        console.error('Camera start error:', err);
        setCameraError(
          'Unable to access camera. Check browser camera permissions or use manual plate lookup.'
        );
      });

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-bold text-slate-900">Scan Student QR Pass</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cameraError ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
            {cameraError}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border-2 border-slate-900 bg-black">
            <div id="parada-qr-reader" className="w-full" />
          </div>
        )}

        <p className="text-xs text-center text-slate-500">
          Align the student&apos;s PARADA QR code inside the frame to verify automatically.
        </p>
      </div>
    </div>
  );
}