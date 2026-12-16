import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

// Same R as public/icon.svg, full-bleed: iOS applies its own corner mask.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <svg width="180" height="180" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
        <rect width="512" height="512" fill="#0e1217" />
        <path fill="#ffffff" d="M151.6 365V85H273.2Q299.6 85 319.2 94.2Q338.8 103.4 349.6 120.2Q360.4 137 360.4 159.8V164.6Q360.4 189.8 348.4 205.4Q336.4 221 318.8 228.2V235.4Q334.8 236.2 343.6 246.4Q352.4 256.6 352.4 273.4V365H299.6V281Q299.6 271.4 294.6 265.4Q289.6 259.4 278 259.4H204.4V365ZM204.4 211.4H267.6Q286.4 211.4 297 201.2Q307.6 191 307.6 174.2V170.2Q307.6 153.4 297.2 143.2Q286.8 133 267.6 133H204.4Z" />
        <rect x="151.6" y="399.0" width="208.8" height="28" fill="#b08a4e" />
      </svg>
    ),
    size,
  );
}
