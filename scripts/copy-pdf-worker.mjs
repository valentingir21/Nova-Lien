// Copie le worker de pdf.js dans public/ (servi tel quel, mis en cache par le navigateur).
import { copyFileSync, existsSync } from "node:fs";
const src = "node_modules/pdfjs-dist/build/pdf.worker.min.mjs";
if (existsSync(src)) copyFileSync(src, "public/pdf.worker.min.mjs");
