// app/components/HomeBanner.js
"use client";

import Link from "next/link";

export default function HomeBanner({ items = [] }) {
  // items: array of memos (isHot true)
  return (
    <div style={{ padding: '0 6px' }}>
      <h3 style={{
        textAlign: "center",
        color: "#dc3545",
        fontWeight: 900,
        fontSize: 18,
        margin: "10px 0",
      }}>
        🔥 [ HOT 할인 행사! ]
      </h3>

      {items.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 12, color: '#666' }}>현재 HOT 이벤트가 없습니다.</div>
      ) : (
        <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch", paddingBottom: 6 }}>
          <div style={{ display: "flex", gap: 10 }}>
            {items.map((it) => (
              <Link key={it.id} href={`/map?focus=${encodeURIComponent(it.id)}`} style={{
                minWidth: "46%",
                boxSizing: "border-box",
                scrollSnapAlign: "start",
                background: "#fff",
                borderRadius: 10,
                padding: 10,
                boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
                display: "flex",
                gap: 8,
                alignItems: "center",
                textDecoration: "none",
                color: "inherit"
              }}>
                <img src={it.imageUrl || "/default-event.png"} alt={it.keyword || it.storeName}
                  style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: "#007aff", fontWeight: 800 }}>{it.category || "기타"}</div>
                  <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6 }}>{it.storeName}</div>
                  <div style={{ fontSize: 13, color: "#28a745", fontWeight: 700, marginTop: 6 }}>{it.price ? `${Number(it.price).toLocaleString()}원` : "가격미정"}</div>
                  <div style={{ fontSize: 12, color: "#666", marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.keyword}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
