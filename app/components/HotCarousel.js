"use client";

import React from "react";
import Link from "next/link";

// 한 화면에 2개 보이도록 itemWidth: 50%
export default function HotCarousel({ items = [] }) {
  if (!items || items.length === 0) {
    return <div style={{ color: "#666", padding: 12 }}>현재 HOT 이벤트가 없습니다.</div>;
  }

  return (
    <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch", paddingBottom: 6 }}>
      <div style={{
        display: "flex",
        gap: 10,
        scrollSnapType: "x mandatory",
      }}>
        {items.map((it) => (
          <div key={it.id || it.storeName} style={{
            minWidth: "46%", // 두 개씩 보이도록 약간의 여유
            boxSizing: "border-box",
            scrollSnapAlign: "start",
            background: "#fff",
            borderRadius: 12,
            padding: 10,
            boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
            transform: "translateZ(0)",
          }}>
            <Link href={`/map?focus=${encodeURIComponent(it.id || "")}`}>
              <a style={{ textDecoration: "none", color: "inherit", display: "block" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <img src={it.imageUrl || "/placeholder-1.png"} alt={it.keyword || it.storeName} style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: "#dc3545", fontWeight: 800 }}>{it.category || "기타"}</div>
                    <div style={{ fontSize: 15, fontWeight: "700", marginTop: 4 }}>{it.storeName}</div>
                    <div style={{ fontSize: 13, color: "#28a745", fontWeight: "700", marginTop: 6 }}>{it.price ? `${Number(it.price).toLocaleString()}원` : "가격미정"}</div>
                    <div style={{ fontSize: 12, color: "#666", marginTop: 6 }}>{it.message}</div>
                  </div>
                </div>
                <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                  <button style={pillBtnStyle}>상세보기</button>
                  <button style={pillBtnStyle}>위치보기</button>
                </div>
              </a>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

const pillBtnStyle = {
  padding: "6px 10px",
  borderRadius: 8,
  border: "1px solid #ddd",
  background: "#fff",
  cursor: "pointer",
  fontSize: 12,
};
