import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "@/Services/adminApi";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(password);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="min-h-screen flex items-center justify-center px-6" style={{ background: "linear-gradient(90deg,#000000 0%,#112135 50%,#000000 100%)" }}>
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-[#0d1b2a] p-8 text-white space-y-4">
        <h1 className="text-2xl font-bold">Admin login</h1>
        <label className="block text-sm">
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus required
            className="mt-1 w-full rounded border border-gray-600 bg-[#0a1522] p-2" />
        </label>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button disabled={busy} className="w-full rounded bg-[#A50C0C] py-2 font-semibold disabled:opacity-50">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </section>
  );
}
