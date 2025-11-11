// app/components/EventList.js
"use client";

import EventItem from "./EventItem";
import { useState } from "react";

export default function EventList({ groups = [], allCount = 0, loadMore = ()=>{}, distinctCategories = [] }) {
  return (
    <div style={{ paddingBottom: 40 }}>
      {/* 분류는 이 컴포넌트 내부에서 토글형으로 확장되게 처리 */}
      <CategoryAccordion categories={distinctCategories} />

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 8
      }}>
        {groups.map(g => (
          <div key={g.groupKey} style={{ width: "calc(50% - 6px)" }}>
            <EventItem group={g} />
          </div>
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: 12 }}>
        {groups.length < allCount && (
          <button onClick={loadMore} style={{
            padding: "10px 16px",
            borderRadius: 10,
            border: "none",
            background: "#007aff",
            color: "white",
            cursor: "pointer"
          }}>더 보기</button>
        )}
        {allCount === 0 && (
          <div style={{ color: "#666", marginTop: 12 }}>표시할 행사가 없습니다.</div>
        )}
      </div>
    </div>
  );
}

// Accordion for categories (toggle expands list vertically)
function CategoryAccordion({ categories = [] }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(""); // not linked to parent; could lift if needed

  return (
    <div style={{ border: "1px solid #f0f0f0", borderRadius: 8, padding: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: "700" }}>분류</div>
        <button onClick={() => setOpen(prev => !prev)} style={{
          padding: "6px 10px",
          background: "#fff",
          border: "1px solid #ddd",
          borderRadius: 8,
          cursor: "pointer"
        }}>
          {open ? "접기" : "항목 보기"}
        </button>
      </div>

      {open && (
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
          <button onClick={() => setSelected("")} style={catBtnStyle(selected === "")}>전체보기</button>
          {categories.map(c => (
            <button key={c} onClick={() => setSelected(c)} style={catBtnStyle(selected === c)}>{c}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function catBtnStyle(active) {
  return {
    padding: "8px 10px",
    borderRadius: 8,
    border: active ? "2px solid #007aff" : "1px solid #ddd",
    background: active ? "#e8f2ff" : "#fff",
    cursor: "pointer",
    textAlign: "left"
  };
}
