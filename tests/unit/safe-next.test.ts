import { describe, expect, it } from "vitest";
import { landingFor, safeNext } from "@/lib/safe-next";

describe("safeNext (redirection après connexion)", () => {
  it("garde les chemins internes, avec paramètres", () => {
    expect(safeNext("/admin")).toBe("/admin");
    expect(safeNext("/admin/dossiers?filtre=actifs")).toBe("/admin/dossiers?filtre=actifs");
  });
  it("refuse les redirections vers un autre site", () => {
    for (const n of ["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "evil.com", "/\t/evil.com"]) {
      expect(safeNext(n, "/espace-client")).toBe("/espace-client");
    }
  });
  it("valeur absente ou non textuelle : repli", () => {
    expect(safeNext(null)).toBe("");
    expect(safeNext(undefined, "/espace-client")).toBe("/espace-client");
  });
});

describe("landingFor : arrivée après connexion selon le rôle", () => {
  it("sans adresse demandée : admin → /admin, client → /espace-client", () => {
    expect(landingFor("admin", null)).toBe("/admin");
    expect(landingFor("client", undefined)).toBe("/espace-client");
  });
  it("un client qui visait /admin arrive sur son espace", () => {
    expect(landingFor("client", "/admin")).toBe("/espace-client");
    expect(landingFor("client", "/admin/dossiers/123")).toBe("/espace-client");
  });
  it("l'administratrice qui visait /espace-client arrive sur l'admin", () => {
    expect(landingFor("admin", "/espace-client/seances")).toBe("/admin");
  });
  it("une adresse du bon rôle est suivie, une adresse externe est refusée", () => {
    expect(landingFor("client", "/espace-client/exercices?x=1")).toBe("/espace-client/exercices?x=1");
    expect(landingFor("admin", "/admin/demandes")).toBe("/admin/demandes");
    expect(landingFor("client", "//exemple.com")).toBe("/espace-client");
    expect(landingFor("client", "/administratif")).toBe("/administratif");
  });
});
