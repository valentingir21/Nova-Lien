"use client";

import { useState } from "react";

/** Photo ronde du chien, avec l'initiale en repli (pas de photo ou URL expirée). */
export function DogAvatar({ src, name, size = 56, radius = 18 }: { src: string | null; name: string; size?: number; radius?: number }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size, borderRadius: radius, flexShrink: 0, overflow: "hidden" as const };
  if (!src || failed)
    return (
      <span
        aria-hidden="true"
        style={{
          ...style,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--nl-sage-soft)",
          color: "var(--nl-sage-dark)",
          fontFamily: "var(--nl-font-display)",
          fontWeight: 700,
          fontSize: Math.round(size * 0.42),
        }}
      >
        {name.slice(0, 1).toUpperCase()}
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={`Photo de ${name}`} width={size} height={size} style={{ ...style, objectFit: "cover", display: "block" }} onError={() => setFailed(true)} />;
}
