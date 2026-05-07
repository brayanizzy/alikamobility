// @ts-nocheck
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";
import type { PaymentRow, ProfileRow, TaximenRow } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = await createServerClient();

  // Get user's profile to find organization_id
  const { data: profile, error: profileError } = (await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()) as { data: ProfileRow | null; error: unknown };

  if (profileError || !profile?.organization_id) {
    return <EmptyState fullName={profile?.full_name || "Utilisateur"} />;
  }

  const orgId = profile.organization_id;

  // Fetch today's paid taximen IDs (for overdue calculation)
  const todayStr = new Date().toISOString().split("T")[0];
  const { data: todayPaidTaximenIds } = (await supabase
    .from("payments")
    .select("*")
    .eq("organization_id", orgId)
    .eq("paid_at", todayStr)) as { data: PaymentRow[] | null };

  const paidIds = todayPaidTaximenIds?.map((p) => p.taximen_id) || [];
  const paidIdsStr = paidIds.length > 0 ? paidIds.map((id) => `'${id}'`).join(",") : "''";

  // Fetch stats in parallel (typed as unknown to work around Supabase type inference)
  const [taximenResult, todayPaymentsResult, parkingsResult, overdueResult, recentPaymentsResult] =
    (await Promise.all([
      // Total active taximen
      supabase.from("taximen").select("*", { count: "exact" }).eq("organization_id", orgId).eq("status", "active"),

      // Today's payments
      supabase.from("payments").select("*").eq("organization_id", orgId).eq("paid_at", todayStr),

      // Active parkings
      supabase.from("parkings").select("*", { count: "exact" }).eq("organization_id", orgId).eq("is_active", true),

      // Overdue: active taximen who haven't paid today
      supabase
        .from("taximen")
        .select("*")
        .eq("organization_id", orgId)
        .eq("status", "active")
        .not("id", "in", `(${paidIdsStr})`),

      // Recent payments (last 10)
      supabase
        .from("payments")
        .select("*, taximen!payments_taximen_id_fkey(full_name)")
        .eq("organization_id", orgId)
        .order("paid_at", { ascending: false })
        .limit(10),
    ])) as [
      { count: number | null; data: TaximenRow[] | null; error: unknown },
      { data: PaymentRow[] | null; error: unknown },
      { count: number | null; data: any[] | null; error: unknown },
      { data: Array<{ id: string; full_name: string }> | null; error: unknown },
      { data: Array<PaymentRow & { taximen: { full_name: string } | null }> | null; error: unknown },
    ];

  const taximenCount = taximenResult.count ?? 0;
  const todayPayments = (todayPaymentsResult.data as PaymentRow[]) ?? [];
  const todayTotal = todayPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  const activeParkings = parkingsResult.count ?? 0;
  const overdueCount = (overdueResult.data as TaximenRow[])?.length ?? 0;

  interface RecentPayment extends PaymentRow {
    taximen?: { full_name: string | null } | null;
  }
  const recentPayments = (recentPaymentsResult.data as RecentPayment[]) ?? [];

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-alika-gray-900">
          Tableau de bord
        </h1>
        <p className="text-alika-gray-600 mt-1">
          Bienvenue, {profile.full_name || "Utilisateur"} — Voici un aperçu de
          votre activité aujourd'hui.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Taximen actifs" value={taximenCount} icon="🚕" accent="blue" />
        <StatCard
          label="Paiements aujourd'hui"
          value={todayPayments.length}
          icon="💰"
          accent="green"
          subtitle={todayTotal > 0 ? `${todayTotal.toLocaleString("fr-FR")} CDF` : undefined}
        />
        <StatCard label="Parkings actifs" value={activeParkings} icon="🅿️" accent="yellow" />
        <StatCard label="Paiements en retard" value={overdueCount} icon="⚠️" accent="red" />
      </div>

      {/* Recent Payments */}
      <div className="bg-white rounded-xl shadow-sm border border-alika-gray-200">
        <div className="px-6 py-4 border-b border-alika-gray-200">
          <h2 className="text-lg font-semibold text-alika-gray-800">Paiements récents</h2>
        </div>

        {recentPayments.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-alika-gray-500 text-sm">Aucun paiement enregistré pour le moment.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-alika-gray-500 border-b border-alika-gray-100">
                  <th className="px-6 py-3 font-medium">Reçu</th>
                  <th className="px-6 py-3 font-medium">Taximen</th>
                  <th className="px-6 py-3 font-medium">Montant</th>
                  <th className="px-6 py-3 font-medium">Méthode</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((payment) => (
                  <tr key={payment.id} className="border-b border-alika-gray-50 hover:bg-alika-gray-50 transition">
                    <td className="px-6 py-3 font-mono text-xs text-alika-gray-600">{payment.receipt_number}</td>
                    <td className="px-6 py-3 font-medium text-alika-gray-800">
                      {payment.taximen?.full_name || "—"}
                    </td>
                    <td className="px-6 py-3 font-semibold text-alika-gray-900">
                      {Number(payment.amount).toLocaleString("fr-FR")} CDF
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                          payment.method === "cash"
                            ? "bg-green-100 text-green-700"
                            : payment.method === "mobile_money"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-purple-100 text-purple-700"
                        }`}
                      >
                        {payment.method === "cash"
                          ? "Espèces"
                          : payment.method === "mobile_money"
                          ? "Mobile"
                          : "Banque"}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-alika-gray-500">
                      {payment.paid_at
                        ? new Date(payment.paid_at).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                          })
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Logout */}
      <div className="mt-6 flex justify-end">
        <form action="/api/auth/signout" method="POST">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-sm text-alika-gray-600 hover:text-alika-gray-900 hover:bg-alika-gray-100 transition"
          >
            Se déconnecter
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Stat Card Component ──────────────────────────────────────

interface StatCardProps {
  label: string;
  value: number;
  icon: string;
  accent: "blue" | "green" | "yellow" | "red";
  subtitle?: string;
}

function StatCard({ label, value, icon, accent, subtitle }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-alika-gray-200 p-5 flex items-center gap-4">
      <span className="text-3xl">{icon}</span>
      <div>
        <p className="text-sm text-alika-gray-600">{label}</p>
        <p className="text-2xl font-bold text-alika-gray-900">{value.toLocaleString("fr-FR")}</p>
        {subtitle && <p className="text-xs text-alika-gray-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

// ── Empty State ──────────────────────────────────────────────

function EmptyState({ fullName }: { fullName: string }) {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-alika-gray-900">Tableau de bord</h1>
        <p className="text-alika-gray-600 mt-1">
          Bienvenue, {fullName} — Connectez-vous à une organisation pour voir vos données.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-alika-gray-200 p-12 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-alika-blue/10 mb-4">
          <span className="text-alika-yellow text-2xl font-bold">A</span>
        </div>
        <h2 className="text-xl font-semibold text-alika-gray-800 mb-2">Bienvenue sur Alika Mobility</h2>
        <p className="text-alika-gray-600 max-w-md mx-auto mb-6">
          Votre profil n'est pas encore associé à une organisation. Contactez un super-administrateur pour être rattaché
          à une association.
        </p>
      </div>
    </div>
  );
}
