"use client";

import { useEffect, useState } from "react";

export type IntegrationFlags = {
  bkashEnabled: boolean;
  smsEnabled: boolean;
  courierEnabled: boolean;
  fraudCheckerEnabled: boolean;
};

const defaults: IntegrationFlags = {
  bkashEnabled: false,
  smsEnabled: false,
  courierEnabled: false,
  fraudCheckerEnabled: false,
};

export function IntegrationSettings({ initialValue = defaults, onSave }: {
  initialValue?: IntegrationFlags;
  onSave: (value: IntegrationFlags) => Promise<void> | void;
}) {
  const [flags, setFlags] = useState(initialValue);
  const [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronize server-loaded settings when the prop changes.
  useEffect(() => setFlags(initialValue), [initialValue]);
  const items: { key: keyof IntegrationFlags; label: string; note: string }[] = [
    { key: "bkashEnabled", label: "bKash Payment", note: "ডিফল্ট OFF, COD চালু থাকবে।" },
    { key: "smsEnabled", label: "SMS Gateway", note: "Paid SMS সংযোগের জন্য।" },
    { key: "courierEnabled", label: "Courier API", note: "কুরিয়ার বুকিং ও ট্র্যাকিং সংযোগের জন্য।" },
    { key: "fraudCheckerEnabled", label: "Fraud Checker", note: "অর্ডার যাচাইয়ের বাহ্যিক সেবা।" },
  ];
  return <section className="integration-settings">
    <h1>Integration Settings</h1>
    <p>সব Paid Integration ডিফল্টভাবে বন্ধ থাকবে। API Key বা Secret এখানে Public UI-তে সংরক্ষণ করবেন না।</p>
    {items.map((item) => <label key={item.key} className="integration-toggle">
      <span><strong>{item.label}</strong><small>{item.note}</small></span>
      <input type="checkbox" checked={flags[item.key]} onChange={(event) => setFlags((current) => ({ ...current, [item.key]: event.target.checked }))} />
      <b>{flags[item.key] ? "ON" : "OFF"}</b>
    </label>)}
    <button type="button" disabled={saving} onClick={async () => { setSaving(true); try { await onSave(flags); } finally { setSaving(false); } }}>{saving ? "সংরক্ষণ হচ্ছে..." : "সেটিংস সংরক্ষণ করুন"}</button>
  </section>;
}
