"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function ResetForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  if (!token) {
    return (
      <>
        <p style={{ color: "#c87070", textAlign: "center", fontSize: 13 }}>
          Invalid or missing reset token.
        </p>
        <button onClick={() => router.replace("/login")} style={styles.link}>
          Back to sign in
        </button>
      </>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword: password }),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => router.replace("/login"), 2000);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Failed to reset password.");
      }
    } catch {
      setError("Something went wrong.");
    }
    setLoading(false);
  }

  if (success) {
    return (
      <p style={{ fontSize: 13, color: "#6cc895", textAlign: "center" }}>
        Password reset! Redirecting to sign in...
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <div style={styles.field}>
        <label style={styles.label}>New password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={styles.input}
          minLength={8}
          required
        />
      </div>
      <div style={styles.field}>
        <label style={styles.label}>Confirm password</label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          style={styles.input}
          required
        />
      </div>
      {error && <p style={styles.error}>{error}</p>}
      <button
        type="submit"
        disabled={loading}
        style={{ ...styles.submitBtn, opacity: loading ? 0.6 : 1 }}
      >
        {loading ? "..." : "Reset password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div style={styles.shell}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Instrument+Serif:ital@0;1&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0b0d; }
      `}</style>
      <div style={styles.container}>
        <h1 style={styles.title}>Reset Password</h1>
        <div style={styles.card}>
          <Suspense fallback={null}>
            <ResetForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

const green = "#6cc895";

const styles = {
  shell: {
    minHeight: "100vh",
    background: "#0a0b0d",
    display: "flex",
    justifyContent: "center",
    padding: "80px 16px",
    fontFamily: "'DM Mono', monospace",
    color: "#e8e4df",
  },
  container: {
    width: "100%",
    maxWidth: 420,
    display: "flex",
    flexDirection: "column",
    gap: 24,
  },
  title: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 28,
    fontWeight: 400,
    textAlign: "center",
  },
  card: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 16,
    padding: "28px 24px",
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
  },
  link: {
    background: "none",
    border: "none",
    color: "#706b64",
    fontSize: 12,
    cursor: "pointer",
    fontFamily: "'DM Mono', monospace",
    textAlign: "center",
    display: "block",
    margin: "0 auto",
  },
};
