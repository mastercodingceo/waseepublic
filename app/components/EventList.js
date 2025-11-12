// app/components/EventList.js
"use client";

import EventItem from "./EventItem";
import { useState } from "react";

// distinctCategories prop은 이제 HomePageClient의 상단 select에서 사용되므로 EventList에서는 제거
export default function EventList({ groups = [], allCount = 0, loadMore = ()=>{}}) {
  return (
    <div style={{ paddingBottom: 40 }}>
      {/* CategoryAccordion 제거됨 - 상단 select에서 처리 */}

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 8
      }}>
        {groups.map(g => (
          // 모바일 최적화를 위해 width를 calc(50% - 6px)로 유지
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
            cursor: "pointer",
            fontWeight: 700
          }}>더 보기</button>
        )}
        {allCount === 0 && (
          <div style={{ color: "#666", marginTop: 12 }}>표시할 행사가 없습니다.</div>
        )}
      </div>
    </div>
  );
}