"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { readApiResponse } from "../lib/api-response";

type SessionState = "checking" | "ready" | "authenticated" | "unconfigured";

export default function AdminGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((response) => readApiResponse<{ configured: boolean; authenticated: boolean }>(response))
      .then((session: { configured: boolean; authenticated: boolean }) => {
        setState(!session.configured ? "unconfigured" : session.authenticated ? "authenticated" : "ready");
      })
      .catch((sessionError: unknown) => {
        setError(sessionError instanceof Error ? sessionError.message : "Could not check the admin session.");
        setState("ready");
      });
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      await readApiResponse<{ authenticated: boolean }>(response);
      setState("authenticated");
      setPassword("");
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Admin sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function signOut() {
    const response = await fetch("/api/admin/session", { method: "DELETE" });
    if (!response.ok) {
      setError("Could not sign out. Please try again.");
      return;
    }
    setState("ready");
  }

  if (state === "checking") return <main className="admin-login"><p>Checking admin access…</p></main>;
  if (state === "unconfigured") {
    return <main className="admin-login"><section className="admin-login-card">
      <span className="eyebrow">ADMIN ACCESS</span><h1>Admin password not configured</h1>
      <p>Set <code>ADMIN_PASSWORD</code> in your local environment before opening the admin workspace.</p>
    </section></main>;
  }
  if (state !== "authenticated") {
    return <main className="admin-login"><form className="admin-login-card" onSubmit={signIn}>
      <span className="eyebrow">CLEARPREP WORKSPACE</span><h1>Admin sign in</h1>
      <p>Enter the workspace password to manage DPP quizzes and PDF uploads.</p>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /></label>
      <button className="button button-primary" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</button>
    </form></main>;
  }

  return <>
    <div className="admin-session-bar"><span>Signed in to the admin workspace</span><button onClick={signOut}>Sign out</button></div>
    {children}
  </>;
}
