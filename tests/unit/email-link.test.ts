import { describe, expect, it } from "vitest";
import { continueRedirect, invitationLink, isOtpType, linkErrorReason } from "@/lib/email-link";

describe("liens des e-mails (page « Continuer »)", () => {
  it("l'invitation mène à la page Continuer, sur le domaine du site", () => {
    const url = new URL(invitationLink("https://novalien.fr", "abc123", "invite"));
    expect(url.origin).toBe("https://novalien.fr");
    expect(url.pathname).toBe("/connexion/continuer");
    expect(url.searchParams.get("token_hash")).toBe("abc123");
    expect(url.searchParams.get("type")).toBe("invite");
    expect(url.searchParams.get("next")).toBe("/connexion/definir-mot-de-passe");
    expect(url.searchParams.get("invitation")).toBe("1");
  });

  it("le mot de passe oublié passe aussi par Continuer (le modèle Supabase ajoute token_hash et type)", () => {
    const url = new URL(`${continueRedirect("https://novalien.fr")}&token_hash=xyz&type=recovery`);
    expect(url.pathname).toBe("/connexion/continuer");
    expect(url.searchParams.get("next")).toBe("/connexion/definir-mot-de-passe");
    expect(url.searchParams.get("invitation")).toBeNull();
    expect(url.searchParams.get("type")).toBe("recovery");
  });

  it("n'accepte que les types de lien Supabase connus", () => {
    expect(isOtpType("invite")).toBe(true);
    expect(isOtpType("recovery")).toBe(true);
    expect(isOtpType("n'importe quoi")).toBe(false);
    expect(isOtpType(undefined)).toBe(false);
  });

  it("choisit le bon message d'expiration", () => {
    expect(linkErrorReason("invite", false)).toBe("invitation");
    expect(linkErrorReason("recovery", true)).toBe("invitation");
    expect(linkErrorReason("recovery", false)).toBe("mot-de-passe");
    expect(linkErrorReason("magiclink", false)).toBe("lien");
    expect(linkErrorReason(null, false)).toBe("lien");
  });
});
