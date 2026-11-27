"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { createAppointment } from "@/app/admin/actions";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import { APPOINTMENT_TYPES, EQUIPMENT, PLACE_KINDS } from "@/lib/schemas/options";
import f from "@/components/private/fields/fields.module.css";

export type PlaceOpt = { id: string; name: string; kind: string };
export type DogOpt = { id: string; label: string; packages: { id: string; title: string }[] };

export function AppointmentForm({ dogs, places, fixedDogId, defaultDate, onDone }: { dogs: DogOpt[]; places: PlaceOpt[]; fixedDogId?: string; defaultDate?: string; onDone?: () => void }) {
  const [dogId, setDogId] = useState(fixedDogId ?? dogs[0]?.id ?? "");
  const [form, setForm] = useState({ date: defaultDate ?? "", time: "10:00", duration_min: "60", type: "suivi", place_id: "", place_kind: "", place_label: "", place_address: "", gps_url: "", package_id: dogs.find((d) => d.id === (fixedDogId ?? dogs[0]?.id))?.packages[0]?.id ?? "", pre_instructions: "", status: "to_confirm" });
  const [equipment, setEquipment] = useState<string[]>(["laisse", "friandises"]);
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const dog = dogs.find((d) => d.id === dogId);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = () =>
    start(async () => {
      setError(null);
      const r = await createAppointment({
        dog_id: dogId,
        date: form.date,
        time: form.time,
        duration_min: Number(form.duration_min),
        type: form.type as "suivi",
        place_id: form.place_id,
        place_kind: form.place_id ? "" : (form.place_kind as "public"),
        place_label: form.place_label,
        place_address: form.place_address,
        gps_url: form.gps_url,
        package_id: form.package_id,
        equipment,
        pre_instructions: form.pre_instructions,
        status: form.status as "to_confirm",
        notify,
      });
      if (!r.ok) return setError(r.error);
      toast(r.email === "sent" ? "Rendez-vous créé, le client a été prévenu." : r.email === "skipped" ? "Rendez-vous créé (e-mail non envoyé : Resend non configuré)." : "Rendez-vous créé.");
      onDone?.();
      router.refresh();
    });

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {error && <p role="alert" style={{ padding: "10px 14px", borderRadius: 12, background: "var(--nl-danger-soft)", color: "var(--nl-danger)", fontSize: 14 }}>{error}</p>}
      <div className={f.grid}>
        {!fixedDogId && (
          <div className={`${f.field} ${f.full}`}>
            <label className={f.label} htmlFor="ap-dog">Duo</label>
            <select id="ap-dog" className={f.input} value={dogId} onChange={(e) => { setDogId(e.target.value); setForm({ ...form, package_id: dogs.find((d) => d.id === e.target.value)?.packages[0]?.id ?? "" }); }}>
              {dogs.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>
          </div>
        )}
        <div className={f.field}>
          <label className={f.label} htmlFor="ap-date">Date</label>
          <input id="ap-date" type="date" className={f.input} value={form.date} onChange={set("date")} />
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="ap-time">Heure</label>
          <input id="ap-time" type="time" step={300} className={f.input} value={form.time} onChange={set("time")} />
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="ap-type">Type</label>
          <select id="ap-type" className={f.input} value={form.type} onChange={set("type")}>
            {APPOINTMENT_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="ap-dur">Durée (minutes)</label>
          <input id="ap-dur" inputMode="numeric" className={f.input} value={form.duration_min} onChange={set("duration_min")} />
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="ap-place">Lieu enregistré</label>
          <select id="ap-place" className={f.input} value={form.place_id} onChange={set("place_id")}>
            <option value="">Autre lieu (à préciser)</option>
            {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="ap-pkg">Forfait</label>
          <select id="ap-pkg" className={f.input} value={form.package_id} onChange={set("package_id")}>
            <option value="">Hors forfait (bilan…)</option>
            {dog?.packages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        {!form.place_id && (
          <>
            <div className={f.field}>
              <label className={f.label} htmlFor="ap-kind">Type de lieu</label>
              <select id="ap-kind" className={f.input} value={form.place_kind} onChange={set("place_kind")}>
                <option value="">Choisir…</option>
                {PLACE_KINDS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className={f.field}>
              <label className={f.label} htmlFor="ap-label">Nom du lieu ou point de rendez-vous</label>
              <input id="ap-label" className={f.input} value={form.place_label} onChange={set("place_label")} placeholder={form.place_kind === "client_home" ? "À votre domicile" : ""} />
            </div>
            <div className={f.field}>
              <label className={f.label} htmlFor="ap-addr">Adresse</label>
              <input id="ap-addr" className={f.input} value={form.place_address} onChange={set("place_address")} />
            </div>
            <div className={f.field}>
              <label className={f.label} htmlFor="ap-gps">Lien GPS (Google Maps…)</label>
              <input id="ap-gps" type="url" className={f.input} value={form.gps_url} onChange={set("gps_url")} placeholder="https://" />
            </div>
          </>
        )}
        <div className={`${f.field} ${f.full}`}>
          <span className={f.label}>Matériel à apporter</span>
          <div className={f.chips}>
            {EQUIPMENT.map((o) => {
              const on = equipment.includes(o.value);
              return (
                <label key={o.value} className={`${f.chip} ${on ? f.chipOn : ""}`}>
                  <input type="checkbox" checked={on} onChange={() => setEquipment(on ? equipment.filter((x) => x !== o.value) : [...equipment, o.value])} />
                  {o.label}
                </label>
              );
            })}
          </div>
        </div>
        <div className={`${f.field} ${f.full}`}>
          <label className={f.label} htmlFor="ap-instr">Consigne avant la séance</label>
          <textarea id="ap-instr" className={f.input} rows={2} value={form.pre_instructions} onChange={set("pre_instructions")} placeholder="Ex. prévoir des friandises de haute valeur, petite balade calme avant" />
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="ap-status">Statut</label>
          <select id="ap-status" className={f.input} value={form.status} onChange={set("status")}>
            <option value="to_confirm">À confirmer par le client</option>
            <option value="confirmed">Déjà confirmé</option>
            <option value="done">Déjà réalisé</option>
          </select>
        </div>
        <label className={f.field} style={{ flexDirection: "row", alignItems: "center", gap: 10, fontSize: 14 }}>
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} style={{ width: 20, height: 20, accentColor: "var(--nl-sage-deep)" }} />
          Prévenir le client par e-mail
        </label>
      </div>
      <div>
        <Button onClick={submit} disabled={pending || !dogId || !form.date}>
          <CalendarPlus size={16} /> {pending ? "Création…" : "Créer le rendez-vous"}
        </Button>
      </div>
    </div>
  );
}
