// @ts-nocheck
"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      setLoading(false);
      return;
    }

    try {
      const supabase = createBrowserClient();

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      // Create profile in profiles table
      if (data.user) {
        const { error: profileError } = await supabase.from("profiles").insert({
          id: data.user.id,
          role: "admin_association",
          full_name: fullName.trim(),
          is_active: true,
        } as never);

        if (profileError) {
          // Profile creation failed — the user is created in auth but not in profiles
          setError(
            "Compte créé mais impossible de créer le profil. Contactez un administrateur."
          );
          return;
        }
      }

      setSuccess(true);

      // Redirect to login after short delay
      setTimeout(() => {
        router.push("/login?message=account_created");
      }, 2000);
    } catch {
      setError("Une erreur inattendue s'est produite.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-alika-gray-100 px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
              <svg
                className="w-8 h-8 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-alika-gray-900">
              Compte créé !
            </h1>
            <p className="text-alika-gray-600 mt-2">
              Vérifiez votre e-mail pour confirmer votre compte, puis
              connectez-vous.
            </p>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <p className="text-alika-gray-600">
              Redirection vers la page de connexion…
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-alika-gray-100 px-4">
      <div className="w-full max-w-md">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-alika-blue mb-4">
            <span className="text-alika-yellow text-2xl font-bold">A</span>
          </div>
          <h1 className="text-2xl font-bold text-alika-gray-900">
            Alika Mobility
          </h1>
          <p className="text-alika-gray-600 mt-1">
            Créer un compte administrateur
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-xl font-semibold text-alika-gray-800 mb-6">
            Inscription
          </h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Full Name */}
            <div>
              <label
                htmlFor="full_name"
                className="block text-sm font-medium text-alika-gray-700 mb-1.5"
              >
                Nom complet
              </label>
              <input
                id="full_name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jean Mamba"
                className="w-full px-4 py-2.5 rounded-lg border border-alika-gray-200 focus:ring-2 focus:ring-alika-blue focus:border-alika-blue outline-none transition"
              />
            </div>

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
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@alikamobility.com"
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
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 caractères"
                className="w-full px-4 py-2.5 rounded-lg border border-alika-gray-200 focus:ring-2 focus:ring-alika-blue focus:border-alika-blue outline-none transition"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-alika-blue text-white font-medium hover:bg-alika-blue-dark transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Création en cours…
                </span>
              ) : (
                "Créer mon compte"
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-alika-gray-600">
            Déjà un compte ?{" "}
            <a
              href="/login"
              className="text-alika-blue font-medium hover:underline"
            >
              Se connecter
            </a>
          </p>

          <p className="mt-4 text-center text-xs text-alika-gray-500">
            © {new Date().getFullYear()} Alika Mobility — Tous droits réservés
          </p>
        </div>
      </div>
    </div>
  );
}
