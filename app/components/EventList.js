// app/components/EventList.js
"use client";

import EventItem from "./EventItem";

// groups: array of group objects
export default function EventList({ groups = [], allCount = 0, loadMore = ()=>{}, likedMemos = new Set(), toggleLike = ()=>{} }) {
  return (
    <div style={{ paddingBottom: 40 }}>
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 8
      }}>
        {groups.map(g => (
          <div key={g.groupKey} style={{ width: "calc(50% - 6px)" }}>
            <EventItem group={g} likedMemos={likedMemos} toggleLike={toggleLike} />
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
