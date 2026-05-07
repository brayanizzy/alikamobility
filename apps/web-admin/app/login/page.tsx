"use client";

import { useState, FormEvent } from "react";

/**
 * Login page — UI only. Supabase Auth integration is a placeholder.
 */
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // TODO: Replace with real Supabase Auth call
    // const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    try {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      // Simulated failure — wire up real auth to remove this
      setError("Auth non configurée — connectez Supabase pour activer la connexion.");
    } catch {
      setError("Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-alika-gray-100 px-4">
      <div className="w-full max-w-md">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-alika-blue mb-4">
            <span className="text-alika-yellow text-2xl font-bold">A</span>
          </div>
          <h1 className="text-2xl font-bold text-alika-gray-900">Alika Mobility</h1>
          <p className="text-alika-gray-600 mt-1">Administration — Bunia, RDC</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-xl font-semibold text-alika-gray-800 mb-6">Connexion</h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-alika-gray-700 mb-1.5"
              >
                Adresse e-mail
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@alika.mobility"
                className="w-full px-4 py-2.5 rounded-lg border border-alika-gray-200 focus:ring-2 focus:ring-alika-blue focus:border-alika-blue outline-none transition"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-alika-gray-700 mb-1.5"
              >
                Mot de passe
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-lg border border-alika-gray-200 focus:ring-2 focus:ring-alika-blue focus:border-alika-blue outline-none transition"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-alika-blue text-white font-medium hover:bg-alika-blue-dark transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Connexion en cours…" : "Se connecter"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-alika-gray-600">
            © {new Date().getFullYear()} Alika Mobility — Tous droits réservés
          </p>
        </div>
      </div>
    </div>
  );
}
