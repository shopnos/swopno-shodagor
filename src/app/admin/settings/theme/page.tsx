"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type PresetId = "siyabah_classic" | "emerald_royal" | "desert_gold" | "rose_elegance" | "custom";
type ButtonRadius = "rounded" | "pill" | "square";
type FontFamily = "bengali_sans" | "modern_sans" | "classic_serif";

type ThemeSettings = {
  presetId: PresetId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  buttonBgColor: string;
  buttonTextColor: string;
  buttonRadius: ButtonRadius;
  fontFamily: FontFamily;
};

const PRESETS: Array<{ id: Exclude<PresetId, "custom">; name: string; desc: string; theme: ThemeSettings }> = [
  {
    id: "siyabah_classic",
    name: "সিয়াবাহ ক্লাসিক",
    desc: "ডিফল্ট বোটানিক্যাল গ্রিন ও সোনালি অ্যাকসেন্ট।",
    theme: {
      presetId: "siyabah_classic",
      primaryColor: "#06452f",
      secondaryColor: "#0b6844",
      accentColor: "#d9ad45",
      backgroundColor: "#fbf7ef",
      buttonBgColor: "#06452f",
      buttonTextColor: "#ffffff",
      buttonRadius: "rounded",
      fontFamily: "bengali_sans",
    },
  },
  {
    id: "emerald_royal",
    name: "এমারেল্ড রয়্যাল",
    desc: "গভীর পান্না সবুজ ও রাজকীয় সোনালি টোন।",
    theme: {
      presetId: "emerald_royal",
      primaryColor: "#044e3b",
      secondaryColor: "#0d7a5f",
      accentColor: "#e0b341",
      backgroundColor: "#f3faf7",
      buttonBgColor: "#044e3b",
      buttonTextColor: "#ffffff",
      buttonRadius: "pill",
      fontFamily: "classic_serif",
    },
  },
  {
    id: "desert_gold",
    name: "ডেজার্ট গোল্ড",
    desc: "উষ্ণ বাদামি, বালি ও গাঢ় সোনালি থিম।",
    theme: {
      presetId: "desert_gold",
      primaryColor: "#6e4c1e",
      secondaryColor: "#8f6528",
      accentColor: "#c8942a",
      backgroundColor: "#fcf8f0",
      buttonBgColor: "#6e4c1e",
      buttonTextColor: "#ffffff",
      buttonRadius: "square",
      fontFamily: "classic_serif",
    },
  },
  {
    id: "rose_elegance",
    name: "রোজ এলিগ্যান্স",
    desc: "নরম গোলাপি ও গভীর প্লাম রঙের মার্জিত থিম।",
    theme: {
      presetId: "rose_elegance",
      primaryColor: "#7a2e46",
      secondaryColor: "#a24361",
      accentColor: "#d89a56",
      backgroundColor: "#fcf4f6",
      buttonBgColor: "#7a2e46",
      buttonTextColor: "#ffffff",
      buttonRadius: "pill",
      fontFamily: "modern_sans",
    },
  },
];

const DEFAULT_THEME = PRESETS[0].theme;
const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

const COLOR_FIELDS: Array<{ key: keyof Pick<ThemeSettings, "primaryColor" | "secondaryColor" | "accentColor" | "backgroundColor" | "buttonBgColor" | "buttonTextColor">; label: string }> = [
  { key: "primaryColor", label: "Primary কালার" },
  { key: "secondaryColor", label: "Secondary কালার" },
  { key: "accentColor", label: "Accent / Gold কালার" },
  { key: "backgroundColor", label: "Background কালার" },
  { key: "buttonBgColor", label: "Button BG কালার" },
  { key: "buttonTextColor", label: "Button Text কালার" },
];

const RADIUS_OPTIONS: Array<{ value: ButtonRadius; label: string }> = [
  { value: "rounded", label: "গোলাকার" },
  { value: "pill", label: "পিল" },
  { value: "square", label: "চৌকো" },
];

const FONT_OPTIONS: Array<{ value: FontFamily; label: string; css: string }> = [
  { value: "bengali_sans", label: "বাংলা স্যান্স", css: '"Noto Sans Bengali", "Hind Siliguri", sans-serif' },
  { value: "modern_sans", label: "মডার্ন স্যান্স", css: 'system-ui, Arial, sans-serif' },
  { value: "classic_serif", label: "ক্লাসিক সেরিফ", css: 'Georgia, "Noto Serif Bengali", serif' },
];

function getRadiusCss(r: ButtonRadius) {
  return r === "pill" ? "9999px" : r === "square" ? "2px" : "8px";
}

