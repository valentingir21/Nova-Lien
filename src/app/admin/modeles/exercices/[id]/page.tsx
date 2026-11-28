import { notFound } from "next/navigation";
import { ArrowLeft, Copy, Info, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrls, videoEmbed } from "@/lib/storage";
import { durationLabel, frequencyLabel, FREQ_TYPES, type FreqType } from "@/lib/domain/exercises";
import type { ExerciseView } from "@/lib/espace/exercise-types";
import { EQUIPMENT, WORKED_THEMES } from "@/lib/schemas/options";
import { Badge, ButtonLink, Card, Notice } from "@/components/private/ui";
import { AutosaveScope, ChipsField, FieldGrid, NumberField, SelectField, TextField } from "@/components/private/fields/AutosaveField";
import { AddChild, ChildControls, ConfirmSubmit, MediaPicker, RefreshPreview, StepMediaUpload, TemplateStatus } from "@/components/private/admin/ExerciseTools";
import { env } from "@/lib/env";
import { SheetContent } from "@/components/private/exercises/SheetContent";
import { ExerciseMeta } from "@/components/private/exercises/parts";
import { deleteTemplate, duplicateTemplate } from "@/app/admin/exercise-actions";
import a from "@/components/private/admin/admin.module.css";
import x from "@/components/private/exercises/exercises.module.css";

export const metadata = { title: "Modèle d'exercice" };

function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card pad="lg">
      <h2 style={{ fontSize: 18 }}>{title}</h2>
      {hint && <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginTop: 4 }}>{hint}</p>}
      <div style={{ marginTop: 14 }}>{children}</div>
    </Card>
  );
}

