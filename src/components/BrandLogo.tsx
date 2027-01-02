import React from 'react';

interface BrandLogoProps {
  variant?: 'nav' | 'footer' | 'auth';
  className?: string;
}

export function BrandLogo({ variant = 'nav', className = '' }: BrandLogoProps) {
  return (
    <span
      className={`aurelian-brand-logo is-${variant}${className ? ` ${className}` : ''}`}
      aria-label="Aurelian Private Estates"
    >
      <svg
        className="aurelian-brand-mark"
        viewBox="0 0 24 23"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M3.22852 19.4861L4.29895 8.66551L7.35134 6.80273L8.38217 7.47653V15.0469L6.04306 16.9891L6.5586 8.50714L5.01248 9.29971L4.45734 18.5349L3.22852 19.4861Z"
          fill="#111EB2"
        />
        <path
          d="M7.76953 8.58311V2.9151L12.6457 1.21094L14.3109 2.28114V12.5863L11.0402 16.1931L10.6139 15.7671V3.31151L8.40387 4.18351V8.70213L7.76953 8.58311Z"
          fill="#111EB2"
        />
        <path
          d="M13.6504 6.20644L16.2953 4.89844L18.7136 5.55244V19.9998H16.6915V6.08767L13.6504 7.43526V6.20644Z"
          fill="#111EB2"
        />
        <path
          d="M17.9941 11.955L20.2936 11.5586L21.8398 12.7478V21.2694H20.135V12.8666L18.1528 13.1442L17.9941 11.955Z"
          fill="#111EB2"
        />
        <path
          d="M23.4692 21.7879L15.0043 17.2063L14.7477 18.2998L14.6286 17.0031V12.1562H11.7346V15.4368L8.60278 13.7416L0 21.7879L8.04764 17.1109L16.3334 21.1141V21.7879H23.4692Z"
          fill="#111EB2"
        />
      </svg>
      <span className="aurelian-brand-wordmark">AURELIAN</span>
    </span>
  );
}
