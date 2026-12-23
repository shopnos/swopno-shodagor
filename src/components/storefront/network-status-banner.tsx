"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";

const OfflineSnakeGame = dynamic(
  () => import("./offline-snake-game").then((mod) => mod.OfflineSnakeGame),
  { ssr: false }
);

function subscribeNetwork(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

function getServerSnapshot(): boolean {
  return true;
}

export function NetworkStatusBanner() {
  const isOnline = useSyncExternalStore(
    subscribeNetwork,
    getOnlineSnapshot,
    getServerSnapshot
  );
  const [gameOpen, setGameOpen] = useState(false);

  if (isOnline && !gameOpen) {
    return null;
  }

  return (
    <>
      {!isOnline && (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            position: "fixed",
            bottom: "1rem",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 9998,
            width: "calc(100% - 2rem)",
            maxWidth: "520px",
            background: "var(--green, #06452f)",
            color: "#f8f5ee",
            border: "1.5px solid var(--gold, #d9ad45)",
            borderRadius: "14px",
            padding: "0.85rem 1rem",
            boxShadow: "0 10px 28px rgba(0, 0, 0, 0.28)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <span style={{ fontSize: "0.92rem", fontWeight: 600, lineHeight: 1.4 }}>
            ইন্টারনেট সংযোগ বিচ্ছিন্ন রয়েছে
          </span>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setGameOpen(true)}
              style={{
                cursor: "pointer",
                border: "1px solid var(--gold, #d9ad45)",
                borderRadius: "9999px",
                padding: "0.4rem 0.9rem",
                fontSize: "0.82rem",
                fontWeight: 600,
                background: "transparent",
                color: "var(--gold, #d9ad45)",
              }}
            >
              গেম খেলুন
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                cursor: "pointer",
                border: "none",
                borderRadius: "9999px",
                padding: "0.4rem 0.95rem",
                fontSize: "0.82rem",
                fontWeight: 700,
                background: "var(--gold, #d9ad45)",
                color: "var(--green, #06452f)",
              }}
            >
              আবার চেষ্টা করুন
            </button>
          </div>
        </div>
      )}

      {gameOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="সিয়াবাহ স্নেক গেম"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(4, 30, 20, 0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div style={{ position: "relative", width: "100%", maxWidth: "380px" }}>
            <button
              type="button"
              aria-label="গেম বন্ধ করুন"
              onClick={() => setGameOpen(false)}
              style={{
                position: "absolute",
                top: "-0.75rem",
                right: "-0.5rem",
                zIndex: 10000,
                cursor: "pointer",
                width: "34px",
                height: "34px",
                borderRadius: "9999px",
                border: "1.5px solid #d9ad45",
                background: "#06452f",
                color: "#f8f5ee",
                fontSize: "1rem",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ×
            </button>
            <OfflineSnakeGame />
          </div>
        </div>
      )}
    </>
  );
}