function validateTheme(raw: unknown): { ok: true; data: ThemeSettings } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "সঠিক JSON ফাইল নয়।" };
  const obj = raw as Record<string, unknown>;
  const colors = COLOR_FIELDS.map((f) => [f.key, typeof obj[f.key] === "string" ? (obj[f.key] as string).trim() : ""] as const);
  for (const [k, v] of colors) {
    if (!HEX_REGEX.test(v)) return { ok: false, error: `${k} অবশ্যই বৈধ হেক্স কালার (#RRGGBB) হতে হবে।` };
  }
  const presetId = typeof obj.presetId === "string" ? obj.presetId : "custom";
  if (!["siyabah_classic", "emerald_royal", "desert_gold", "rose_elegance", "custom"].includes(presetId)) {
    return { ok: false, error: "অবৈধ presetId।" };
  }
  const buttonRadius = typeof obj.buttonRadius === "string" ? obj.buttonRadius : "rounded";
  if (!["rounded", "pill", "square"].includes(buttonRadius)) {
    return { ok: false, error: "অবৈধ buttonRadius।" };
  }
  const fontFamily = typeof obj.fontFamily === "string" ? obj.fontFamily : "bengali_sans";
  if (!["bengali_sans", "modern_sans", "classic_serif"].includes(fontFamily)) {
    return { ok: false, error: "অবৈধ fontFamily।" };
  }
  return {
    ok: true,
    data: {
      presetId: presetId as PresetId,
      primaryColor: String(obj.primaryColor).toLowerCase(),
      secondaryColor: String(obj.secondaryColor).toLowerCase(),
      accentColor: String(obj.accentColor).toLowerCase(),
      backgroundColor: String(obj.backgroundColor).toLowerCase(),
      buttonBgColor: String(obj.buttonBgColor).toLowerCase(),
      buttonTextColor: String(obj.buttonTextColor).toLowerCase(),
      buttonRadius: buttonRadius as ButtonRadius,
      fontFamily: fontFamily as FontFamily,
    },
  };
}

