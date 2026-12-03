import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode } from 'lucide-react';

interface QrCodePreviewProps {
  value: string;
  size?: number;
  label?: string;
}

export const QrCodePreview: React.FC<QrCodePreviewProps> = ({
  value,
  size = 140,
  label,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (error || !dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg border border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400 text-xs gap-1"
      >
        <QrCode className="w-6 h-6" />
        <span>QR Ready</span>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div className="p-2 bg-white border border-slate-200 rounded-lg">
        <img
          src={dataUrl}
          alt={label ? `QR code for ${label}` : 'Faculty QR Code'}
          width={size}
          height={size}
          referrerPolicy="no-referrer"
          className="block rounded-xs"
        />
      </div>
      <span className="text-[11px] font-mono text-slate-500 text-center max-w-[180px] truncate">
        {value}
      </span>
    </div>
  );
};
