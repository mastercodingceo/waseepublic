"use client";

import { useState } from "react";
import Link from "next/link";

export default function Navbar({ onSearch = () => {}, onHome = () => {} }) {
  const [q, setQ] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(q);
  };

  return (
    <header style={headerStyle}>
      <div style={leftStyle} onClick={() => { onHome(); }}>
        {/* 랜덤 로고(간단 SVG, 나중에 이미지로 교체 가능) */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <svg width="36" height="36" viewBox="0 0 100 100" style={{ borderRadius: 8 }}>
            <rect x="4" y="4" width="92" height="92" rx="14" fill="#111827" />
            <text x="50" y="62" textAnchor="middle" fontSize="48" fontWeight="700" fill="#fff">W</text>
          </svg>
          <div style={{ fontWeight: 800, fontSize: 18 }}>WASEE</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={searchFormStyle}>
        <input
          placeholder="검색어 입력 (예: 노가리)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={searchInputStyle}
        />
        <button type="submit" style={searchBtnStyle}>검색</button>
      </form>

      <div style={rightStyle}>
        <Link href="/">
          <a style={navBtn}>홈</a>
        </Link>
        <Link href="/contact">
          <a style={navBtn}>문의하기</a>
        </Link>
      </div>
    </header>
  );
}

const headerStyle = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  padding: 12,
  borderBottom: "1px solid #eee",
  position: "sticky",
  top: 0,
  background: "white",
  zIndex: 40,
};

const leftStyle = { display: "flex", alignItems: "center", minWidth: 120, cursor: "pointer" };

const searchFormStyle = {
  display: "flex",
  flex: 1,
  gap: 6,
  alignItems: "center",
  justifyContent: "center",
};

const searchInputStyle = {
  flex: 1,
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #ddd",
  minWidth: 120,
};

const searchBtnStyle = {
  padding: "10px 14px",
  borderRadius: 10,
  border: "none",
  background: "#007aff",
  color: "white",
  cursor: "pointer",
  boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
};

const rightStyle = { display: "flex", gap: 8, alignItems: "center" };

const navBtn = {
  padding: "8px 10px",
  borderRadius: 8,
  background: "#fff",
  border: "1px solid #eee",
  textDecoration: "none",
  display: "inline-block",
  transition: "transform .12s ease, box-shadow .12s ease",
};
