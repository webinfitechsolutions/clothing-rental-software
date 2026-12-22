import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { buildGarmentQRUrl, cn } from '@/lib/utils';
import type { Garment } from '@/types';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

interface QRHangTagProps {
  garment: Garment;
  compact?: boolean;
  className?: string;
}

/**
 * Printable Luxury QR Hang-Tag — branding driven by Settings → Business Name.
 * Contains genuine scannable QR code pointing to the garment's detail URL with its unique token.
 */
export const QRHangTag: React.FC<QRHangTagProps> = ({ garment, compact = false, className }) => {
  const { settings } = useStore();
  const qrValue = buildGarmentQRUrl(garment.id, garment.qrToken);

  return (
    <div
      className={cn(
        'hang-tag-card relative bg-white rounded-2xl border-2 border-[#C6A16B] overflow-hidden shadow-md flex flex-col text-center',
        compact ? 'w-full max-w-[230px]' : 'w-full max-w-[270px]',
        !garment.qrEnabled && 'opacity-70 grayscale-[40%]',
        className
      )}
    >
      {/* Top string punch hole + luxury navy header */}
      <div className="bg-[#18243A] text-white px-4 pt-3 pb-3.5 relative">
        <div className="mx-auto mb-2 h-3.5 w-3.5 rounded-full bg-[#F7F4EE] border-2 border-[#C6A16B] shadow-inner" />
        <p className="font-display text-lg font-bold tracking-[0.22em] text-[#C6A16B] leading-none truncate">
          {settings.businessName}
        </p>
        <p className="text-[9px] uppercase tracking-[0.24em] text-white/75 mt-1 truncate">
          {settings.city}
        </p>
      </div>

      {/* Gold accent rule */}
      <div className="h-1 bg-gradient-to-r from-[#C6A16B] via-[#E8CFA5] to-[#C6A16B]" />

      {/* Garment photo */}
      <div className="p-3 pb-2">
        <div className={cn('mx-auto rounded-xl overflow-hidden bg-[#F7F4EE] border border-[#E7E0D3]', compact ? 'h-24 w-20' : 'h-32 w-24')}>
          <img
            src={garment.photos[0]}
            alt={garment.name}
            className="h-full w-full object-cover object-top"
          />
        </div>
        <h4 className="mt-2.5 text-xs font-bold text-[#18243A] line-clamp-1 px-1">
          {garment.name}
        </h4>
        <div className="mt-1 flex items-center justify-center gap-1.5 text-[10px] font-medium text-[#6B675E]">
          <span className="px-1.5 py-0.5 rounded bg-[#F7F4EE] border border-[#E7E0D3]">
            {garment.category}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#F7F4EE] border border-[#E7E0D3]">
            {garment.size}
          </span>
        </div>
      </div>

      {/* Genuine Scannable QR Code */}
      <div className="px-4 pb-3 flex flex-col items-center">
        <div className="p-2.5 rounded-xl bg-white border border-[#E0D6C4] shadow-xs relative">
          <QRCodeSVG
            value={qrValue}
            size={compact ? 104 : 124}
            level="M"
            bgColor="#FFFFFF"
            fgColor="#18243A"
            includeMargin={false}
          />
          {!garment.qrEnabled && (
            <div className="absolute inset-0 bg-white/85 rounded-xl flex flex-col items-center justify-center text-rose-700">
              <ShieldOff className="h-7 w-7" />
              <span className="text-[10px] font-bold uppercase tracking-wider mt-1">
                Disabled
              </span>
            </div>
          )}
        </div>

        <p className="mt-2 font-mono text-xs font-bold tracking-wider text-[#18243A]">
          {garment.id}
        </p>
        <p className="text-[9px] font-mono text-[#7C776D] flex items-center gap-1 mt-0.5">
          {garment.qrEnabled ? (
            <ShieldCheck className="h-2.5 w-2.5 text-emerald-600" />
          ) : (
            <ShieldOff className="h-2.5 w-2.5 text-rose-600" />
          )}
          {garment.qrToken}
        </p>
      </div>

      {/* Bottom Luxury Footer */}
      <div className="bg-[#FBF9F5] border-t border-[#EAE2D3] px-3 py-1.5 text-[9px] uppercase tracking-[0.16em] text-[#A6824E] font-semibold">
        Scan to Track • Rent • Return
      </div>
    </div>
  );
};
