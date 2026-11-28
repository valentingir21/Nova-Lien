import { Lightbulb } from "lucide-react";
import type { Block } from "@/lib/content/blocks";
import { videoEmbed } from "@/lib/video";
import s from "@/components/private/espace/pages.module.css";

/** Fiche rédigée en ligne, lisible comme une vraie page sur téléphone. */
export function ArticleView({ blocks, images = {} }: { blocks: Block[]; images?: Record<string, string> }) {
  return (
    <article className={s.article}>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return <h2 key={i}>{b.text}</h2>;
          case "p":
            return <p key={i}>{b.text}</p>;
          case "ul":
            return (
              <ul key={i}>
                {b.items.filter(Boolean).map((t, n) => (
                  <li key={n}>{t}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i}>
                {b.items.filter(Boolean).map((t, n) => (
                  <li key={n}>{t}</li>
                ))}
              </ol>
            );
          case "tip":
            return (
              <p key={i} className={s.articleTip}>
                <Lightbulb size={18} strokeWidth={1.6} aria-hidden="true" />
                <span>{b.text}</span>
              </p>
            );
          case "image": {
            const src = b.url ?? (b.path ? images[b.path] : null);
            return src ? (
              <figure key={i}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={b.caption ?? ""} loading="lazy" />
                {b.caption && <figcaption>{b.caption}</figcaption>}
              </figure>
            ) : null;
          }
          case "video": {
            const embed = videoEmbed(b.url);
            return embed ? (
              <figure key={i}>
                <div className={s.articleVideo}>
                  <iframe src={embed} title={b.caption ?? "Vidéo"} allow="fullscreen; picture-in-picture" allowFullScreen loading="lazy" />
                </div>
                {b.caption && <figcaption>{b.caption}</figcaption>}
              </figure>
            ) : null;
          }
        }
      })}
    </article>
  );
}
