"use client";

import Link from "next/link";
import React from "react";

export default function EventItem({ ev, mapLinkBase = "/map" }) {
  const end = ev.endDate ? new Date(ev.endDate + "T23:59:59") : null;
  const today = new Date();
  let ddayText = "기간 미정";
  if (end) {
    const diff = Math.ceil((end - today) / (1000 * 60 * 60 * 24));
    if (diff < 0) ddayText = "종료됨";
    else if (diff === 0) ddayText = "D-day";
    else ddayText = `D-${diff}`;
  }

  return (
    <div style={{
      borderRadius: 12,
      overflow: "hidden",
      background: "#fff",
      boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
      transition: "transform .12s ease, box-shadow .12s ease",
      cursor: "pointer",
    }}>
      <div style={{ display: "flex", gap: 10, padding: 10 }}>
        <img src={ev.imageUrl || "/placeholder-1.png"} alt={ev.keyword || ev.storeName}
             style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} />

        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, color: "#007aff", fontWeight: 700 }}>{ev.category || "기타"}</div>
          <div style={{ fontSize: 15, fontWeight: 800, marginTop: 4 }}>{ev.storeName}</div>
          <div style={{ fontSize: 13, marginTop: 6 }}><strong>행사품목:</strong> {ev.keyword}</div>
          <div style={{ fontSize: 14, color: "#28a745", fontWeight: 700, marginTop: 6 }}>{ev.price ? `${Number(ev.price).toLocaleString()}원` : "가격미정"}</div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 10, borderTop: "1px solid #f3f3f3" }}>
        <div style={{ fontSize: 12, color: "#666" }}>{ddayText}</div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href={`${mapLinkBase}?focus=${encodeURIComponent(ev.id)}`}>
            <a style={actionBtnStyle}>위치보기</a>
          </Link>
          <button style={actionBtnStyle}>상세보기</button>
          <button style={actionBtnStyle}>다른행사</button>
        </div>
      </div>
    </div>
  );
}

const actionBtnStyle = {
  padding: "6px 8px",
  borderRadius: 8,
  border: "1px solid #eee",
  background: "#fff",
  cursor: "pointer",
  fontSize: 12,
};
