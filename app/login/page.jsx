"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/get-session", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) router.replace("/");
      })
      .catch(() => {});
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (mode === "forgot") {
        const res = await fetch("/api/auth/request-password-reset", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            redirectTo: `${window.location.origin}/reset-password`,
          }),
        });
        if (res.ok) {
          setMessage("Check your email for a reset link.");
        } else {
          const data = await res.json().catch(() => ({}));
          setError(data.message || "Failed to send reset email.");
        }
        setLoading(false);
        return;
      }

      const endpoint =
        mode === "signup"
          ? "/api/auth/sign-up/email"
          : "/api/auth/sign-in/email";

      const body =
        mode === "signup"
          ? { email, password, name: name || email.split("@")[0] }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && !data.error) {
        router.replace("/");
      } else {
        setError(
          data.message || data.error?.message || "Authentication failed."
        );
      }
    } catch {
      setError("Something went wrong. Try again.");
    }
    setLoading(false);
  }

  const green = "#6cc895";

  return (
    <div style={styles.shell}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Instrument+Serif:ital@0;1&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0b0d; }
      `}</style>

      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.title}>The Real Cost</h1>
          <p style={styles.subtitle}>What your money could become</p>
        </div>

        <div style={styles.card}>
          <h2 style={styles.cardTitle}>
            {mode === "signin"
              ? "Sign in"
              : mode === "signup"
                ? "Create account"
                : "Reset password"}
          </h2>

          <form onSubmit={handleSubmit} style={styles.form}>
            {mode === "signup" && (
              <div style={styles.field}>
                <label style={styles.label}>Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={styles.input}
                  placeholder="Your name"
                />
              </div>
            )}
            <div style={styles.field}>
              <label style={styles.label}>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={styles.input}
                placeholder="you@example.com"
                required
              />
            </div>
            {mode !== "forgot" && (
              <div style={styles.field}>
                <label style={styles.label}>Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={styles.input}
                  placeholder="••••••••"
                  required
                  minLength={8}
                />
              </div>
            )}

            {error && <p style={styles.error}>{error}</p>}
            {message && (
              <p style={{ fontSize: 13, color: green }}>{message}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{ ...styles.submitBtn, opacity: loading ? 0.6 : 1 }}
            >
              {loading
                ? "..."
                : mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create account"
                    : "Send reset link"}
            </button>
          </form>

          <div style={styles.links}>
            {mode === "signin" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                    setMessage("");
                  }}
                  style={styles.link}
                >
                  Don&apos;t have an account? Sign up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setError("");
                    setMessage("");
                  }}
                  style={styles.link}
                >
                  Forgot password?
                </button>
              </>
            )}
            {mode === "signup" && (
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError("");
                  setMessage("");
                }}
                style={styles.link}
              >
                Already have an account? Sign in
              </button>
            )}
            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError("");
                  setMessage("");
                }}
                style={styles.link}
              >
                Back to sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const green = "#6cc895";

const styles = {
  shell: {
    minHeight: "100vh",
    background:
      "linear-gradient(180deg, rgba(108,200,149,0.1) 0%, rgba(108,200,149,0.04) 150px, transparent 350px), #0a0b0d",
    display: "flex",
    justifyContent: "center",
    padding: "24px 16px 64px",
    fontFamily: "'DM Mono', monospace",
    color: "#e8e4df",
    WebkitFontSmoothing: "antialiased",
  },
  container: {
    width: "100%",
    maxWidth: 420,
    display: "flex",
    flexDirection: "column",
    gap: 24,
    paddingTop: 60,
  },
  header: { textAlign: "center" },
  title: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 32,
    fontWeight: 400,
    letterSpacing: "-0.02em",
    color: "#e8e4df",
  },
  subtitle: {
    fontSize: 12,
    color: "#706b64",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    marginTop: 4,
  },
  card: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 16,
    padding: "28px 24px",
  },
  cardTitle: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 22,
    fontWeight: 400,
    color: "#e8e4df",
    marginBottom: 24,
  },
  form: { display: "flex", flexDirection: "column", gap: 16 },
  field: { display: "flex", flexDirection: "column", gap: 6 },
  label: {
    fontSize: 11,
    color: "#706b64",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  input: {
    padding: "12px 14px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.04)",
    color: "#e8e4df",
    fontSize: 14,
    fontFamily: "'DM Mono', monospace",
    outline: "none",
  },
  error: { fontSize: 13, color: "#c87070" },
  submitBtn: {
    padding: "14px",
    borderRadius: 10,
    border: `1px solid ${green}`,
    background: green,
    color: "#0a0b0d",
    fontSize: 14,
    fontWeight: 500,
    fontFamily: "'DM Mono', monospace",
    cursor: "pointer",
    marginTop: 4,
  },
  links: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    marginTop: 16,
    alignItems: "center",
  },
  link: {
    background: "none",
    border: "none",
    color: "#706b64",
    fontSize: 12,
    cursor: "pointer",
    fontFamily: "'DM Mono', monospace",
    padding: 0,
  },
};