export default async function TemplateEditor({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: t } = await supabase.from("exercise_templates").select("*").eq("id", id).maybeSingle();
  if (!t) notFound();
  const [{ data: levels }, { data: steps }, { data: media }, { data: resources }, { count: uses }] = await Promise.all([
    supabase.from("exercise_template_levels").select("*").eq("template_id", id).order("position"),
    supabase.from("exercise_template_steps").select("*").eq("template_id", id).order("position"),
    supabase.from("exercise_template_media").select("resource_id, position, resources(id, title, kind, storage_path, external_url)").eq("template_id", id).order("position"),
    supabase.from("resources").select("id, title, kind").order("title"),
    supabase.from("duo_exercises").select("id", { count: "exact", head: true }).eq("template_id", id),
  ]);
  type Res = { id: string; title: string; kind: string; storage_path: string | null; external_url: string | null };
  const mediaRes = (media ?? []).map((m) => m.resources as unknown as Res).filter(Boolean);
  const urls = await signedUrls(supabase, "resources", mediaRes.map((m) => m.storage_path));
  const f = (field: string) => ({ table: "exercise_templates", id, field });
  const cats = [...new Set([...WORKED_THEMES.map((w) => w.label), ...(t.category ? [t.category] : [])])].map((c) => ({ value: c, label: c }));
  const linked = (resources ?? []).find((r) => r.id === t.resource_id);

  // Aperçu : la fiche exactement comme le client la verra (niveau 1 en cours).
  const preview: ExerciseView = {
    id: t.id,
    title: t.title,
    instructions: null,
    category: t.category,
    type: t.frequency_type as FreqType,
    target: t.frequency_target,
    frequency: frequencyLabel(t.frequency_type, t.frequency_target),
    duration: durationLabel(t.duration_minutes),
    durationMinutes: t.duration_minutes,
    status: "active",
    start_date: "",
    end_date: null,
    closed_at: null,
    currentLevel: (levels ?? []).length ? 1 : null,
    levelLabel: null,
    levels: (levels ?? []).map((l) => ({ position: l.position, name: l.name, context: l.context, advance: l.advance_criteria, back: l.back_criteria })),
    template: {
      objective: t.objective,
      why: t.why,
      setup: t.setup,
      success: t.success_criteria,
      mistakes: t.common_mistakes,
      stress: t.stress_signals,
      stopIf: t.stop_if,
      easier: t.easier_variant,
      harder: t.harder_variant,
      equipment: t.equipment,
      steps: (steps ?? []).filter((s) => s.body.trim()).map((s) => ({ body: s.body, tip: s.tip })),
    },
    media: mediaRes.map((m) => ({ id: m.id, kind: m.kind as "image" | "video" | "link" | "pdf", url: m.storage_path ? urls.get(m.storage_path) ?? null : m.external_url, embed: m.kind === "link" ? videoEmbed(m.external_url) : null, title: m.title })),
    resource: linked ? { id: linked.id, title: linked.title } : null,
    report: null,
  };

  return (
    <>
      <div style={{ marginBottom: 10 }}>
        <ButtonLink href="/admin/modeles" variant="ghost" size="sm">
          <ArrowLeft size={16} /> Bibliothèque
        </ButtonLink>
      </div>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 16 }}>
        <div style={{ minWidth: 0, flex: "1 1 240px" }}>
          <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--nl-sage-deep)" }}>Modèle d&apos;exercice</p>
          <h1 style={{ fontSize: "clamp(24px,3.2vw,32px)" }}>{t.title}</h1>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <Badge tone={t.status === "published" ? "success" : "warm"} dot>
              {t.status === "published" ? "Publié : utilisable et visible par les duos concernés" : "Brouillon : invisible pour les clients"}
            </Badge>
            {t.is_example && <Badge tone="lock">Exemple à adapter</Badge>}
            {!!uses && <Badge tone="neutral">Utilisé par {uses} exercice{uses > 1 ? "s" : ""} de duos</Badge>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <TemplateStatus id={id} status={t.status} />
          <form action={duplicateTemplate.bind(null, id)}>
            <ConfirmSubmit text="Dupliquer ce modèle (niveaux, étapes et médias compris) ?" variant="secondary">
              <Copy size={14} /> Dupliquer
            </ConfirmSubmit>
          </form>
          <form action={deleteTemplate.bind(null, id)}>
            <ConfirmSubmit text={uses ? "Ce modèle est utilisé par des duos : leurs exercices restent, mais perdent étapes, niveaux et médias. Supprimer quand même ?" : "Supprimer définitivement ce modèle ?"}>
              <Trash2 size={14} /> Supprimer
            </ConfirmSubmit>
          </form>
        </div>
      </header>

      {t.is_example && (
        <div style={{ marginBottom: 14 }}>
          <Notice icon={Info}>
            <strong>Exemple à adapter.</strong> Ce modèle a été rédigé pour vous montrer ce qui est attendu. Réécrivez-le avec vos mots et vos méthodes, ou dupliquez-le comme point de départ.
          </Notice>
        </div>
      )}
      {!!uses && (
        <div style={{ marginBottom: 14 }}>
          <Notice icon={Info}>Les modifications s&apos;appliquent tout de suite aux duos qui ont cet exercice (étapes, niveaux, médias). Leur consigne personnalisée, leur fréquence et leur niveau ne changent pas.</Notice>
        </div>
      )}

      <div className={a.tplGrid}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
          <AutosaveScope initialAt={t.updated_at} showStamp={false}>
            <Block title="L'essentiel">
              <FieldGrid>
                <TextField target={f("title")} label="Titre" initial={t.title} full />
                <SelectField target={f("category")} label="Catégorie" initial={t.category} options={cats} />
                <SelectField target={f("resource_id")} label="Fiche PDF liée (facultatif)" initial={t.resource_id} options={(resources ?? []).filter((r) => r.kind === "pdf").map((r) => ({ value: r.id, label: r.title }))} />
                <TextField target={f("objective")} label="Objectif, en une phrase" initial={t.objective} multiline rows={2} />
                <TextField target={f("why")} label="Pourquoi on fait cet exercice" hint="Les clients ont besoin de comprendre : c'est ce qui les motive à s'y tenir." initial={t.why} multiline rows={3} />
              </FieldGrid>
            </Block>

            <Block title="Fréquence et durée par défaut" hint="Modifiables ensuite pour chaque duo.">
              <FieldGrid>
                <SelectField target={f("frequency_type")} label="Type de fréquence" initial={t.frequency_type} options={FREQ_TYPES} />
                <NumberField target={f("frequency_target")} label="Combien de fois" hint="Par jour, par semaine ou par balade selon le type" initial={t.frequency_target} min={1} max={14} />
                <NumberField target={f("duration_minutes")} label="Durée conseillée (minutes)" initial={t.duration_minutes} min={1} max={180} />
              </FieldGrid>
            </Block>

            <Block title="Matériel et mise en place">
              <ChipsField target={f("equipment")} label="Matériel" initial={t.equipment} options={EQUIPMENT} />
              <div style={{ marginTop: 14 }}>
                <TextField target={f("setup")} label="Conseils de mise en place" placeholder="Petite balade avant, friandises de haute valeur, lieu calme…" initial={t.setup} multiline rows={3} full />
              </div>
            </Block>
          </AutosaveScope>

          <Block title="Les étapes" hint="Une étape par écran dans le mode « Je m'entraîne » : phrases courtes, une action à la fois.">
            <div style={{ display: "grid", gap: 10 }}>
              {(steps ?? []).map((st, i) => (
                <div key={st.id} className={a.childRow}>
                  <div className={a.childHead}>
                    <span>Étape {i + 1}</span>
                    <ChildControls table="exercise_template_steps" id={st.id} first={i === 0} last={i === (steps ?? []).length - 1} />
                  </div>
                  <AutosaveScope initialAt={st.updated_at} showStamp={false}>
                    <FieldGrid>
                      <TextField target={{ table: "exercise_template_steps", id: st.id, field: "body" }} label="Consigne" initial={st.body} multiline rows={2} full />
                      <TextField target={{ table: "exercise_template_steps", id: st.id, field: "tip" }} label="Petite astuce (facultatif)" initial={st.tip} full />
                      <SelectField
                        target={{ table: "exercise_template_steps", id: st.id, field: "media_resource_id" }}
                        label="Photo ou vidéo de l'étape (facultatif)"
                        hint="Affichée au-dessus du texte dans le mode « Je m'entraîne »"
                        initial={st.media_resource_id}
                        options={(resources ?? []).filter((r) => r.kind === "image" || r.kind === "video" || r.kind === "link").map((r) => ({ value: r.id, label: r.title }))}
                      />
                    </FieldGrid>
                  </AutosaveScope>
                  {!st.media_resource_id && (
                    <div style={{ marginTop: 8 }}>
                      <StepMediaUpload stepId={st.id} stepLabel={`${t.title} : étape ${i + 1}`} maxVideoMb={env.videoMaxMb} />
                    </div>
                  )}
                </div>
              ))}
              <div>
                <AddChild table="exercise_template_steps" templateId={id} label="Ajouter une étape" />
              </div>
            </div>
          </Block>

          <AutosaveScope initialAt={t.updated_at} showStamp={false}>
            <Block title="Réussite et vigilance">
              <FieldGrid>
                <TextField target={f("success_criteria")} label="C'est réussi quand…" initial={t.success_criteria} multiline rows={2} />
                <TextField target={f("common_mistakes")} label="Erreurs fréquentes" initial={t.common_mistakes} multiline rows={2} />
                <TextField target={f("stress_signals")} label="Signaux de stress à surveiller" initial={t.stress_signals} multiline rows={2} />
                <TextField target={f("stop_if")} label="Arrêtez et reprenez plus tard si…" initial={t.stop_if} multiline rows={2} />
              </FieldGrid>
            </Block>
          </AutosaveScope>

          <Block title="L'échelle des niveaux" hint="Du plus facile au plus difficile. Vous validez vous-même chaque passage de niveau, depuis le dossier du duo.">
            <div style={{ display: "grid", gap: 10 }}>
              {(levels ?? []).map((l, i) => (
                <div key={l.id} className={a.childRow}>
                  <div className={a.childHead}>
                    <span>Niveau {i + 1}</span>
                    <ChildControls table="exercise_template_levels" id={l.id} first={i === 0} last={i === (levels ?? []).length - 1} />
                  </div>
                  <AutosaveScope initialAt={l.updated_at} showStamp={false}>
                    <FieldGrid>
                      <TextField target={{ table: "exercise_template_levels", id: l.id, field: "name" }} label="Nom (ex. jardin, rue calme)" initial={l.name} />
                      <TextField target={{ table: "exercise_template_levels", id: l.id, field: "context" }} label="Contexte" initial={l.context} />
                      <TextField target={{ table: "exercise_template_levels", id: l.id, field: "advance_criteria" }} label="Quand passer au suivant" initial={l.advance_criteria} multiline rows={2} />
                      <TextField target={{ table: "exercise_template_levels", id: l.id, field: "back_criteria" }} label="Quand revenir en arrière" initial={l.back_criteria} multiline rows={2} />
                    </FieldGrid>
                  </AutosaveScope>
                </div>
              ))}
              <div>
                <AddChild table="exercise_template_levels" templateId={id} label="Ajouter un niveau" />
              </div>
            </div>
          </Block>

          <AutosaveScope initialAt={t.updated_at} showStamp={false}>
            <Block title="Variantes">
              <FieldGrid>
                <TextField target={f("easier_variant")} label="Variante plus facile" initial={t.easier_variant} multiline rows={2} />
                <TextField target={f("harder_variant")} label="Variante plus difficile" initial={t.harder_variant} multiline rows={2} />
              </FieldGrid>
            </Block>
          </AutosaveScope>

          <Block title="Médias de démonstration" hint="Vidéo, photos ou PDF, réutilisables entre plusieurs exercices.">
            <MediaPicker templateId={id} resources={(resources ?? []).map((r) => ({ id: r.id, title: r.title, kind: r.kind }))} selected={mediaRes.map((m) => m.id)} />
          </Block>
        </div>

        <aside>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8 }}>
            <p style={{ fontWeight: 650 }}>Comme le client le verra</p>
            <RefreshPreview />
          </div>
          <div className={a.tplPreview} aria-label="Aperçu sur téléphone">
            <div className={x.ficheHead}>
              {t.category && <Badge tone="cream">{t.category}</Badge>}
              <h1 className={x.ficheTitle} style={{ fontSize: 26 }}>
                {t.title}
              </h1>
              <ExerciseMeta level={preview.levels[0] ? `Niveau 1 : ${preview.levels[0].name}` : null} frequency={preview.frequency} duration={preview.duration} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
              <SheetContent ex={preview} resourceHref={() => "/admin/ressources"} narrow />
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
