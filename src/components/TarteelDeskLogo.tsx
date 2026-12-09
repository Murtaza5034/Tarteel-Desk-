import React from 'react';

interface TarteelDeskLogoProps {
  className?: string;
}

/**
 * Custom Tarteel Desk emblem: an open Mushaf (Quran) with a diagonal marking pencil.
 */
export default function TarteelDeskLogo({ className = 'w-6 h-6' }: TarteelDeskLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Open Quran — Left & Right Pages */}
      <path
        d="M32 18C26.5 14.5 17 13.5 10 15.5C8.9 15.8 8 16.8 8 18V47.5C8 49 9.3 50.1 10.8 49.8C17.5 48.2 26.2 49.1 32 53C37.8 49.1 46.5 48.2 53.2 49.8C54.7 50.1 56 49 56 47.5V18C56 16.8 55.1 15.8 54 15.5C47 13.5 37.5 14.5 32 18Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Center Spine */}
      <path
        d="M32 18V53"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Subtle Quran Text Lines (Left Page) */}
      <path
        d="M14.5 23.5C18.5 22.8 23 23.2 26.5 24.5M14.5 30.5C18.5 29.8 23 30.2 26.5 31.5M14.5 37.5C18.2 36.9 21.8 37.2 25 38.2"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />

      {/* Subtle Quran Text Lines (Right Page) */}
      <path
        d="M49.5 23.5C45.5 22.8 41 23.2 37.5 24.5M49.5 30.5C45.5 29.8 41 30.2 37.5 31.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />

      {/* Diagonal Marking Pencil Resting Over the Open Quran */}
      <g transform="translate(36 28) rotate(-42)">
        {/* Pencil Shadow / Contrast Halo */}
        <rect
          x="-14"
          y="-5.5"
          width="28"
          height="11"
          rx="2.5"
          fill="#4A2E1B"
          stroke="currentColor"
          strokeWidth="2.6"
        />
        {/* Pencil Ferrule (Cap) */}
        <rect x="9" y="-4.5" width="4.5" height="9" rx="1" fill="currentColor" fillOpacity="0.9" />
        {/* Pencil Tip */}
        <path
          d="M-14 -4.5L-22 0L-14 4.5Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Sharp Graphite Point */}
        <path d="M-19.2 -1.6L-22 0L-19.2 1.6Z" fill="#4A2E1B" />
      </g>
    </svg>
  );
}
