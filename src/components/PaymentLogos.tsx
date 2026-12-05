import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const LOGO_HEIGHT_CLASS = 'h-[30px]';

// 1. bKash Official Logo (Vector Path + Typography)
export const BkashLogo: React.FC<LogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className={`${LOGO_HEIGHT_CLASS} w-auto text-[#E2136E]`}
        viewBox="0 0 88.07 40"
        aria-label="bKash Logo"
      >
        <title>bKash Logo</title>
        <path
          fill="currentColor"
          d="M46.71 15.78v1.44c-.53-.84-2.01-1.38-2.83-1.27-.83.12-2.12.79-2.81 2.3-.77-1.59-2.23-2.5-3.34-2.5h-3.4v1.69h2.22c.98 0 2-.1 2.92.73.39.36.55.76.66 1.28.29 1.31-.29 2.89-1.82 2.93-.46.01-.99-.03-1.44-.17l-.12.12c.37.49.65 1.03.94 1.57.88-.16 1.8-.7 2.41-1.31.42-.42.74-.87.96-1.37.2.49.49.95.86 1.37.55.61 1.37 1.15 2.17 1.31.26-.53.51-1.08.85-1.57l-.11-.12c-.4.13-.88.18-1.29.17-1.58-.04-1.87-1.67-1.62-2.93.21-1.08 1.16-2.14 2.11-2.21 1.05-.09 2.33.8 2.59 1.89.14.58.19 1.22.19 1.81v9.86s.48-.07.75-.07c.3 0 .77.07.77.07V15.77h-1.64ZM5.96 10.05c2.66-.26 6.75 3.17 7.09 3.92l.25-.04v-1.98c-1.87-.99-4.48-3.02-7.95-2.77C1.51 9.46 0 11.72 0 15.7v15.12s.43-.08.72-.08c.31 0 .82.08.82.08V17.45h10.21v1.09c-5.61.1-8.04 3.23-8.04 5.92 0 3.27 3.38 6.35 9.32 6.35h.26V15.75H1.69l-.02-.04c-.1-.2-.12-.89-.12-.89-.03-2.55 1.66-4.5 4.41-4.77m-.24 14.51c0-2.36 2.62-4.63 6.04-5.12v10.75c-3.75-.65-6.04-3.6-6.04-5.62ZM13.7 15.75v1.7h10.51v1.09c-5.61.1-8.04 3.23-8.04 5.92 0 3.27 3.38 6.35 9.32 6.35h.26V19.63h.16c1.89-.05 3.01 1.14 3.08 2.69.06 1.51-1.11 2.35-1.67 2.51v.23l1.45-.04c.8-1.01 1.32-2.14 1.27-3.36-.09-2.12-1.51-3.14-4.28-3.1v-1.1h6.65v13.37s.44-.08.75-.08c.29 0 .79.08.79.08V15.77H13.7Zm4.47 8.81c0-2.36 2.62-4.63 6.04-5.12v10.75c-3.75-.65-6.04-3.6-6.04-5.62ZM60.75 19.82l2.4 10.48 15.34-7.65zM65.26 2.42 60.7 18.89l18.5 2.9zM45.23 0l19.14 2.29-4.53 16.38zM44.64 3.29h2.13l5.99 7.64zM80.13 21.68l-5.57-7.69 9-1.61zM78.78 24.76l.57-1.72-14.04 7.13zM59.85 19.76l2.93 13.17-8.7 7.07zM82.96 16.29l5.11-.08-3.69-3.76z"
        />
      </svg>
    </div>
  );
};

// 2. Nagad Official Logo
export const NagadLogo: React.FC<LogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <img
        src="/logos/nagad.png"
        alt="Nagad Logo"
        className={`${LOGO_HEIGHT_CLASS} w-auto object-contain`}
      />
    </div>
  );
};

// 3. Rocket DBBL Logo (Dutch-Bangla Bank Rocket)
export const RocketLogo: React.FC<LogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <img
        src="/logos/rocket.jpg"
        alt="Rocket Logo"
        className={`${LOGO_HEIGHT_CLASS} w-auto object-contain rounded-md`}
      />
    </div>
  );
};

// 4. Upay Logo (UCB Fintech Digital Wallet)
export const UpayLogo: React.FC<LogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <img
        src="/logos/upay.webp"
        alt="Upay Logo"
        className={`${LOGO_HEIGHT_CLASS} w-auto object-contain rounded-md`}
      />
    </div>
  );
};

