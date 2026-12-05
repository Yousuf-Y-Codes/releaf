import React from 'react';
import type { BrushId } from '../types/sketch';

interface IconProps {
  className?: string;
}

/** Warm hand-drawn fallback leaf (automatically replaced by /public/art/logo.png!) */
export const ReLeafLogo: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
    <path
      d="M8 31C8 17 18 8 33 7C33 21 24 31 10 31Z"
      fill="#e5871b"
      stroke="#5c3010"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7 33C13 26 20 19 29 12"
      stroke="#5c3010"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Cohesive warm hand-drawn Krita-style brush icons matching Yousuf's
 * dark-brown outline (#5c3010) and earthy meadow/parchment color palette.
 * (If Yousuf later drops custom PNGs in /public/art/<brushId>.png, ArtIcon loads them automatically!)
 */
export const BrushSketchIcon: React.FC<{ brushId: BrushId; className?: string }> = ({
  brushId,
  className = 'w-7 h-7',
}) => {
  switch (brushId) {
    case 'trees':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          {/* Warm tree trunk */}
          <path
            d="M15.5 31L16.5 21H19.8L20.8 31H15.5Z"
            fill="#8b4d1f"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Painterly leafy crown */}
          <path
            d="M18 5.5C12.8 5.5 9.2 9.1 9.5 13.4C7 14.7 6.5 18.7 9 20.8C10.8 22.4 13.7 22.3 15.8 21.8C17.3 22.6 19.6 22.6 21.1 21.8C23.5 22.3 26.5 22 27.9 19.8C29.6 17.3 28.4 13.9 26 13.1C26.2 8.7 22.8 5.5 18 5.5Z"
            fill="#56a63f"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Soft highlight & tiny apple accent matching meadow_bg.png */}
          <path
            d="M13.5 11.5C14.7 9.8 16.9 9 19 9.2"
            stroke="#a4d975"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="22.2" cy="14.5" r="1.7" fill="#d94e3b" />
        </svg>
      );

    case 'raingarden':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          {/* Soft blue water basin */}
          <path
            d="M6.5 25.5C8.5 21.8 27.5 21.8 29.5 25.5C30.4 27.2 28.2 30 18 30C7.8 30 5.6 27.2 6.5 25.5Z"
            fill="#5eb6c9"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Hand-drawn raindrop */}
          <path
            d="M18 5.5C18 5.5 11.8 13 11.8 16.8C11.8 20.1 14.5 22.5 18 22.5C21.5 22.5 24.2 20.1 24.2 16.8C24.2 13 18 5.5 18 5.5Z"
            fill="#6cc5d9"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Tiny meadow sprout beside puddle */}
          <path
            d="M15.4 16.5C15.4 14.9 16.4 13.4 17.5 12"
            stroke="#d8f5fc"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M27.5 23.5C28.2 20.5 30.2 19 31.5 18.6"
            stroke="#4e290d"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M8.5 23.5C7.6 20.8 5.8 19.3 4.6 19"
            stroke="#4e290d"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'bikelane':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          {/* Warm ochre road ribbon */}
          <path
            d="M4.5 28.5H31.5"
            stroke="#c8832c"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Hand-drawn bicycle wheels */}
          <circle
            cx="10.8"
            cy="23.2"
            r="5.2"
            fill="#f7e2b8"
            stroke="#4e290d"
            strokeWidth="2.1"
          />
          <circle
            cx="25.4"
            cy="23.2"
            r="5.2"
            fill="#f7e2b8"
            stroke="#4e290d"
            strokeWidth="2.1"
          />
          {/* Sketchy frame */}
          <path
            d="M10.8 23.2L16.8 14.5H23.2L25.4 23.2M16.8 14.5L18.5 23.2H10.8M22.2 11.2H25.2M14.2 11.6H17.8"
            stroke="#d97706"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10.8 23.2L16.8 14.5H23.2L25.4 23.2M16.8 14.5L18.5 23.2H10.8M22.2 11.2H25.2M14.2 11.6H17.8"
            stroke="#4e290d"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'foodgarden':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          {/* Warm garden soil mound */}
          <path
            d="M7 29.5C8.5 24.8 27.5 24.8 29 29.5H7Z"
            fill="#9b5c2c"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Center stem */}
          <path
            d="M18 26V13.5"
            stroke="#4e290d"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Left & right hand-drawn leaves */}
          <path
            d="M18 19.5C12.2 19.5 8.5 16.2 9.2 11.2C14.1 10.7 17.6 14 18 19.5Z"
            fill="#76b843"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M18 17.5C23.8 17.5 27.4 14.2 26.8 9.2C21.8 8.7 18.4 12 18 17.5Z"
            fill="#8ec852"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Tiny warm tomato/berry */}
          <circle cx="18" cy="11.5" r="2.2" fill="#e56b38" stroke="#4e290d" strokeWidth="1.5" />
        </svg>
      );

    case 'solar':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          {/* Warm golden sun behind panel */}
          <circle
            cx="26.5"
            cy="10"
            r="4.2"
            fill="#f4b942"
            stroke="#4e290d"
            strokeWidth="1.9"
          />
          {/* Hand-drawn tilted solar canopy */}
          <path
            d="M6.5 25.5L10.8 13.5H27.2L23 25.5H6.5Z"
            fill="#4d7ea8"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Grid lines */}
          <path
            d="M15.8 13.8L12.6 25.2M21.4 13.8L18.2 25.2M8.8 19.5H25"
            stroke="#d8ecfa"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Wooden stand */}
          <path
            d="M15 25.8V30.5M11.5 30.5H18.5"
            stroke="#4e290d"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};
