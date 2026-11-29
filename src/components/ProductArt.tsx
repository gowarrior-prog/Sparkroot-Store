"use client";

import React from "react";

interface ArtProps {
  svgKey: string;
  className?: string;
}

/**
 * Simple, minimal, balanced currentColor line-art SVG illustrations for categories & fallback products.
 */
export function ProductArt({ svgKey, className = "w-24 h-24" }: ArtProps) {
  switch (svgKey) {
    case "aero-watch":
    case "watches":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 14.5L25.5 8.5H38.5L40 14.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 49.5L25.5 55.5H38.5L40 49.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="32"
            cy="32"
            r="17"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <path
            d="M32 22V32L38.5 35.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="1.6" fill="currentColor" />
          <path
            d="M50.5 29.5V34.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case "chrono-watch":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M24 14.5V8.5H40V14.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 49.5V55.5H40V49.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="17" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2.1" />
          <circle cx="26.5" cy="34.5" r="3.2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="37.5" cy="34.5" r="3.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M32 21.5V31.5L36.5 28" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "linen-dress":
    case "women":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 11L32 16L40 11L44 21L38 28L47 52H17L26 28L20 21L24 11Z"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M26 28H38"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M32 34V46"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.5"
          />
        </svg>
      );

    case "tote-bag":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M24 23V17.5C24 13.36 27.58 10 32 10C36.42 10 40 13.36 40 17.5V23" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M16 23H48L44.5 53H19.5L16 23Z" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M27 32H37" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );

    case "oxford-shirt":
    case "men":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M23 12L32 17L41 12L53 20L48 31L42 28.5V53H22V28.5L16 31L11 20L23 12Z"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M23 12L28 20L32 17L36 20L41 12"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M32 17V53" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.65" />
        </svg>
      );

    case "leather-wallet":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="11" y="18" width="42" height="28" rx="6" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2.1" />
          <path d="M38 28H53V38H38C35.24 38 33 35.76 33 33C33 30.24 35.24 28 38 28Z" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="38.5" cy="33" r="1.6" fill="currentColor" />
        </svg>
      );

    case "wireless-pad":
    case "mobile":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="19"
            y="9"
            width="26"
            height="46"
            rx="6"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <path
            d="M28 14.5H36"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="48.5" r="1.6" fill="currentColor" />
          <path
            d="M32.5 25.5L28.5 32.5H33L31.5 39"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "earbuds":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="15" y="16" width="34" height="32" rx="11" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2.1" />
          <path d="M15 28H49" stroke="currentColor" strokeWidth="1.8" />
          <path d="M27 28H37" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="38" r="1.6" fill="currentColor" />
        </svg>
      );

    case "usb-hub":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="18" y="14" width="28" height="34" rx="6" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2.1" />
          <path d="M25 23H29M35 23H39M25 32H39" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M32 48V56" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case "kettle":
    case "kitchen":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M21 24H41L44 49H18L21 24Z"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M23 24C23 19.5 26.8 17 31 17C35.2 17 39 19.5 39 24"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="31" cy="14" r="2" fill="currentColor" />
          <path
            d="M42 28H48C51 28 52.5 31 51 34L44 43"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 39C14 37.5 11.5 32.5 11.5 26"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case "prep-bowl":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 28H52C52 39.5 43 49 32 49C21 49 12 39.5 12 28Z" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M23 49H41" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case "crystal-pendant":
    case "jewellery":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M20 22L27 14H37L44 22L32 50L20 22Z"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M20 22H44" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M27 14L32 22L37 14"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M27 22L32 50L37 22"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "signet-ring":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="35" r="14" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="32" cy="35" r="8.5" stroke="currentColor" strokeWidth="1.7" />
          <rect x="26" y="16" width="12" height="6" rx="2.5" stroke="currentColor" strokeWidth="2" />
        </svg>
      );

    case "building-blocks":
    case "toys":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="23"
            y="13"
            width="18"
            height="18"
            rx="4.5"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <circle cx="32" cy="22" r="2" fill="currentColor" />
          <rect
            x="13"
            y="33"
            width="18"
            height="18"
            rx="4.5"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <circle cx="22" cy="42" r="2" fill="currentColor" />
          <rect
            x="33"
            y="33"
            width="18"
            height="18"
            rx="4.5"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <circle cx="42" cy="42" r="2" fill="currentColor" />
        </svg>
      );

    case "rc-car":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M15 35L20.5 23H41.5L48 35H53V43H11V35H15Z"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="21" cy="44" r="4.5" fill="var(--card)" stroke="currentColor" strokeWidth="2.1" />
          <circle cx="43" cy="44" r="4.5" fill="var(--card)" stroke="currentColor" strokeWidth="2.1" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="15"
            y="15"
            width="34"
            height="34"
            rx="9"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <circle cx="32" cy="32" r="6" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
  }
}
