import Image, { type StaticImageData } from "next/image";
import type { CSSProperties } from "react";

type Props = {
  src: StaticImageData;
  alt: string;
  /** Largeur affichée, pour que le navigateur charge la bonne taille (ex. "(max-width: 768px) 100vw, 480px"). */
  sizes: string;
  /** Format du cadre (ex. "4 / 5"). Sans format, la photo garde ses proportions d'origine. */
  aspect?: string;
  /** Format du cadre sur téléphone (≤ 768 px), si différent. */
  mobileAspect?: string;
  /** Point de cadrage (object-position), réglé photo par photo pour ne jamais couper un visage ou une tête de chien. */
  position?: string;
  mobilePosition?: string;
  /** Uniquement pour l'image du haut de page (chargée en priorité, compressée un peu plus). */
  priority?: boolean;
  quality?: 60 | 75;
  radius?: number;
  shadow?: boolean;
  className?: string;
  style?: CSSProperties;
};

/**
 * Photo du site : dimensions réservées (aucun saut de mise en page), recadrage
 * par object-position sans jamais étirer l'image, taille servie selon `sizes`.
 */
export default function Photo({ src, alt, sizes, aspect, mobileAspect, position = "50% 50%", mobilePosition, priority, quality, radius = 24, shadow, className, style }: Props) {
  const q = quality ?? (priority ? 60 : 75);
  const frame: CSSProperties = {
    position: "relative",
    overflow: "hidden",
    borderRadius: radius,
    boxShadow: shadow ? "0 24px 64px rgba(28,32,24,0.15)" : undefined,
    ...style,
  };
  if (!aspect) {
    return (
      <div className={className} style={frame}>
        <Image src={src} alt={alt} sizes={sizes} priority={priority} quality={q} placeholder="blur" style={{ width: "100%", height: "auto", display: "block" }} />
      </div>
    );
  }
  const vars = {
    "--ar": aspect,
    "--ar-m": mobileAspect ?? aspect,
    "--op": position,
    "--op-m": mobilePosition ?? position,
  } as CSSProperties;
  return (
    <div className={`nl-photo-box ${className ?? ""}`} style={{ ...frame, ...vars }}>
      <Image src={src} alt={alt} sizes={sizes} priority={priority} quality={q} placeholder="blur" fill className="nl-photo" style={{ objectFit: "cover" }} />
    </div>
  );
}
