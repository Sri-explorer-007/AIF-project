import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface QrCodeCardProps {
  value: string;
  title: string;
  subtitle?: string;
  size?: number;
  allowDownload?: boolean;
  downloadFileName?: string;
}

export function QrCodeCard({
  value,
  title,
  subtitle,
  size = 168,
  allowDownload = false,
  downloadFileName = 'AIF-QR-Pass.png',
}: QrCodeCardProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setError(false);
    if (!value || !String(value).trim()) {
      setError(true);
      setDataUrl('');
      return;
    }
    QRCode.toDataURL(String(value).trim(), {
      width: Math.max(360, size * 2),
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#1E5086',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = downloadFileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="flex flex-col items-center bg-surface border border-hairline rounded-xl p-4 sm:p-5 text-center max-w-full">
      <div
        className="flex items-center justify-center bg-white border border-hairline rounded-lg p-2 max-w-full"
        style={{ width: size + 16, height: size + 16 }}
      >
        {error ? (
          <span className="text-xs text-accent-red px-2 font-medium">
            Could not generate QR code. Use token below.
          </span>
        ) : dataUrl ? (
          <img
            src={dataUrl}
            alt={`QR code for ${title}`}
            width={size}
            height={size}
            className="block w-full h-full object-contain"
          />
        ) : (
          <div className="w-full h-full aif-skeleton rounded" />
        )}
      </div>
      <p className="mt-3 text-sm font-semibold text-navy-900 break-words max-w-full">{title}</p>
      {subtitle && <p className="text-xs text-ink-muted mt-0.5 break-words max-w-full">{subtitle}</p>}
      <p className="mt-2 font-mono text-[11px] sm:text-xs text-royal-600 tabular-nums tracking-tight break-all max-w-full">
        {value}
      </p>
      {allowDownload && dataUrl && (
        <button
          type="button"
          onClick={handleDownload}
          className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer print:hidden"
        >
          <Download className="w-3.5 h-3.5" />
          Download Pass PNG
        </button>
      )}
    </div>
  );
}
