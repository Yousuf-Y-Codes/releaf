import React, { useEffect, useState } from 'react';
import type { BrushId } from '../types/sketch';
import { BrushSketchIcon, ReLeafLogo } from './SketchIcons';

export type CustomArtKey =
  | BrushId
  | 'logo'
  | 'mascot'
  | 'terry_gold'
  | 'terry_rose'
  | 'hedgehog'
  | 'hedgehog_walk';

/** Shipped PNG files present in `/public/art/` (avoids unnecessary 404 requests for SVG brush icons) */
const SHIPPED_PNG_KEYS: ReadonlySet<CustomArtKey> = new Set([
  'logo',
  'mascot',
  'terry_gold',
  'terry_rose',
  'hedgehog',
  'hedgehog_walk',
]);

interface ArtIconProps {
  artKey: CustomArtKey;
  className?: string;
  alt?: string;
}

/**
 * Renders Yousuf's hand-drawn Krita PNGs from `/public/art/<key>.png` for shipped art
 * and warm hand-inked SVG illustrations for the 5 eco-brushes with zero 404 flashes.
 */
export const ArtIcon: React.FC<ArtIconProps> = ({
  artKey,
  className = 'w-7 h-7',
  alt = artKey,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPng = SHIPPED_PNG_KEYS.has(artKey);

  useEffect(() => {
    setImgFailed(false);
  }, [artKey]);

  if (hasPng && !imgFailed) {
    return (
      <img
        src={`/art/${artKey}.png`}
        alt={alt}
        onError={() => setImgFailed(true)}
        className={`${className} art-sticker object-contain select-none pointer-events-none`}
      />
    );
  }

  if (hasPng) {
    return <ReLeafLogo className={`${className} art-sticker`} />;
  }

  return <BrushSketchIcon brushId={artKey as BrushId} className={`${className} art-sticker`} />;
};
