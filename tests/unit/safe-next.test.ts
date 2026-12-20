import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext (redirection après connexion)", () => {
  it("garde les chemins internes, avec paramètres", () => {
    expect(safeNext("/admin")).toBe("/admin");
    expect(safeNext("/admin/dossiers?filtre=actifs")).toBe("/admin/dossiers?filtre=actifs");
  });
  it("refuse les redirections vers un autre site", () => {
    for (const n of ["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "evil.com", "/\t/evil.com"]) {
      expect(safeNext(n, "/espace")).toBe("/espace");
    }
  });
  it("valeur absente ou non textuelle : repli", () => {
    expect(safeNext(null)).toBe("");
    expect(safeNext(undefined, "/espace")).toBe("/espace");
  });
});
