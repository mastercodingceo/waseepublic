// app/components/EventList.js
"use client";

import EventItem from "./EventItem";
// useState는 이제 사용되지 않지만, import 자체는 유지

export default function EventList({ groups = [], allCount = 0, loadMore = ()=>{}, userLikes = {}, toggleLike = ()=>{} }) {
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
            {/* (수정) 좋아요 로직 전달 */}
            <EventItem 
              group={g} 
              isLiked={userLikes[g.primaryEvent.id] || false}
              onToggleLike={() => toggleLike(g.primaryEvent.id)}
            />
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