import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Search, QrCode, ShieldAlert, ArrowRight } from 'lucide-react';
import { Button, Input, Modal, StatusBadge } from '@/components/ui/primitives';
import { useStore } from '@/context/StoreContext';
import type { Garment } from '@/types';

interface QRScannerWidgetProps {
  onResolved?: (garment: Garment, status: 'valid' | 'disabled' | 'revoked', token?: string) => void;
  autoStartCamera?: boolean;
  compact?: boolean;
}

export const QRScannerWidget: React.FC<QRScannerWidgetProps> = ({
  onResolved,
  autoStartCamera = false,
  compact = false,
}) => {
  const { resolveQRScan, openGarment, garments, settings } = useStore();
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'warning';
    title: string;
    message: string;
    garment?: Garment;
  } | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerIdRef = useRef(`gj5-qr-${Math.random().toString(36).slice(2, 8)}`);

  const stopCamera = async () => {
    try {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop();
      }
      scannerRef.current?.clear();
    } catch {
      // ignore stop errors
    } finally {
      setCameraActive(false);
    }
  };

  const handlePayload = (raw: string) => {
    if (!raw.trim()) return;
    setFeedback(null);
    const result = resolveQRScan(raw);
    if (result.status === 'not-found' || !result.garment) {
      setFeedback({
        type: 'error',
        title: 'Tag Not Recognized',
        message: `No garment matched "${raw.trim()}". Try entering the Garment ID (e.g. CRS-BRL-001) or QR token.`,
      });
      return;
    }

    if (result.status === 'revoked') {
      setFeedback({
        type: 'warning',
        title: 'Revoked / Replaced QR Tag!',
        message: `This QR token (${result.token}) was disabled and replaced for ${result.garment.name}. Do not accept this physical tag.`,
        garment: result.garment,
      });
      if (onResolved) onResolved(result.garment, 'revoked', result.token);
      return;
    }

    if (result.status === 'disabled') {
      setFeedback({
        type: 'warning',
        title: 'QR Tag Currently Disabled',
        message: `The QR tag for ${result.garment.name} (${result.garment.id}) is disabled. Reactivate or regenerate it from QR Tag Management.`,
        garment: result.garment,
      });
      if (onResolved) onResolved(result.garment, 'disabled', result.token);
      return;
    }

    stopCamera();
    if (onResolved) {
      onResolved(result.garment, 'valid', result.token);
    } else {
      openGarment(result.garment.id, result.token);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    setFeedback(null);
    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode(readerIdRef.current);
      }
      setCameraActive(true);
      await scannerRef.current.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          handlePayload(decodedText);
        },
        () => {}
      );
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? 'Camera access unavailable in this browser/device. Use manual ID lookup or instant demo scan below.'
          : 'Could not start camera. Please use manual search below.'
      );
    }
  };

  useEffect(() => {
    if (autoStartCamera) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const demoGarments = garments.slice(0, compact ? 3 : 4);

  return (
    <div className="space-y-4">
      {/* Camera Viewport */}
      <div className="relative rounded-2xl overflow-hidden bg-[#101929] border border-[#2A3C5C] min-h-[250px] flex flex-col items-center justify-center p-4">
        <div
          id={readerIdRef.current}
          className={cameraActive ? 'w-full max-w-sm rounded-xl overflow-hidden' : 'hidden'}
        />

        {!cameraActive && (
          <div className="text-center py-6 px-4 max-w-sm">
            <div className="mx-auto h-16 w-16 rounded-2xl border border-[#C6A16B]/40 bg-[#C6A16B]/10 flex items-center justify-center mb-4">
              <QrCode className="h-8 w-8 text-[#C6A16B]" />
            </div>
            <h4 className="font-display text-2xl font-semibold text-white">
              Live Camera QR Scanner
            </h4>
            <p className="text-xs text-white/65 mt-1.5 leading-relaxed">
              Point your phone or tablet camera at any {settings.businessName} hang-tag to inspect availability, issue, return, or send for cleaning.
            </p>
            <Button variant="gold" className="mt-5" onClick={startCamera}>
              <Camera className="h-4 w-4" /> Start Camera Scan
            </Button>
          </div>
        )}

        {cameraActive && (
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={stopCamera} className="bg-white/10 text-white border-white/20 hover:bg-white/20">
              <CameraOff className="h-4 w-4" /> Stop Camera
            </Button>
          </div>
        )}

        {cameraError && (
          <div className="mt-3 max-w-md rounded-xl bg-amber-500/15 border border-amber-400/30 px-3.5 py-2 text-xs text-amber-200 text-center">
            {cameraError}
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={
            feedback.type === 'error'
              ? 'rounded-xl border border-rose-200 bg-rose-50 p-3.5 flex gap-3 items-start'
              : 'rounded-xl border border-amber-300 bg-amber-50 p-3.5 flex gap-3 items-start'
          }
        >
          <ShieldAlert
            className={
              feedback.type === 'error'
                ? 'h-5 w-5 text-rose-600 shrink-0 mt-0.5'
                : 'h-5 w-5 text-amber-600 shrink-0 mt-0.5'
            }
          />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-[#18243A]">{feedback.title}</p>
            <p className="text-xs text-[#4A4950] mt-0.5">{feedback.message}</p>
            {feedback.garment && (
              <Button
                variant="outline"
                size="sm"
                className="mt-2.5"
                onClick={() => openGarment(feedback.garment!.id)}
              >
                Open Active Record ({feedback.garment.id}) <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Manual Garment ID / Token Fallback */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handlePayload(manualInput);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#8E8A80] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Enter Garment ID (CRS-BRL-001) or QR Token..."
            className="pl-10"
          />
        </div>
        <Button type="submit">Look Up</Button>
      </form>

      {/* One-Click Demo Tag Simulator */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B5E] mb-2">
          Quick Demo Scan (Tap to simulate scanning a physical tag)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {demoGarments.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => handlePayload(g.qrToken)}
              className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] hover:bg-white hover:border-[#C6A16B] transition-all text-left cursor-pointer group"
            >
              <img
                src={g.photos[0]}
                alt={g.name}
                className="h-11 w-9 rounded-lg object-cover object-top shrink-0 border border-[#E7E0D3]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#18243A] truncate group-hover:text-[#A6824E]">
                  {g.name}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-mono text-[10px] text-[#6B675E]">{g.id}</span>
                  <StatusBadge status={g.status} />
                </div>
              </div>
              <QrCode className="h-4 w-4 text-[#C6A16B] shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const QuickScanModal: React.FC = () => {
  const { quickScanOpen, setQuickScanOpen, openGarment } = useStore();
  return (
    <Modal
      open={quickScanOpen}
      onOpenChange={setQuickScanOpen}
      title="Scan Garment QR Tag"
      subtitle="Use your device camera, enter a garment ID, or simulate a showroom scan."
      size="md"
    >
      <QRScannerWidget
        compact
        onResolved={(garment, status, token) => {
          if (status === 'valid') {
            setQuickScanOpen(false);
            openGarment(garment.id, token);
          }
        }}
      />
    </Modal>
  );
};
