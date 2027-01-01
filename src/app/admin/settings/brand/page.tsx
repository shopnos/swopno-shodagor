"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { uploadProductMedia } from "@/lib/media/imagekit-upload";

type Settings = {
  storeNameBn: string;
  storeNameEn: string;
  shortName: string;
  tagline: string;
  description: string;
  mainLogoUrl: string;
  compactLogoUrl: string;
  faviconUrl: string;
  socialImageUrl: string;
  colors: { primary: string; secondary: string; background: string; text: string; accent: string };
  browserTitle: string;
  metaDescription: string;
  footerDescription: string;
  copyrightText: string;
};

const blank: Settings = {
  storeNameBn: "", storeNameEn: "", shortName: "", tagline: "", description: "",
  mainLogoUrl: "", compactLogoUrl: "", faviconUrl: "", socialImageUrl: "",
  colors: { primary: "#06452f", secondary: "#d9ad45", background: "#f6f4eb", text: "#172c27", accent: "#0b6844" },
  browserTitle: "", metaDescription: "", footerDescription: "", copyrightText: "",
};

export default function BrandSettingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [settings, setSettings] = useState<Settings>(blank);
  const [published, setPublished] = useState<Settings | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [versions, setVersions] = useState<Array<{ version: number; publishedAt?: string | null }>>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const request = useCallback(async (url: string, method = "GET", body?: unknown) => {
    if (!auth?.currentUser) throw new Error("আবার Admin account দিয়ে লগইন করুন।");
    const token = await auth.currentUser.getIdToken();
    const response = await fetch(url, {
      method,
      headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    });
    const data = await response.json().catch(() => ({})) as { error?: string; details?: string[]; settings?: Settings; published?: Settings | null; hasDraft?: boolean; versions?: Array<{ version: number; publishedAt?: string | null }>; message?: string; version?: number };
    if (!response.ok) throw new Error([data.error, ...(data.details ?? [])].filter(Boolean).join(" "));
    return data;
  }, []);

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const data = await request("/api/admin/settings/storefront");
      setSettings({ ...blank, ...(data.settings ?? {}), colors: { ...blank.colors, ...(data.settings?.colors ?? {}) } });
      setPublished(data.published ?? null);
      setHasDraft(data.hasDraft === true);
      setVersions(data.versions ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "সেটিংস লোড হয়নি।");
    } finally { setBusy(false); }
  }, [request]);

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);
  useEffect(() => { if (!loading && user && (user.role === "super_admin" || user.role === "manager")) void Promise.resolve().then(load); }, [loading, user, load]);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }
  function updateColor(key: keyof Settings["colors"], value: string) {
    setSettings((current) => ({ ...current, colors: { ...current.colors, [key]: value } }));
  }

  async function upload(field: "mainLogoUrl" | "compactLogoUrl" | "faviconUrl" | "socialImageUrl", file?: File) {
    if (!file) return;
    setUploading(field); setError(""); setMessage("");
    try { update(field, await uploadProductMedia(file, "brand-assets")); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "ছবি আপলোড হয়নি।"); }
    finally { setUploading(""); }
  }

  async function saveDraft() {
    setBusy(true); setError(""); setMessage("");
    try {
      const data = await request("/api/admin/settings/storefront", "PUT", settings);
      setSettings({ ...blank, ...(data.settings ?? settings) });
      setHasDraft(true);
      setMessage("Draft সংরক্ষিত হয়েছে। এখনো পাবলিক সাইটে প্রকাশ হয়নি।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Draft সংরক্ষণ হয়নি।"); }
    finally { setBusy(false); }
  }

  async function restoreVersion(version: number) {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await request("/api/admin/settings/storefront/revert", "POST", { version });
      setSettings({ ...blank, ...(result.settings ?? {}) });
      setHasDraft(true);
      setMessage("সংস্করণ " + version + " Draft-এ আনা হয়েছে। পরিবর্তন প্রকাশ করতে Publish করুন।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "সংস্করণ ফিরিয়ে আনা যায়নি।"); }
    finally { setBusy(false); }
  }

  async function publish() {
    setBusy(true); setError(""); setMessage("");
    try {
      await request("/api/admin/settings/storefront", "PUT", settings);
      const result = await request("/api/admin/settings/storefront", "POST");
      setPublished(result.settings ?? settings);
      setHasDraft(true);
      setMessage("ব্র্যান্ড সেটিংস প্রকাশ হয়েছে। সংস্করণ: " + result.version);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "প্রকাশ করা যায়নি।"); }
    finally { setBusy(false); }
  }

  if (loading || !user) return <main className="p-6">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  if (user.role !== "super_admin" && user.role !== "manager") return <main className="p-6">এই সেটিংস পরিবর্তনের অনুমতি নেই।</main>;

  const textField = (label: string, key: keyof Settings, placeholder = "", multiline = false) => (
    <label className="grid gap-2 text-sm font-semibold" key={key}>{label}
      {multiline ? <textarea rows={4} value={String(settings[key])} onChange={(e) => update(key, e.target.value as Settings[typeof key])} placeholder={placeholder} className="w-full min-w-0 rounded-lg border border-[#d8dfd8] p-3 font-normal" />
        : <input value={String(settings[key])} onChange={(e) => update(key, e.target.value as Settings[typeof key])} placeholder={placeholder} className="w-full min-w-0 rounded-lg border border-[#d8dfd8] p-3 font-normal" />}
    </label>
  );

  const assetField = (label: string, key: "mainLogoUrl" | "compactLogoUrl" | "faviconUrl" | "socialImageUrl", accept = "image/*") => (
    <div className="grid min-w-0 gap-2 rounded-xl border border-[#e3e8e2] p-3" key={key}>
      <label className="text-sm font-semibold">{label}</label>
      {settings[key] && <img src={settings[key]} alt={label + " preview"} className="max-h-28 max-w-48 rounded-lg object-contain" />}
      <input type="file" accept={accept} disabled={!!uploading || busy} className="w-full max-w-full min-w-0" onChange={(e) => { void upload(key, e.target.files?.[0]); e.currentTarget.value = ""; }} />
      {uploading === key && <span className="text-xs text-[#0b6844]">আপলোড হচ্ছে...</span>}
      <input value={settings[key]} onChange={(e) => update(key, e.target.value)} placeholder="ImageKit HTTPS URL" className="w-full min-w-0 rounded-lg border border-[#d8dfd8] p-2 text-xs font-normal" />
    </div>
  );

  const colors = [
    ["primary", "Primary Color"], ["secondary", "Secondary Color"], ["background", "Background Color"],
    ["text", "Text Color"], ["accent", "Accent Color"],
  ] as const;

  return (
    <main className="min-h-screen bg-[#f7f5ef] p-4 text-[#172c27] sm:p-7">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b6844]">← ড্যাশবোর্ড</Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="text-2xl font-bold">ব্র্যান্ড আইডেন্টিটি ও স্টোর ইনফরমেশন</h1><p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>লোগো, স্টোরের পরিচিতি, রং এবং SEO তথ্য নিয়ন্ত্রণ করুন।</p></div>
          <span className="rounded-full bg-white px-3 py-2 text-xs">{published ? "প্রকাশিত সংস্করণ: " + String((published as Settings & { publishedVersion?: number }).publishedVersion ?? "আছে") : "এখনো প্রকাশিত নয়"}</span>
        </div>

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}

        <section className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="grid min-w-0 gap-5">
            <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-lg font-bold">স্টোরের নাম ও পরিচিতি</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {textField("স্টোরের নাম (বাংলা)", "storeNameBn")}
                {textField("Store Name (English)", "storeNameEn")}
                {textField("সংক্ষিপ্ত নাম", "shortName")}
                {textField("Tagline / স্লোগান", "tagline")}
                <div className="sm:col-span-2">{textField("স্টোরের বিবরণ", "description", "নিজের স্টোর পরিচিতি লিখুন", true)}</div>
              </div>
            </section>

            <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-1 text-lg font-bold">Brand Assets</h2><p className="mb-4 text-xs" style={{ color: "var(--muted)" }}>নিজস্ব লোগো ও ছবি আপলোড করুন। কোনো ডিফল্ট বা কৃত্রিম লোগো বসানো হবে না।</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {assetField("Main Logo", "mainLogoUrl")}
                {assetField("Compact Logo", "compactLogoUrl")}
                {assetField("Favicon", "faviconUrl")}
                {assetField("Social Sharing Image", "socialImageUrl")}
              </div>
            </section>

            <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-lg font-bold">Brand Colors</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {colors.map(([key, label]) => <label className="flex items-center justify-between gap-3 rounded-lg border border-[#e3e8e2] p-3 text-sm" key={key}>{label}<span className="flex items-center gap-2"><input type="color" value={settings.colors[key]} onChange={(e) => updateColor(key, e.target.value)} className="h-9 w-12 cursor-pointer" /><input value={settings.colors[key]} onChange={(e) => updateColor(key, e.target.value)} className="w-24 rounded border p-2 text-xs" /></span></label>)}
              </div>
            </section>

            <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-lg font-bold">Browser & SEO</h2>
              <div className="grid gap-4">
                {textField("Browser Title", "browserTitle")}
                {textField("Meta Description", "metaDescription", "সার্চ ইঞ্জিনের জন্য সংক্ষিপ্ত বিবরণ", true)}
                {textField("Footer Description", "footerDescription", "ফুটারে দেখানোর সংক্ষিপ্ত পরিচিতি", true)}
                {textField("Copyright Text", "copyrightText")}
              </div>
            </section>
          </div>

          <aside className="grid content-start gap-4">
            <section className="rounded-xl bg-white p-4 shadow-sm">
              <h2 className="mb-3 font-bold">Live Preview</h2>
              <div className="overflow-hidden rounded-xl border" style={{ background: settings.colors.background, color: settings.colors.text }}>
                <div className="flex items-center gap-3 p-4" style={{ background: settings.colors.primary, color: "#fff" }}>
                  {settings.mainLogoUrl ? <img src={settings.mainLogoUrl} alt="" className="h-12 w-12 rounded-full bg-white object-contain" /> : <span className="grid h-12 w-12 place-items-center rounded-full border border-white/50 text-xs">Logo</span>}
                  <div><strong className="block text-sm">{settings.storeNameBn || settings.storeNameEn || "Store Name"}</strong><small className="text-xs opacity-80">{settings.tagline || "Tagline"}</small></div>
                </div>
                <div className="p-4"><p className="text-sm">{settings.description || "স্টোরের বিবরণ এখানে দেখা যাবে।"}</p><span className="mt-4 inline-block rounded-lg px-3 py-2 text-xs font-bold text-white" style={{ background: settings.colors.accent }}>Shop Now</span></div>
                <div className="h-2" style={{ background: settings.colors.secondary }} />
              </div>
              <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>এটি শুধু Preview। Draft সংরক্ষণ না করলে পরিবর্তনগুলো থাকবে না।</p>
            </section>
            <section className="rounded-xl bg-white p-4 shadow-sm">
              <h2 className="font-bold">প্রকাশের অবস্থা</h2>
              <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>{hasDraft ? "Draft আছে। প্রকাশিত তথ্য আলাদা থাকবে।" : "এখনো Draft সংরক্ষণ করা হয়নি।"}</p>
              <button onClick={() => void saveDraft()} disabled={busy || !!uploading} className="mt-4 w-full rounded-lg border border-[#0b6844] px-4 py-3 text-sm font-bold text-[#0b6844] disabled:opacity-50">{busy ? "অপেক্ষা করুন..." : "Save Draft"}</button>
              <button onClick={() => void publish()} disabled={busy || !!uploading} className="mt-2 w-full rounded-lg px-4 py-3 text-sm font-bold text-white disabled:opacity-50" style={{ background: settings.colors.primary }}>Publish Changes</button>
              <button onClick={() => void load()} disabled={busy || !!uploading} className="mt-2 w-full rounded-lg border px-4 py-3 text-sm font-semibold" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}>Reload Saved Data</button>
              {versions.length > 0 && <div className="mt-4 border-t pt-4"><h3 className="text-sm font-bold">Version History</h3><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>পুরোনো সংস্করণ Draft-এ ফিরিয়ে আনতে পারবেন। Publish না করা পর্যন্ত লাইভ সাইট বদলাবে না।</p><div className="mt-2 grid gap-2">{versions.map((item) => <div key={item.version} className="flex items-center justify-between gap-2 rounded-lg bg-[#f7f8f5] p-2"><span className="text-xs">Version {item.version}</span><button type="button" onClick={() => void restoreVersion(item.version)} disabled={busy || !!uploading} className="rounded border bg-white px-2 py-1 text-xs">Restore to Draft</button></div>)}</div></div>}
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
}
