// app/components/HomeBanner.js
"use client";

import Link from "next/link";

export default function HomeBanner({ items = [] }) {
  
  // D-day calculation helper (EventItem과 동일)
  const getRemainingDays = (endDateStr) => {
    if (!endDateStr) return null;
    const today = new Date(); today.setHours(0,0,0,0);
    const end = new Date(endDateStr + "T23:59:59");
    end.setHours(0,0,0,0);
    const diff = Math.ceil((end - today) / (1000*60*60*24));
    return diff;
  };
  
  // D-day 뱃지 스타일링 헬퍼 (EventItem과 동일)
  const getDDayBadge = (remDays) => {
    const badgeBaseStyle = {
        padding: "4px 8px",
        borderRadius: 6,
        fontSize: 11,
        fontWeight: 700,
        minWidth: 50,
        textAlign: 'center',
        whiteSpace: 'nowrap'
    };

    if (remDays === null || remDays < 0) {
      const text = remDays < 0 ? "종료됨" : "기간 미정";
      const style = { color: "#999", backgroundColor: "#f5f5f5" };
      return <span style={{...badgeBaseStyle, ...style}}>{text}</span>;
    }
    
    let text, style;
    if (remDays === 0) { // 당일
      text = "🔥 D-DAY";
      style = { color: "#fff", backgroundColor: "#dc3545", fontWeight: 800 };
    } else if (remDays === 1) { // 하루 전
      text = `⚠️ D-${remDays}`;
      style = { color: "#333", backgroundColor: "#ffc107", fontWeight: 700 };
    } else if (remDays <= 7) { // 일주일 이내
      text = `D-${remDays}`;
      style = { color: "#fff", backgroundColor: "#fd7e14", fontWeight: 700 };
    } else { // 그 외
      text = `D-${remDays}`;
      style = { color: "#333", backgroundColor: "#e9ecef" };
    }
    return <span style={{...badgeBaseStyle, ...style}}>{text}</span>;
  }
  
  const formatPrice = (p) => {
    const n = Number(p);
    if (!p || isNaN(n) || n === 0) return "가격 미정";
    return `${n.toLocaleString()}원`;
  };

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
          <div style={{ display: "flex", gap: 10, scrollSnapType: "x mandatory" }}>
            {items.map((it) => {
              const remDays = getRemainingDays(it.endDate);
              return (
                // Link는 지도보기로 이동 (HOT 이벤트는 지도보기 기능 유지)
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
                  color: "inherit",
                  position: 'relative' // D-day 뱃지 위치를 위해
                }}>
                  <img src={it.imageUrl || "/default-event.png"} alt={it.keyword || it.storeName}
                    style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} 
                    onError={(e)=>{ e.currentTarget.src = "/default-event.png"; }} 
                  />
                  <div style={{ flex: 1, paddingRight: 4 }}>
                    <div style={{ fontSize: 13, color: "#007aff", fontWeight: 800 }}>{it.category || "기타"}</div>
                    <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6 }}>{it.storeName}</div>
                    
                    {/* 가격 */}
                    <div style={{ fontSize: 13, color: "#28a745", fontWeight: 700, marginTop: 6 }}>
                      행사가격: <strong>{formatPrice(it.price)}</strong>
                    </div>

                    {/* 품목 */}
                    <div style={{ fontSize: 12, color: "#666", marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      행사품목: {it.keyword}
                    </div>
                  </div>
                  
                  {/* D-day 뱃지 */}
                  <div style={{ position: 'absolute', top: 10, right: 10 }}>
                    {getDDayBadge(remDays)}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}