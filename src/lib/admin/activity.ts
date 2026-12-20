import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { parisYmd } from "@/lib/domain/dates";
import { APPOINTMENT_TYPES, labelOf } from "@/lib/schemas/options";
import type { Charge } from "@/lib/domain/activity";

/**
 * Toutes les prestations facturables (forfaits + séances hors forfait avec un prix).
 * Les dossiers de démonstration (clients.is_demo) sont exclus : ils ne faussent ni l'activité ni l'export.
 */
export async function loadCharges(supabase: ServerSupabase): Promise<Charge[]> {
  const [{ data: pkgs }, { data: appts }] = await Promise.all([
    supabase.from("packages").select("title, amount_cents, payment_status, paid_at, purchase_date, payment_method, dogs!inner(clients!inner(first_name, last_name, is_demo))").eq("dogs.clients.is_demo", false),
    supabase
      .from("appointments")
      .select("type, price_cents, payment_status, paid_at, starts_at, payment_method, status, dogs!inner(clients!inner(first_name, last_name, is_demo))")
      .eq("dogs.clients.is_demo", false)
      .is("package_id", null)
      .not("price_cents", "is", null),
  ]);
  const who = (d: unknown) => {
    const c = (d as { clients: { first_name: string; last_name: string } } | null)?.clients;
    return c ? `${c.first_name} ${c.last_name}`.trim() : "";
  };
  return [
    ...(pkgs ?? []).map((p) => ({
      label: p.title,
      client: who(p.dogs),
      amount_cents: p.amount_cents,
      status: p.payment_status as Charge["status"],
      paid_at: p.paid_at,
      sold_at: p.purchase_date,
      method: p.payment_method,
    })),
    ...(appts ?? [])
      .filter((a) => a.status !== "cancelled")
      .map((a) => ({
        label: labelOf(APPOINTMENT_TYPES, a.type),
        client: who(a.dogs),
        amount_cents: a.price_cents ?? 0,
        status: (a.payment_status ?? "pending") as Charge["status"],
        paid_at: a.paid_at,
        sold_at: parisYmd(a.starts_at),
        method: a.payment_method,
      })),
  ];
}
