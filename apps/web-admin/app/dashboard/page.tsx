/**
 * Dashboard skeleton — placeholder structure for authenticated users.
 */
export default function DashboardPage() {
  const stats = [
    { label: "Taximen actifs", value: "—", icon: "🚕" },
    { label: "Parkings", value: "—", icon: "🅿️" },
    { label: "Paiements aujourd'hui", value: "—", icon: "💰" },
    { label: "Reçus émis", value: "—", icon: "🧾" },
  ];

  return (
    <div className="min-h-screen bg-alika-gray-50">
      {/* Top bar */}
      <header className="bg-alika-blue text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-alika-yellow flex items-center justify-center">
            <span className="text-alika-blue font-bold text-sm">A</span>
          </div>
          <span className="font-semibold text-lg">Alika Mobility</span>
        </div>
        <div className="text-sm opacity-80">Admin · Déconnexion</div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-alika-gray-900 mb-2">
          Tableau de bord
        </h1>
        <p className="text-alika-gray-600 mb-8">
          Bienvenue — connectez Supabase pour afficher les données en temps réel.
        </p>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((s) => (
            <div
              key={s.label}
              className="bg-white rounded-xl shadow-sm border border-alika-gray-200 p-5 flex items-center gap-4"
            >
              <span className="text-3xl">{s.icon}</span>
              <div>
                <p className="text-sm text-alika-gray-600">{s.label}</p>
                <p className="text-2xl font-bold text-alika-gray-900">{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Placeholder sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-alika-gray-200 p-6">
            <h2 className="text-lg font-semibold text-alika-gray-800 mb-4">
              Activité récente
            </h2>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-10 bg-alika-gray-100 rounded-lg animate-pulse"
                />
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-alika-gray-200 p-6">
            <h2 className="text-lg font-semibold text-alika-gray-800 mb-4">
              Statistiques
            </h2>
            <div className="h-40 bg-alika-gray-100 rounded-lg animate-pulse" />
          </div>
        </div>
      </main>
    </div>
  );
}
