// app/components/HomeBanner.js
"use client";

import EventItem from "./EventItem";

/**
 * items: array of memo objects (isHot true)
 * We'll render each hot memo as a single-item group and reuse EventItem to keep UI identical.
 */

export default function HomeBanner({ items = [], likedMemos = new Set(), toggleLike = () => {} }) {

  if (!items || items.length === 0) {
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
        <div style={{ textAlign: 'center', padding: 12, color: '#666' }}>현재 HOT 이벤트가 없습니다.</div>
      </div>
    );
  }

  // render as horizontally scrollable list but each item uses EventItem layout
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

      <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch", paddingBottom: 6 }}>
        <div style={{ display: "flex", gap: 10, paddingLeft: 6 }}>
          {items.map(it => {
            const group = {
              groupKey: `hot_${it.id}`,
              storeName: it.storeName,
              lat: it.lat,
              lng: it.lng,
              primaryEvent: it,
              allEvents: [it]
            };
            return (
              <div key={it.id} style={{ minWidth: '46%', maxWidth: 260 }}>
                <EventItem group={group} likedMemos={likedMemos} toggleLike={toggleLike} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