export default function ThemeSettingsPage() {
  const { user, loading } = useAuth();
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const apiCall = useCallback(async (method = "GET", body?: unknown) => {
    if (!auth?.currentUser) throw new Error("আবার Admin account দিয়ে লগইন করুন।");
    const token = await auth.currentUser.getIdToken();
    const res = await fetch("/api/admin/settings/theme", {
      method,
      headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; theme?: ThemeSettings; settings?: ThemeSettings };
    if (!res.ok) throw new Error(data.error || "অনুরোধ ব্যর্থ হয়েছে।");
    return data;
  }, []);

  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let active = true;
    apiCall("GET")
      .then((d) => {
        if (active && (d.theme || d.settings)) setTheme({ ...DEFAULT_THEME, ...(d.theme || d.settings) });
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : "থিম লোড করা যায়নি।"));
    return () => { active = false; };
  }, [apiCall, loading, user]);

  const handleSave = async () => {
    setError("");
    setMessage("");
    const check = validateTheme(theme);
    if (!check.ok) return setError(check.error);
    setBusy(true);
    try {
      await apiCall("PUT", check.data);
      setTheme(check.data);
      setMessage("থিম সেটিংস সফলভাবে সংরক্ষিত হয়েছে।");
    } catch (e) {
      setError(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "theme.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    setError("");
    setMessage("");
    try {
      const text = await file.text();
      const check = validateTheme(JSON.parse(text));
      if (!check.ok) return setError(check.error);
      setTheme(check.data);
      setMessage("theme.json ইমপোর্ট হয়েছে। সংরক্ষণ করতে Save বাটনে ক্লিক করুন।");
    } catch {
      setError("theme.json ফাইলটি পড়া যায়নি। সঠিক JSON দিন।");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  if (loading) return <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)]">লোড হচ্ছে...</main>;
  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">শুধু Super Admin ও Manager থিম সেটিংস পরিবর্তন করতে পারবেন।</p>
        </div>
      </main>
    );
  }

  const radiusCss = getRadiusCss(theme.buttonRadius);
  const fontCss = FONT_OPTIONS.find((f) => f.value === theme.fontFamily)?.css || FONT_OPTIONS[0].css;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--green)]">থিম, রঙ ও বাটন স্টাইল</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">প্রিসেট নির্বাচন, কাস্টম কালার, বাটনের ধরন এবং theme.json ইমপোর্ট/এক্সপোর্ট করুন।</p>
        </div>
        <Link href="/admin/settings" className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)]">
          ← স্টোর সেটিংস
        </Link>
      </div>

      {error ? <div className="mb-4 rounded-lg border border-[#f2c6c2] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]">{error}</div> : null}
      {message ? <div className="mb-4 rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-3 text-sm text-[#065f46]">{message}</div> : null}

      <section className="mb-6 rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-[var(--ink)]">থিম প্রিসেট</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PRESETS.map((p) => {
            const active = theme.presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => { setTheme(p.theme); setMessage(""); setError(""); }}
                className={`rounded-xl border p-4 text-left transition ${active ? "border-[var(--green)] ring-2 ring-[var(--green)]/20" : "border-[var(--line)]"}`}
              >
                <div className="mb-2 flex gap-1.5">
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: p.theme.primaryColor }} />
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: p.theme.secondaryColor }} />
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: p.theme.accentColor }} />
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: p.theme.backgroundColor }} />
                </div>
                <div className="text-sm font-bold text-[var(--ink)]">{p.name}</div>
                <p className="mt-1 text-xs text-[var(--muted)]">{p.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-[var(--ink)]">কাস্টম কালার, বাটন ও ফন্ট</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_FIELDS.map((f) => (
            <label key={f.key} className="block text-xs font-semibold text-[var(--ink)]">
              <span className="mb-1.5 block">{f.label}</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={HEX_REGEX.test(theme[f.key]) ? theme[f.key] : "#000000"}
                  onChange={(e) => setTheme((prev) => ({ ...prev, presetId: "custom", [f.key]: e.target.value }))}
                  className="h-10 w-12 cursor-pointer rounded border border-[var(--line)] p-0.5"
                />
                <input
                  type="text"
                  value={theme[f.key]}
                  onChange={(e) => setTheme((prev) => ({ ...prev, presetId: "custom", [f.key]: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono"
                />
              </div>
            </label>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">বাটনের ধরন</span>
            <div className="flex gap-2">
              {RADIUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme((prev) => ({ ...prev, buttonRadius: opt.value }))}
                  className={`rounded-lg border px-4 py-2 text-xs font-bold ${theme.buttonRadius === opt.value ? "border-[var(--green)] bg-[var(--cream)] text-[var(--green)]" : "border-[var(--line)] bg-white text-[var(--muted)]"}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block text-xs font-semibold text-[var(--ink)]">
            <span className="mb-1.5 block">ফন্ট স্টাইল</span>
            <select
              value={theme.fontFamily}
              onChange={(e) => setTheme((prev) => ({ ...prev, fontFamily: e.target.value as FontFamily }))}
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button variant="primary" disabled={busy} onClick={handleSave}>
            {busy ? "সংরক্ষণ হচ্ছে..." : "থিম সংরক্ষণ করুন"}
          </Button>
          <button type="button" onClick={handleDownload} className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-bold text-[var(--green)]">
            theme.json ডাউনলোড
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-bold text-[var(--green)]">
            theme.json আপলোড / ইমপোর্ট
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => handleImport(e.target.files?.[0])} />
        </div>
      </section>

      <section className="rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-[var(--ink)]">লাইভ স্টোরফ্রন্ট প্রিভিউ</h2>
        <div className="overflow-hidden rounded-xl border border-black/10" style={{ background: theme.backgroundColor, fontFamily: fontCss }}>
          <div className="flex items-center justify-between px-5 py-3 text-white" style={{ background: theme.primaryColor }}>
            <strong className="text-sm">সিয়াবাহ ইয়াসমিন</strong>
            <span className="rounded-full px-3 py-0.5 text-[11px] font-bold text-black" style={{ background: theme.accentColor }}>নতুন কালেকশন</span>
          </div>
          <div className="p-5">
            <h3 className="text-lg font-bold" style={{ color: theme.primaryColor }}>প্রিমিয়াম অর্গানিক ও লাইফস্টাইল কালেকশন</h3>
            <p className="mt-1 text-xs" style={{ color: theme.secondaryColor }}>আপনার নির্বাচিত রঙ, বাটন স্টাইল ও ফন্ট এখানে সাথে সাথে প্রতিফলিত হচ্ছে।</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="px-5 py-2.5 text-xs font-bold" style={{ background: theme.buttonBgColor, color: theme.buttonTextColor, borderRadius: radiusCss }}>
                এখনই অর্ডার করুন
              </button>
              <button type="button" className="px-5 py-2.5 text-xs font-bold text-black" style={{ background: theme.accentColor, borderRadius: radiusCss }}>
                কালেকশন দেখুন
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
