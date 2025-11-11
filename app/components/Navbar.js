// app/components/Navbar.js
"use client";

import Link from "next/link";
import { useState } from "react";

export default function Navbar({ onSearch = () => {} }) {
  const [q, setQ] = useState("");
  const [btnLift, setBtnLift] = useState(false);

  const submit = (e) => {
    e && e.preventDefault();
    onSearch(q);
  };

  return (
    <nav style={{
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      height: 60,
      background: "#fff",
      borderBottom: "1px solid #eee",
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "8px 12px",
      zIndex: 1000
    }}>
      {/* left: Logo + WASEE (click -> home) */}
      <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}>
        <svg width="38" height="38" viewBox="0 0 100 100" style={{ borderRadius: 8 }}>
          <rect x="4" y="4" width="92" height="92" rx="12" fill="#111827" />
          <text x="50" y="62" textAnchor="middle" fontSize="48" fontWeight="700" fill="#fff">W</text>
        </svg>
        <div style={{ fontWeight: 800, fontSize: 18, color: "#111" }}>WASEE</div>
      </Link>

      {/* center: search (flex-grow) */}
      <form onSubmit={(e)=>{ e.preventDefault(); submit(); }} style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
        <input
          value={q}
          onChange={(e)=>setQ(e.target.value)}
          placeholder="업체명 또는 키워드 입력"
          style={{
            padding: "8px 10px",
            borderRadius: 10,
            border: "1px solid #ddd",
            flex: 1,
            minWidth: 80,
            fontSize: 14,
            height: 40
          }}
        />
        <button
          type="submit"
          onMouseEnter={() => setBtnLift(true)}
          onMouseLeave={() => setBtnLift(false)}
          style={{
            padding: "8px 12px",
            borderRadius: 10,
            border: "none",
            background: "#007aff",
            color: "#fff",
            cursor: "pointer",
            transform: btnLift ? "translateY(-4px)" : "translateY(0)",
            boxShadow: btnLift ? "0 8px 18px rgba(0,122,255,0.18)" : "0 3px 8px rgba(0,0,0,0.08)",
            transition: "transform 0.12s ease, box-shadow 0.12s ease",
            height: 40,
            fontWeight: 700,
          }}
        >
          검색
        </button>
      </form>

      {/* right: 문의하기 (작게) */}
      <Link href="/contact" style={{
        padding: "8px 10px",
        borderRadius: 8,
        background: "#fff",
        border: "1px solid #eee",
        textDecoration: "none",
        color: "#333",
        fontWeight: 600,
        marginLeft: 6
      }}>
        문의하기
      </Link>
    </nav>
  );
}
