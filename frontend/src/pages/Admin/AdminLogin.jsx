import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock } from "lucide-react";
import { getSession, login } from "@/Services/adminApi";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Admin Login · Bright Marketing";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);

    let active = true;
    getSession()
      .then((session) => {
        if (active && session.authenticated) navigate("/admin", { replace: true });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
      meta.remove();
    };
  }, [navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(password);
      setPassword("");
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <section
        className="min-h-screen flex items-center justify-center px-6 text-gray-300"
        style={{ background: "linear-gradient(90deg,#000000 0%,#112135 50%,#000000 100%)" }}
      >
        <p className="text-sm">Checking session…</p>
      </section>
    );
  }

  return (
    <section
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: "linear-gradient(90deg,#000000 0%,#112135 50%,#000000 100%)" }}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-gray-800 bg-[#0d1b2a] p-8 text-white space-y-5 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A50C0C]/20 text-[#ff6b6b]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Admin login</h1>
            <p className="text-xs text-gray-400">Protected content management</p>
          </div>
        </div>

        <label className="block text-sm">
          Password
          <div className="relative mt-1">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus
              required
              maxLength={256}
              className="w-full rounded border border-gray-600 bg-[#0a1522] p-2.5 pr-10 text-white focus:border-[#A50C0C] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </label>

        {error && (
          <p role="alert" className="rounded border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          disabled={busy}
          className="w-full rounded bg-[#A50C0C] py-2.5 font-semibold hover:bg-[#8c0a0a] transition disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </section>
  );
}
