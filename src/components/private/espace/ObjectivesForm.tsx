"use client";

import { useState } from "react";
import { AutosaveScope, ChipsField, FieldGrid, RadioChipsField, TextField } from "@/components/private/fields/AutosaveField";
import { COMMITMENT, EXPECTATIONS, FEELINGS, PRIORITIES } from "@/lib/schemas/options";

export type Objectives = {
  love_text: string | null;
  three_words: string | null;
  feelings: string[];
  feelings_other: string | null;
  priorities: string[];
  priorities_other: string | null;
  burden: string | null;
  worries: string | null;
  expectations: string[];
  expectations_other: string | null;
  top_expectation: string | null;
  commitment: string[];
  updated_at?: string | null;
} | null;

/** Section « Les objectifs », co-rédigée par le client et Amandine (autosave). */
export function ObjectivesForm({
  dogId,
  initial,
  stampBy,
  readOnly,
  voice = "client",
}: {
  dogId: string;
  initial: Objectives;
  stampBy: string | null;
  readOnly: boolean;
  voice?: "client" | "admin";
}) {
  const o = initial;
  const [exp, setExp] = useState<string[]>(o?.expectations ?? []);
  const t = (field: string) => ({ table: "duo_objectives", id: dogId, field });
  const my = voice === "client";
  return (
    <AutosaveScope initialAt={o?.updated_at ?? null} initialBy={stampBy} readOnly={readOnly}>
      <FieldGrid>
        <TextField target={t("love_text")} initial={o?.love_text ?? null} label={my ? "Ce que j'aime chez mon chien" : "Ce que le client aime chez son chien"} multiline full />
        <TextField target={t("three_words")} initial={o?.three_words ?? null} label="Trois mots pour le décrire" full placeholder="Joyeux, curieux, câlin…" />
        <ChipsField target={t("feelings")} initial={o?.feelings ?? []} options={FEELINGS} label={my ? "Comment je me sens face à la difficulté" : "Ressenti face à la difficulté"} hint="Plusieurs choix possibles" />
        <TextField target={t("feelings_other")} initial={o?.feelings_other ?? null} label="Autre ressenti" full />
        <ChipsField target={t("priorities")} initial={o?.priorities ?? []} options={PRIORITIES} label={my ? "Ce qui compte le plus pour moi" : "Ce qui compte le plus"} hint="Plusieurs choix possibles" />
        <TextField target={t("priorities_other")} initial={o?.priorities_other ?? null} label="Autre priorité" full />
        <TextField target={t("burden")} initial={o?.burden ?? null} label={my ? "Ce qui me pèse le plus au quotidien" : "Ce qui pèse le plus au quotidien"} multiline />
        <TextField target={t("worries")} initial={o?.worries ?? null} label={my ? "Ce qui m'inquiète ou me freine" : "Ce qui inquiète ou freine"} multiline />
        <ChipsField
          target={t("expectations")}
          initial={o?.expectations ?? []}
          options={EXPECTATIONS}
          label={my ? "Ce que j'attends de l'accompagnement" : "Attentes vis-à-vis de l'accompagnement"}
          hint="Plusieurs choix possibles"
          onValueChange={setExp}
        />
        <TextField target={t("expectations_other")} initial={o?.expectations_other ?? null} label="Autre attente" full />
        <RadioChipsField
          target={t("top_expectation")}
          initial={o?.top_expectation ?? null}
          options={EXPECTATIONS.filter((x) => exp.includes(x.value))}
          label={my ? "Parmi ce que j'ai coché, le plus important pour moi, c'est…" : "Le plus important parmi les attentes cochées"}
        />
        <ChipsField target={t("commitment")} initial={o?.commitment ?? []} options={COMMITMENT} label={my ? "Mon niveau d'engagement" : "Niveau d'engagement"} />
      </FieldGrid>
    </AutosaveScope>
  );
}
