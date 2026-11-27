import { MapPin } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PLACE_KINDS } from "@/lib/schemas/options";
import { Card, EmptyState, PageHeader } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, SelectField, TextField } from "@/components/private/fields/AutosaveField";
import { NewPlace } from "@/components/private/admin/SmallActions";
import { DeleteButton } from "@/components/private/admin/PackageTools";

export const metadata = { title: "Lieux" };

export default async function PlacesPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: places } = await supabase.from("places").select("*").order("name");
  return (
    <>
      <PageHeader eyebrow="Contenus" title="Lieux enregistrés" lead="Réutilisables en un clic lors de la création d'un rendez-vous (adresse et lien GPS transmis au client)." actions={<NewPlace />} />
      {(places ?? []).length === 0 && <EmptyState icon={MapPin} title="Aucun lieu" text="Ajoutez par exemple « Terrain clos chez Valérie »." />}
      <div style={{ display: "grid", gap: 10 }}>
        {(places ?? []).map((p, i) => (
          <Card key={p.id} tone={i % 2 ? "cream" : "white"}>
            <AutosaveScope initialAt={p.updated_at}>
              <FieldGrid>
                <TextField target={{ table: "places", id: p.id, field: "name" }} label="Nom" initial={p.name} />
                <SelectField target={{ table: "places", id: p.id, field: "kind" }} label="Type" initial={p.kind} options={PLACE_KINDS} allowEmpty={false} />
                <TextField target={{ table: "places", id: p.id, field: "address" }} label="Adresse" initial={p.address} />
                <TextField target={{ table: "places", id: p.id, field: "gps_url" }} label="Lien GPS" type="url" initial={p.gps_url} />
                <TextField target={{ table: "places", id: p.id, field: "instructions" }} label="Point de rendez-vous, consignes d'accès" initial={p.instructions} multiline rows={2} full />
              </FieldGrid>
            </AutosaveScope>
            <DeleteButton table="places" id={p.id} path="/admin/lieux" label="Supprimer" confirmText="Supprimer ce lieu ? Les rendez-vous existants gardent leur adresse." />
          </Card>
        ))}
      </div>
    </>
  );
}