// 5. SSLCommerz Logo (Combined icon left + wordmark right)
export const SslcommerzLogo: React.FC<LogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`} aria-label="SSLCommerz Logo">
      <img
        src="/logos/sslcommerz-icon.webp"
        alt="SSLCommerz Icon"
        className={`${LOGO_HEIGHT_CLASS} w-auto object-contain rounded-md`}
      />
      <img
        src="/logos/sslcommerz-text.png"
        alt="SSLCommerz"
        className={`${LOGO_HEIGHT_CLASS} w-auto object-contain`}
      />
    </div>
  );
};

// 6. Bangla QR Logo (Interoperable National QR Emblem + Wordmark SVG)
export const BanglaQrLogo: React.FC<LogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`} aria-label="Bangla QR Logo">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className={`${LOGO_HEIGHT_CLASS} w-auto`}
        viewBox="0 0 118 36"
        role="img"
        aria-label="Bangla QR"
      >
        <title>Bangla QR</title>
        {/* QR Matrix Frame in Bangladesh National Green (#006A4E) & Red (#F42A41) */}
        <rect x="2" y="3" width="30" height="30" rx="5" fill="#ECFDF5" stroke="#006A4E" strokeWidth="1.8" />
        {/* Top-left finder */}
        <rect x="6" y="7" width="8" height="8" rx="1.5" fill="none" stroke="#006A4E" strokeWidth="2" />
        <rect x="8.8" y="9.8" width="2.4" height="2.4" fill="#006A4E" />
        {/* Top-right finder */}
        <rect x="20" y="7" width="8" height="8" rx="1.5" fill="none" stroke="#006A4E" strokeWidth="2" />
        <rect x="22.8" y="9.8" width="2.4" height="2.4" fill="#006A4E" />
        {/* Bottom-left finder */}
        <rect x="6" y="21" width="8" height="8" rx="1.5" fill="none" stroke="#006A4E" strokeWidth="2" />
        <rect x="8.8" y="23.8" width="2.4" height="2.4" fill="#006A4E" />
        {/* Center Red National Disc + Data Pixels */}
        <circle cx="17" cy="18" r="3.4" fill="#F42A41" />
        <rect x="20" y="21" width="3" height="3" rx="0.5" fill="#006A4E" />
        <rect x="25" y="21" width="3" height="3" rx="0.5" fill="#006A4E" />
        <rect x="22.5" y="25.5" width="5.5" height="3" rx="0.5" fill="#006A4E" />

        {/* Typography: Bangla + Red QR Pill */}
        <text
          x="38"
          y="23"
          fill="#059669"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="14.5"
          fontWeight="800"
          letterSpacing="-0.3"
        >
          Bangla
        </text>
        <rect x="88" y="9" width="27" height="18" rx="4" fill="#F42A41" />
        <text
          x="101.5"
          y="22"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="11.5"
          fontWeight="900"
          letterSpacing="0.4"
        >
          QR
        </text>
      </svg>
    </div>
  );
};

// 7. Cash on Delivery (COD) Logo (Vector Banknote Emblem + COD Lockup SVG)
export const CodLogo: React.FC<LogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`} aria-label="Cash on Delivery (COD) Logo">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className={`${LOGO_HEIGHT_CLASS} w-auto`}
        viewBox="0 0 128 36"
        role="img"
        aria-label="Cash on Delivery"
      >
        <title>Cash on Delivery (COD)</title>
        {/* Banknote / Cash Icon Badge */}
        <rect x="2" y="4" width="34" height="28" rx="6" fill="#059669" />
        <rect x="6" y="9" width="26" height="18" rx="3" fill="none" stroke="#ECFDF5" strokeWidth="1.7" />
        <circle cx="19" cy="18" r="4.5" fill="#ECFDF5" />
        <text
          x="19"
          y="21"
          textAnchor="middle"
          fill="#059669"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="9"
          fontWeight="900"
        >
          ৳
        </text>
        <circle cx="9.5" cy="18" r="1.2" fill="#A7F3D0" />
        <circle cx="28.5" cy="18" r="1.2" fill="#A7F3D0" />

        {/* Typography: COD + Cash on Delivery */}
        <text
          x="42"
          y="18.5"
          fill="#059669"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="13.5"
          fontWeight="900"
          letterSpacing="0.4"
        >
          COD
        </text>
        <text
          x="42"
          y="29"
          fill="#64748B"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="7.4"
          fontWeight="700"
          letterSpacing="0.15"
        >
          CASH ON DELIVERY
        </text>
      </svg>
    </div>
  );
};

export const GatewayLogo: React.FC<{ code: string; size?: 'sm' | 'md' | 'lg'; className?: string }> = ({
  code,
  size = 'md',
  className = ''
}) => {
  switch (code.toLowerCase()) {
    case 'bkash':
      return <BkashLogo size={size} className={className} />;
    case 'nagad':
      return <NagadLogo size={size} className={className} />;
    case 'rocket':
      return <RocketLogo size={size} className={className} />;
    case 'upay':
      return <UpayLogo size={size} className={className} />;
    case 'sslcommerz':
      return <SslcommerzLogo size={size} className={className} />;
    case 'bangla_qr':
      return <BanglaQrLogo size={size} className={className} />;
    case 'cod':
      return <CodLogo size={size} className={className} />;
    default:
      return <SslcommerzLogo size={size} className={className} />;
  }
};
