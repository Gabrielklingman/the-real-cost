"use client";
import { useState, useMemo, useEffect, useCallback } from "react";

function fmt(n) {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtCompact(n) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function compound(principal, rate, years) {
  return principal * Math.pow(1 + rate / 100, years);
}

function annuityFV(pmtPerYear, rate, years) {
  const r = rate / 100;
  if (r === 0) return pmtPerYear * years;
  return pmtPerYear * ((Math.pow(1 + r, years) - 1) / r);
}

function periodsPerYear(freq) {
  return freq === "daily" ? 365 : freq === "monthly" ? 12 : freq === "annual" ? 1 : 0;
}

function computeResult({ amount, frequency, rate, years }) {
  const base = parseFloat(amount);
  if (!(base > 0) || !(years > 0)) return null;
  if (frequency === "once") {
    const fv = compound(base, rate, years);
    return { fv, totalInvested: base, annualPmt: 0, multiplier: fv / base };
  }
  const periods = periodsPerYear(frequency);
  const annualPmt = base * periods;
  const totalInvested = annualPmt * years;
  const fv = annuityFV(annualPmt, rate, years);
  return { fv, totalInvested, annualPmt, multiplier: fv / totalInvested };
}

const FREQ_LABELS = {
  once: { noun: "purchase", suffix: "" },
  daily: { noun: "habit", suffix: "/day" },
  monthly: { noun: "habit", suffix: "/mo" },
  annual: { noun: "habit", suffix: "/yr" },
};

const FREQ_OPTIONS = [
  { id: "daily", label: "Daily", emoji: "☕" },
  { id: "monthly", label: "Monthly", emoji: "🗓" },
  { id: "annual", label: "Annual", emoji: "📅" },
];

export default function App({ user, onSignOut }) {
  const [amount, setAmount] = useState("");
  const [age, setAge] = useState(33);
  const [target, setTarget] = useState(65);
  const [rate, setRate] = useState(5);
  const [frequency, setFrequency] = useState("once");

  const [saveExpanded, setSaveExpanded] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [savedFlash, setSavedFlash] = useState(false);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    try {
      const res = await fetch("/api/data/read/items", {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      const loaded = Array.isArray(data)
        ? data
        : data.records || data.data || [];
      loaded.sort((a, b) => b.id - a.id);
      setItems(loaded);
    } catch (e) {
      console.error("Failed to load items:", e);
      setItems([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const years = target - age;
  const results = useMemo(
    () => computeResult({ amount, frequency, rate, years }),
    [amount, frequency, rate, years]
  );
  const valid = results !== null;
  const pct = valid ? Math.min(((results.multiplier - 1) / 9) * 100, 100) : 0;

  const inputNote = useMemo(() => {
    if (frequency === "once" || !(parseFloat(amount) > 0)) return null;
    const base = parseFloat(amount);
    if (frequency === "daily")
      return `$${fmt(base)} × 365 = $${fmt(base * 365)}/yr invested`;
    if (frequency === "monthly")
      return `$${fmt(base)} × 12 = $${fmt(base * 12)}/yr invested`;
    return `$${fmt(base)}/yr invested`;
  }, [amount, frequency]);

  async function saveItem() {
    if (!results) return;
    if (!saveName.trim()) return;
    try {
      const res = await fetch("/api/data/create/items", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: saveName.trim(),
          frequency,
          period_amount: parseFloat(amount),
          age_at_save: age,
          target_age: target,
          rate,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      await loadItems();
    } catch (e) {
      console.error("Failed to save:", e);
    }
    setSaveName("");
    setSaveExpanded(false);
    setAmount("");
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  }

  async function deleteItem(id) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    try {
      await fetch(`/api/data/delete/items/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
    } catch (e) {
      console.warn("Delete failed:", e);
    }
  }

  function readItem(it) {
    const yrs = it.target_age - it.age_at_save;
    const calc = computeResult({
      amount: String(it.period_amount),
      frequency: it.frequency,
      rate: it.rate,
      years: yrs,
    });
    return {
      ...it,
      _freq: it.frequency,
      _periodAmount: it.period_amount,
      _years: yrs,
      _fv: calc ? calc.fv : 0,
      _invested: calc ? calc.totalInvested : 0,
    };
  }

  const normalizedItems = useMemo(() => items.map(readItem), [items]);

  const totals = useMemo(() => {
    let totalFV = 0;
    let totalInvested = 0;
    for (const it of normalizedItems) {
      totalFV += it._fv;
      totalInvested += it._invested;
    }
    return { totalFV, totalInvested };
  }, [normalizedItems]);

  function toggleFrequency(f) {
    setFrequency((cur) => (cur === f ? "once" : f));
  }

  const noun = FREQ_LABELS[frequency].noun;

  return (
    <div style={styles.shell}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Instrument+Serif:ital@0;1&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0b0d; }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        @media (max-width: 480px) {
          .settings-row {
            flex-wrap: wrap !important;
          }
          .settings-row > div:nth-child(1),
          .settings-row > div:nth-child(2) {
            flex: 1 1 45% !important;
          }
          .settings-row > div:nth-child(3) {
            flex: 1 1 100% !important;
          }
        }
      `}</style>

      <div style={styles.container}>
        {/* Header */}
        <div style={styles.header}>
          <h1 style={styles.title}>The Real Cost</h1>
          <p style={styles.subtitle}>What your money could become</p>
          {user && (
            <div style={styles.userBar}>
              <span style={styles.userName}>
                {user.name || user.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                style={styles.signOutBtn}
              >
                Sign out
              </button>
            </div>
          )}
        </div>

        {/* Calculator Card */}
        <div style={styles.inputCard}>
          <label style={styles.inputLabel}>
            {frequency === "once"
              ? "Purchase amount"
              : `Amount${FREQ_LABELS[frequency].suffix}`}
          </label>
          <div style={styles.amountRow}>
            <span style={styles.dollarSign}>$</span>
            <input
              type="number"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={styles.amountInput}
              autoFocus
            />
          </div>
          {inputNote && <p style={styles.dailyNote}>{inputNote}</p>}
          <div style={styles.freqRow}>
            {FREQ_OPTIONS.map((opt) => {
              const active = frequency === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleFrequency(opt.id)}
                  style={{
                    ...styles.freqPill,
                    background: active
                      ? "rgba(108,200,149,0.15)"
                      : "rgba(255,255,255,0.04)",
                    borderColor: active
                      ? "rgba(108,200,149,0.4)"
                      : "rgba(255,255,255,0.08)",
                    color: active ? "#6cc895" : "#706b64",
                  }}
                >
                  <span style={{ fontSize: 13 }}>{opt.emoji}</span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings */}
        <div className="settings-row" style={styles.settingsRow}>
          <SettingField
            label="Your age"
            value={age}
            onChange={setAge}
            min={18}
            max={target - 1}
            suffix=""
          />
          <SettingField
            label="Retire at"
            value={target}
            onChange={setTarget}
            min={age + 1}
            max={80}
            suffix=""
          />
          <SettingField
            label="Return %"
            value={rate}
            onChange={setRate}
            min={1}
            max={15}
            suffix="%"
            step={0.5}
          />
        </div>

        {/* Result */}
        {valid ? (
          <div style={styles.resultCard}>
            <p style={styles.resultLabel}>The real cost of this {noun}</p>
            <div style={styles.futureValue}>
              <span style={styles.fvDollar}>$</span>
              <span style={styles.fvNumber}>{fmt(results.fv)}</span>
            </div>
            {frequency === "once" ? (
              <p style={styles.resultSub}>
                That&apos;s{" "}
                <strong style={styles.green}>
                  {results.multiplier.toFixed(2)}&times;
                </strong>{" "}
                your money in{" "}
                <strong style={{ color: "#e8e4df" }}>{years} years</strong>
              </p>
            ) : (
              <p style={styles.resultSub}>
                <strong style={styles.green}>
                  ${fmtCompact(results.totalInvested)}
                </strong>{" "}
                invested &middot;{" "}
                <strong style={styles.green}>
                  {results.multiplier.toFixed(2)}&times;
                </strong>{" "}
                over{" "}
                <strong style={{ color: "#e8e4df" }}>{years} years</strong>
              </p>
            )}
            <div style={styles.barTrack}>
              <div style={{ ...styles.barFill, width: `${pct}%` }}>
                <div style={styles.barGlow} />
              </div>
            </div>

            {!saveExpanded ? (
              <button
                type="button"
                onClick={() => setSaveExpanded(true)}
                style={styles.savePill}
              >
                <span>+</span>
                <span>Save to profile</span>
              </button>
            ) : (
              <div style={styles.saveExpanded}>
                <input
                  type="text"
                  placeholder="Name this purchase..."
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && saveName.trim()) {
                      e.preventDefault();
                      saveItem();
                    }
                  }}
                  style={styles.saveInput}
                  enterKeyHint="done"
                  maxLength={60}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (saveName.trim()) saveItem();
                  }}
                  style={{
                    ...styles.saveConfirm,
                    minHeight: 44,
                    width: 48,
                    opacity: saveName.trim() ? 1 : 0.3,
                    cursor: saveName.trim() ? "pointer" : "not-allowed",
                  }}
                >
                  &#10003;
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSaveExpanded(false);
                    setSaveName("");
                  }}
                  style={{ ...styles.saveCancel, minHeight: 44, width: 48 }}
                >
                  &times;
                </button>
              </div>
            )}
            {savedFlash && <p style={styles.flashMsg}>&#10003; Added to profile</p>}
          </div>
        ) : years <= 0 ? (
          <div style={styles.errorCard}>
            <p style={styles.errorText}>
              Your age must be less than your target retirement age.
            </p>
          </div>
        ) : (
          <div style={styles.emptyCard}>
            <p style={styles.emptyText}>
              Enter an amount to see what it could become.
            </p>
          </div>
        )}

        {/* Investment Profile */}
        <div style={styles.profileSection}>
          <div style={styles.profileHeader}>
            <h2 style={styles.profileTitle}>Investment Profile</h2>
            <span style={styles.profileCount}>
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div style={styles.grandTotalCard}>
            <p style={styles.grandTotalLabel}>Total projected at retirement</p>
            <div style={styles.futureValue}>
              <span style={styles.fvDollar}>$</span>
              <span style={styles.grandTotalNumber}>
                {fmt(totals.totalFV)}
              </span>
            </div>
            <div style={styles.grandTotalDivider} />
            <p style={styles.grandTotalSub}>
              from{" "}
              <strong style={{ color: "#e8e4df" }}>
                ${fmt(totals.totalInvested)}
              </strong>{" "}
              invested
            </p>
          </div>

          {loading ? (
            <div style={styles.emptyCard}>
              <p style={styles.emptyText}>Loading...</p>
            </div>
          ) : normalizedItems.length === 0 ? (
            <div style={styles.emptyCard}>
              <p style={styles.emptyText}>
                No items saved yet. Calculate above and add your first.
              </p>
            </div>
          ) : (
            <div style={styles.itemList}>
              {normalizedItems.map((it) => {
                const opt = FREQ_OPTIONS.find((o) => o.id === it._freq);
                const suffix = FREQ_LABELS[it._freq].suffix;
                return (
                  <div key={it.id} style={styles.itemRow}>
                    <div style={styles.itemMain}>
                      <div style={styles.itemNameRow}>
                        {opt && (
                          <span style={styles.itemBadge}>{opt.emoji}</span>
                        )}
                        <span style={styles.itemName}>{it.name}</span>
                      </div>
                      <div style={styles.itemMeta}>
                        <span>
                          ${fmtCompact(it._periodAmount)}
                          {suffix}
                        </span>
                        <span style={styles.dot}>&middot;</span>
                        <span>age {it.age_at_save}</span>
                        <span style={styles.dot}>&middot;</span>
                        <span>
                          {it._years}yr @ {it.rate}%
                        </span>
                      </div>
                    </div>
                    <div style={styles.itemRight}>
                      <span style={styles.itemFV}>
                        ${fmtCompact(it._fv)}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteItem(it.id)}
                        style={styles.deleteBtn}
                        aria-label={`Delete ${it.name}`}
                      >
                        &times;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p style={styles.footer}>
          Recurring habits use end-of-year annuity math &middot; Each
          item&apos;s projection is frozen at save time
        </p>
      </div>
    </div>
  );
}

function SettingField({ label, value, onChange, min, max, suffix, step = 1 }) {
  return (
    <div style={styles.settingField}>
      <label style={styles.settingLabel}>{label}</label>
      <div style={styles.settingInputWrap}>
        <button
          type="button"
          style={styles.stepper}
          onClick={() =>
            onChange(Math.max(min, Number((value - step).toFixed(1))))
          }
          aria-label={`Decrease ${label}`}
        >
          &minus;
        </button>
        <span style={styles.settingValue}>
          {suffix === "%" ? value.toFixed(1) + "%" : value}
        </span>
        <button
          type="button"
          style={styles.stepper}
          onClick={() =>
            onChange(Math.min(max, Number((value + step).toFixed(1))))
          }
          aria-label={`Increase ${label}`}
        >
          +
        </button>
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
    maxWidth: 900,
    display: "flex",
    flexDirection: "column",
    gap: 20,
  },
  header: {
    textAlign: "center",
    padding: "12px 0 4px",
  },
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
  userBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 12,
  },
  userName: {
    fontSize: 12,
    color: "#706b64",
  },
  signOutBtn: {
    background: "none",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 6,
    color: "#706b64",
    fontSize: 11,
    padding: "4px 10px",
    cursor: "pointer",
    fontFamily: "'DM Mono', monospace",
  },
  inputCard: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 16,
    padding: "20px 20px 16px",
  },
  inputLabel: {
    fontSize: 11,
    color: "#706b64",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    display: "block",
    marginBottom: 12,
  },
  amountRow: { display: "flex", alignItems: "baseline", gap: 4 },
  dollarSign: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 36,
    color: "#504b45",
  },
  amountInput: {
    background: "transparent",
    border: "none",
    outline: "none",
    fontFamily: "'Instrument Serif', serif",
    fontSize: 48,
    color: "#e8e4df",
    width: "100%",
    lineHeight: 1.1,
  },
  dailyNote: { fontSize: 12, color: "#706b64", marginTop: 10 },
  freqRow: { display: "flex", gap: 6, marginTop: 14 },
  freqPill: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "8px 6px",
    borderRadius: 10,
    border: "1px solid",
    cursor: "pointer",
    fontSize: 12,
    letterSpacing: "0.02em",
    fontFamily: "'DM Mono', monospace",
    transition: "all 0.2s",
  },
  settingsRow: { display: "flex", flexWrap: "wrap", gap: 8 },
  settingField: {
    flex: "1 1 0%",
    minWidth: 120,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 12,
    padding: "12px 8px 10px",
    textAlign: "center",
  },
  settingLabel: {
    fontSize: 10,
    color: "#706b64",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    display: "block",
    marginBottom: 8,
  },
  settingInputWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  stepper: {
    width: 28,
    height: 28,
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.04)",
    color: "#706b64",
    fontSize: 16,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'DM Mono', monospace",
    lineHeight: 1,
  },
  settingValue: {
    fontSize: 16,
    fontWeight: 500,
    color: "#e8e4df",
    minWidth: 36,
    textAlign: "center",
  },
  resultCard: {
    background:
      "linear-gradient(170deg, rgba(108,200,149,0.06) 0%, rgba(108,200,149,0.02) 100%)",
    border: "1px solid rgba(108,200,149,0.12)",
    borderRadius: 16,
    padding: "24px 20px 20px",
  },
  resultLabel: {
    fontSize: 11,
    color: "#706b64",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    marginBottom: 12,
  },
  futureValue: {
    display: "flex",
    alignItems: "baseline",
    gap: 4,
    marginBottom: 8,
  },
  fvDollar: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 28,
    color: green,
    opacity: 0.7,
  },
  fvNumber: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 44,
    color: green,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    wordBreak: "break-all",
  },
  resultSub: { fontSize: 13, color: "#706b64", lineHeight: 1.5 },
  green: { color: green },
  barTrack: {
    height: 4,
    background: "rgba(255,255,255,0.06)",
    borderRadius: 2,
    marginTop: 16,
    marginBottom: 16,
    overflow: "hidden",
    position: "relative",
  },
  barFill: {
    height: "100%",
    background: `linear-gradient(90deg, ${green}44, ${green})`,
    borderRadius: 2,
    transition: "width 0.4s ease",
    position: "relative",
  },
  barGlow: {
    position: "absolute",
    right: 0,
    top: -2,
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: green,
    boxShadow: `0 0 12px ${green}88`,
  },
  savePill: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: "10px 14px",
    borderRadius: 10,
    border: `1px solid ${green}55`,
    background: `${green}11`,
    color: green,
    cursor: "pointer",
    fontSize: 12,
    letterSpacing: "0.02em",
    fontFamily: "'DM Mono', monospace",
    transition: "all 0.2s",
  },
  saveExpanded: { display: "flex", gap: 6, alignItems: "stretch" },
  saveInput: {
    flex: 1,
    padding: "10px 14px",
    borderRadius: 10,
    border: `1px solid ${green}55`,
    background: `${green}11`,
    color: "#e8e4df",
    fontSize: 13,
    fontFamily: "'DM Mono', monospace",
    outline: "none",
    minWidth: 0,
  },
  saveConfirm: {
    width: 40,
    borderRadius: 10,
    border: `1px solid ${green}`,
    background: green,
    color: "#0a0b0d",
    fontSize: 18,
    fontWeight: 700,
    transition: "all 0.2s",
    flexShrink: 0,
  },
  saveCancel: {
    width: 40,
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.04)",
    color: "#706b64",
    fontSize: 20,
    cursor: "pointer",
    flexShrink: 0,
  },
  flashMsg: {
    fontSize: 12,
    color: green,
    textAlign: "center",
    marginTop: 12,
    letterSpacing: "0.04em",
  },
  errorCard: {
    background: "rgba(200,108,108,0.06)",
    border: "1px solid rgba(200,108,108,0.15)",
    borderRadius: 16,
    padding: 20,
  },
  errorText: { fontSize: 13, color: "#c87070", textAlign: "center" },
  emptyCard: {
    background: "rgba(255,255,255,0.02)",
    border: "1px dashed rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: "32px 20px",
    textAlign: "center",
  },
  emptyText: { fontSize: 13, color: "#504b45", fontStyle: "italic" },
  profileSection: {
    marginTop: 24,
    paddingTop: 24,
    borderTop: "1px solid rgba(255,255,255,0.06)",
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  profileHeader: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  profileTitle: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 24,
    fontWeight: 400,
    color: "#e8e4df",
    letterSpacing: "-0.01em",
  },
  profileCount: {
    fontSize: 11,
    color: "#504b45",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  grandTotalCard: {
    background:
      "linear-gradient(170deg, rgba(108,200,149,0.1) 0%, rgba(108,200,149,0.03) 100%)",
    border: "1px solid rgba(108,200,149,0.18)",
    borderRadius: 16,
    padding: "24px 20px",
  },
  grandTotalLabel: {
    fontSize: 11,
    color: "#706b64",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    marginBottom: 14,
  },
  grandTotalNumber: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 52,
    color: green,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    wordBreak: "break-all",
  },
  grandTotalDivider: {
    height: 1,
    background: "rgba(255,255,255,0.06)",
    margin: "14px 0 10px",
  },
  grandTotalSub: { fontSize: 12, color: "#706b64" },
  itemList: { display: "flex", flexDirection: "column", gap: 8 },
  itemRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: "14px 14px",
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 12,
  },
  itemMain: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  itemNameRow: { display: "flex", alignItems: "center", gap: 6 },
  itemBadge: { fontSize: 12 },
  itemName: {
    fontSize: 14,
    color: "#e8e4df",
    fontWeight: 500,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  itemMeta: {
    fontSize: 11,
    color: "#706b64",
    display: "flex",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  dot: { color: "#3a3733" },
  itemRight: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  itemFV: {
    fontFamily: "'Instrument Serif', serif",
    fontSize: 20,
    color: green,
    letterSpacing: "-0.01em",
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    border: "none",
    background: "transparent",
    color: "#504b45",
    fontSize: 20,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1,
    flexShrink: 0,
  },
  footer: {
    fontSize: 10,
    color: "#3a3733",
    textAlign: "center",
    lineHeight: 1.5,
    marginTop: 8,
  },
};
