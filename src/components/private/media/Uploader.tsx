"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, UploadCloud, X } from "lucide-react";
import * as tus from "tus-js-client";
import { getBrowserClient } from "@/lib/supabase/browser";
import { compressImage, stripVideoMetadata } from "./compress";
import s from "./media.module.css";

export type Uploaded = { path: string; kind: "image" | "video" | "pdf"; name: string; size: number };

type Item = { id: string; name: string; progress: number; status: "uploading" | "done" | "error"; error?: string };

/**
 * Envoi de fichiers vers un bucket Storage privé :
 * - glisser-déposer sur ordinateur, appareil photo sur mobile ;
 * - images compressées (EXIF supprimé) ;
 * - vidéos en upload résumable (TUS) avec progression et limite de taille.
 */
export function Uploader({
  bucket,
  prefix,
  accept = "image/*,video/*",
  maxVideoMb = 50,
  maxImageMb = 25,
  multiple = true,
  capture = false,
  label = "Ajouter des photos ou vidéos",
  hint,
  onUploaded,
  disabled,
  compact,
}: {
  bucket: "media" | "dog-photos" | "resources";
  prefix: string;
  accept?: string;
  maxVideoMb?: number;
  maxImageMb?: number;
  multiple?: boolean;
  capture?: boolean;
  label?: string;
  hint?: string;
  onUploaded: (u: Uploaded) => Promise<void> | void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [drag, setDrag] = useState(false);

  const update = (id: string, patch: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  async function uploadOne(file: File) {
    const id = crypto.randomUUID();
    setItems((xs) => [...xs, { id, name: file.name, progress: 0, status: "uploading" }]);
    const isVideo = file.type.startsWith("video/");
    const isPdf = file.type === "application/pdf";
    const maxMb = isVideo || isPdf ? maxVideoMb : maxImageMb;
    if (file.size > maxMb * 1024 * 1024) {
      update(id, {
        status: "error",
        error: isVideo
          ? `Vidéo trop lourde (${Math.round(file.size / 1048576)} Mo, maximum ${maxMb} Mo). Raccourcissez-la ou utilisez un lien YouTube non répertorié.`
          : `Fichier trop lourd (maximum ${maxMb} Mo).`,
      });
      return;
    }
    const supabase = getBrowserClient();
    try {
      let body: Blob = file;
      let ext = (file.name.split(".").pop() || "bin").toLowerCase();
      let type = file.type || "application/octet-stream";
      if (isVideo) body = await stripVideoMetadata(file);
      if (file.type.startsWith("image/")) {
        body = await compressImage(file);
        if (body !== file) {
          ext = "jpg";
          type = "image/jpeg";
        }
      }
      const path = `${prefix.replace(/\/$/, "")}/${crypto.randomUUID()}.${ext}`;

      if (isVideo || body.size > 6 * 1024 * 1024) {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) throw new Error("Session expirée, reconnectez-vous.");
        await new Promise<void>((resolve, reject) => {
          const up = new tus.Upload(body, {
            endpoint: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/upload/resumable`,
            retryDelays: [0, 2000, 5000, 10000, 20000],
            headers: { authorization: `Bearer ${token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, "x-upsert": "false" },
            uploadDataDuringCreation: true,
            removeFingerprintOnSuccess: true,
            metadata: { bucketName: bucket, objectName: path, contentType: type, cacheControl: "3600" },
            chunkSize: 6 * 1024 * 1024,
            onError: (e) => reject(e),
            onProgress: (sent, total) => update(id, { progress: Math.round((sent / total) * 100) }),
            onSuccess: () => resolve(),
          });
          up.findPreviousUploads().then((prev) => {
            if (prev.length) up.resumeFromPreviousUpload(prev[0]);
            up.start();
          });
        });
      } else {
        update(id, { progress: 40 });
        const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: type, upsert: false });
        if (error) throw error;
      }
      update(id, { progress: 100 });
      await onUploaded({ path, kind: isVideo ? "video" : isPdf ? "pdf" : "image", name: file.name, size: body.size });
      update(id, { status: "done" });
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 1500);
    } catch (e) {
      update(id, { status: "error", error: e instanceof Error ? e.message : "Envoi impossible." });
    }
  }

  const handle = (files: FileList | null) => {
    if (!files || disabled) return;
    const list = Array.from(files).slice(0, multiple ? 20 : 1);
    void (async () => {
      for (const f of list) await uploadOne(f);
    })();
  };

  return (
    <div>
      <div
        className={`${s.drop} ${drag ? s.dropOn : ""} ${compact ? s.dropCompact : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handle(e.dataTransfer.files);
        }}
      >
        <UploadCloud size={compact ? 22 : 28} strokeWidth={1.4} aria-hidden="true" />
        <p className={s.dropTitle}>{label}</p>
        {hint && <p className={s.dropHint}>{hint}</p>}
        <div className={s.dropActions}>
          <button type="button" className={s.dropBtn} onClick={() => input.current?.click()} disabled={disabled}>
            <ImagePlus size={16} strokeWidth={1.6} /> Choisir un fichier
          </button>
          {capture && (
            <button type="button" className={s.dropBtn} onClick={() => camera.current?.click()} disabled={disabled}>
              <Camera size={16} strokeWidth={1.6} /> Prendre une photo ou vidéo
            </button>
          )}
        </div>
        <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => (handle(e.target.files), (e.target.value = ""))} />
        <input ref={camera} type="file" accept="image/*,video/*" capture="environment" hidden onChange={(e) => (handle(e.target.files), (e.target.value = ""))} />
      </div>
      {items.length > 0 && (
        <ul className={s.queue}>
          {items.map((it) => (
            <li key={it.id} className={s.queueItem}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                <span className={s.queueName}>{it.name}</span>
                {it.status === "uploading" && <Loader2 size={14} className="nl-spin" />}
                {it.status === "error" && (
                  <button type="button" aria-label="Fermer" className={s.queueClose} onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))}>
                    <X size={14} />
                  </button>
                )}
              </div>
              {it.status === "error" ? (
                <p className={s.queueError}>{it.error}</p>
              ) : (
                <div className={s.bar}>
                  <div className={s.barFill} style={{ width: `${it.progress}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
