import { Skeleton } from "@/components/private/ui";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Chargement">
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 24 }}>
        <Skeleton h={96} w={96} r={24} />
        <div style={{ flex: 1, display: "grid", gap: 10 }}>
          <Skeleton h={16} w="40%" />
          <Skeleton h={26} w="65%" />
          <Skeleton h={14} w="50%" />
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Skeleton h={130} r={20} />
        <Skeleton h={130} r={20} />
      </div>
      <Skeleton h={180} r={20} style={{ marginTop: 12 }} />
    </div>
  );
}
