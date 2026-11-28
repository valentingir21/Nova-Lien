import { cleanupE2E } from "../../scripts/e2e-cleanup";
import { service } from "./helpers";

/** Après tous les tests e2e : aucune trace « e2e- » ne reste dans la base. */
export default async function globalTeardown() {
  const r = await cleanupE2E(service);
  if (r.clients) console.log(`Nettoyage e2e : ${r.clients} dossier(s) supprimé(s).`);
}
