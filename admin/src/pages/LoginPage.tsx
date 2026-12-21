import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function LoginPage() {
  const { loggedIn, login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (loggedIn) return <Navigate to="/" replace />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log in");
    } finally {
      setBusy(false);
    }
  }

  const input =
    "mt-1 h-11 w-full rounded-md border border-line bg-paper px-3 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-lg border border-line bg-card p-6 shadow-sm">
        <h1 className="text-xl font-bold">Naija Job Admin</h1>
        <p className="mt-1 text-sm text-muted">Only the owner can log in.</p>

        <label className="mt-6 block text-sm font-medium">
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required className={input} />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required className={input} />
        </label>

        {error && <p className="mt-4 rounded bg-bad-soft px-3 py-2 text-sm text-bad">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 h-11 w-full rounded-md bg-brand font-semibold text-on-brand transition hover:bg-brand-strong active:scale-[0.99] disabled:opacity-60"
        >
          {busy ? "Logging in..." : "Log in"}
        </button>
      </form>
    </main>
  );
}
