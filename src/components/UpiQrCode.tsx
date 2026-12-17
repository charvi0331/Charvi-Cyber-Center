import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface UpiQrCodeProps {
  uri: string;
  size?: number;
  className?: string;
}

export default function UpiQrCode({ uri, size = 112, className = '' }: UpiQrCodeProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    if (!uri) {
      setSvgMarkup('');
      setError(false);
      return;
    }

    QRCode.toString(uri, {
      type: 'svg',
      width: size,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((svg) => {
        if (active) {
          setSvgMarkup(svg);
          setError(false);
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
        }
      });

    return () => {
      active = false;
    };
  }, [uri, size]);

  if (!uri || error || !svgMarkup) {
    return null;
  }

  return (
    <div
      className={`inline-block bg-white p-1.5 border border-slate-200 rounded-md ${className}`}
      style={{ width: size + 14, height: size + 14 }}
      aria-label="UPI Payment QR Code"
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}
