import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";

export default function LoginPage() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit() {
    setError("");
    setLoading(true);

    const endpoint = mode === "login"
      ? `${import.meta.env.VITE_API_URL || "http://localhost:8000"}/api/auth/login`
      : `${import.meta.env.VITE_API_URL || "http://localhost:8000"}/api/auth/register`;

    const body = mode === "login"
      ? { email, password }
      : { email, password, name };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        const detail = data.detail;
        if (Array.isArray(detail)) {
          setError(detail.map(e => e.msg).join(". "));
        } else {
          setError(detail || "Something went wrong");
        }
        return;
      }

      login(data.user, data.token);
      navigate("/");
    } catch {
      setError("Could not connect to server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen grid place-items-center p-6"
      style={{ background: "linear-gradient(135deg, #ede9fe 0%, #fce7f3 40%, #e0e7ff 100%)" }}
    >
      <div className={[SURFACE, "w-full max-w-md p-8"].join(" ")}>
        <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(167,139,250,0.20),transparent_55%),radial-gradient(700px_circle_at_100%_50%,rgba(244,114,182,0.12),transparent_55%)]" />

        <div className="relative">
          <div className="text-2xl font-bold tracking-tight text-ink">
            {mode === "login" ? "Welcome back" : "Create account"}
          </div>
          <div className="mt-1 text-sm text-muted">
            {mode === "login" ? "Log in to Cognivive" : "Start building better habits"}
          </div>

          <div className="mt-8 space-y-4">
            {mode === "register" && (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-2xl bg-white/60 ring-1 ring-black/10 px-4 py-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-violet-400"
              />
            )}
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              type="email"
              className="w-full rounded-2xl bg-white/60 ring-1 ring-black/10 px-4 py-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-violet-400"
            />
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              type="password"
              className="w-full rounded-2xl bg-white/60 ring-1 ring-black/10 px-4 py-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-violet-400"
            />
            {mode === "register" && (
              <p className="text-xs text-muted px-1">
                Min 8 characters, one uppercase letter, and one number.
              </p>
            )}

            {error && (
              <div className="rounded-2xl bg-red-50 ring-1 ring-red-200 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full rounded-2xl bg-violet-500 hover:bg-violet-600 text-white px-4 py-3 text-sm font-semibold transition disabled:opacity-50"
            >
              {loading ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
            </button>
          </div>

          <div className="mt-6 text-center text-sm text-muted">
            {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
              className="text-violet-500 font-semibold hover:underline"
            >
              {mode === "login" ? "Sign up" : "Log in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}