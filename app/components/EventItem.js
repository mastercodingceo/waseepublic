// app/components/EventItem.js
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

/**
 * props:
 * group: { groupKey, storeName, lat, lng, primaryEvent, allEvents: [ ... ] },
 * isLiked: boolean (추가)
 * onToggleLike: function (추가)
 */

export default function EventItem({ group, isLiked, onToggleLike }) {
  const { primaryEvent, allEvents } = group;
  const [isModalOpen, setModalOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  // D-day calculation helper (수정 없음)
  const getRemainingDays = (endDateStr) => {
    if (!endDateStr) return null;
    const today = new Date(); today.setHours(0,0,0,0);
    const end = new Date(endDateStr + "T23:59:59");
    end.setHours(0,0,0,0);
    const diff = Math.ceil((end - today) / (1000*60*60*24));
    return diff;
  };

  // D-day 뱃지 스타일링 헬퍼 (수정 없음)
  const getDDayBadge = (remDays) => {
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

  const formatDate = (d) => d ? d.replace(/-/g, ".") : "미입력";
  const formatPrice = (p) => {
    const n = Number(p);
    if (!p || isNaN(n) || n === 0) return "가격 미정";
    return `${n.toLocaleString()}원`;
  };

  const remDays = getRemainingDays(primaryEvent.endDate);

  return (
    <>
      <div style={{
        borderRadius: 12,
        overflow: "hidden",
        background: "#fff",
        boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
        transition: "transform .12s ease",
        cursor: "default",
      }}>
        {/* 상단: 이미지와 D-day, 좋아요 버튼을 나란히 */}
        <div style={{ display: "flex", gap: 8, padding: 10, position: 'relative' }}>
          <img 
            src={primaryEvent.imageUrl || "/default-event.png"} 
            alt={primaryEvent.keyword || primaryEvent.storeName}
            style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} 
            onError={(e)=>{ e.currentTarget.src = "/default-event.png"; }} 
          />
          
          <div style={{ flex: 1, paddingRight: 40 }}>
            <div style={{ fontSize: 12, color: "#007aff", fontWeight: 700 }}>{primaryEvent.category || "기타"}</div>
            <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{primaryEvent.storeName}</div>
            
            {/* (수정) 행사가격 텍스트 삭제 */}
            <div style={{ fontSize: 14, color: "#28a745", fontWeight: 700, marginTop: 6 }}>
              <strong>{formatPrice(primaryEvent.price)}</strong>
            </div>
            
            {/* (수정) 행사품목 텍스트 삭제 */}
            <div style={{ fontSize: 13, marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              <strong>{primaryEvent.keyword}</strong>
            </div>
          </div>
          
          {/* D-day 뱃지 */}
          <div style={{ position: 'absolute', top: 10, right: 10 }}>
            {getDDayBadge(remDays)}
          </div>
        </div>

        {/* 하단: 좋아요 및 상세보기/다른행사 버튼 */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", borderTop: "1px solid #f3f3f3" }}>
          
          {/* (추가) 좋아요 버튼 */}
          <button onClick={(e) => { e.stopPropagation(); onToggleLike(); }} style={likeBtnStyle(isLiked)}>
            {isLiked ? '❤️' : '🤍'}
          </button>
          
          <div style={{ display: "flex", gap: 8, marginLeft: 'auto' }}>
            {allEvents.length > 1 && (
              <button onClick={() => { setActiveIdx(0); setModalOpen(true); }} style={actionBtnStyle}>
                다른행사
              </button>
            )}

            <button onClick={() => { setActiveIdx(0); setModalOpen(true); }} style={actionBtnStyle}>
              상세보기
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div style={modalOverlayStyle} onClick={() => setModalOpen(false)}>
          <div style={modalBoxStyle} onClick={(e)=>e.stopPropagation()}>
            <button onClick={() => setModalOpen(false)} style={closeBtnStyle}>✖</button>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <img src={primaryEvent.imageUrl || "/default-event.png"} alt="thumb" style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} onError={(e)=>{ e.currentTarget.src = "/default-event.png"; }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{primaryEvent.storeName}</div>
                <div style={{ color: "#dc3545", fontWeight: 800 }}>{primaryEvent.keyword}</div>
              </div>
              
              {/* (추가) 모달 내 좋아요 버튼 */}
              <button onClick={onToggleLike} style={likeBtnStyle(isLiked)}>
                {isLiked ? '❤️' : '🤍'}
              </button>

            </div>

            <div style={{ marginTop: 10 }}>
              {/* Tabs for all events */}
              <div style={{ display: "flex", gap: 6, overflowX: "auto", marginBottom: 8 }}>
                {allEvents.map((ev, idx) => {
                  const days = getRemainingDays(ev.endDate);
                  return (
                    <button key={ev.id || idx}
                      onClick={() => setActiveIdx(idx)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: idx === activeIdx ? "2px solid #007aff" : "1px solid #eee",
                        background: idx === activeIdx ? "#e8f2ff" : "#fff",
                        cursor: "pointer",
                        fontSize: 13,
                        minWidth: 140,
                        textAlign: "left",
                      }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{ev.keyword}</div>
                      <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>{ev.startDate ? ev.startDate.replace(/-/g, ".") : "기간 미입력"} ~ {ev.endDate ? ev.endDate.replace(/-/g, ".") : "미입력"}</div>
                      <div style={{ fontSize: 12, color: days === 0 ? "#dc3545" : "#666" }}>
                        {days === null ? "" : (days < 0 ? "종료" : (days === 0 ? "D-day" : `D-${days}`))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active event detail */}
              {allEvents[activeIdx] && (
                <div style={{ padding: 10, borderRadius: 8, background: "#fff", border: "1px solid #f0f0f0" }}>
                  <div style={{ fontSize: 13, color: "#888" }}>[{allEvents[activeIdx].category || "기타"}]</div>
                  <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>{allEvents[activeIdx].storeName}</div>
                  <div style={{ marginTop: 8, fontSize: 14 }}>
                    {/* (수정) 행사품목 텍스트 삭제 */}
                    <strong>{allEvents[activeIdx].keyword}</strong>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 16, color: "#28a745", fontWeight: 800 }}>
                    {/* (수정) 행사가격 텍스트 삭제 */}
                    {formatPrice(allEvents[activeIdx].price)}
                  </div>
                  <div style={{ marginTop: 8, fontSize: 13, color: "#666" }}>
                    <strong>기간:</strong> {formatDate(allEvents[activeIdx].startDate)} ~ {formatDate(allEvents[activeIdx].endDate)}
                    &nbsp; {(() => {
                      const d = getRemainingDays(allEvents[activeIdx].endDate);
                      if (d === null) return null;
                      if (d < 0) return <span style={{ color: "#999", marginLeft: 6 }}>종료됨</span>;
                      if (d === 0) return <span style={{ color: "#dc3545", marginLeft: 6 }}>D-day</span>;
                      return <span style={{ marginLeft: 6 }}>D-{d}</span>;
                    })()}
                  </div>

                  <hr style={{ margin: "12px 0", border: "1px solid #f3f3f3" }} />

                  <div style={{ whiteSpace: "pre-wrap", color: "#333", fontSize: 14 }}>
                    {allEvents[activeIdx].message || allEvents[activeIdx].description || "상세 내용이 없습니다."}
                  </div>

                  <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                    <a href={`https://map.kakao.com/?sName=현재위치&eName=${encodeURIComponent(allEvents[activeIdx].storeName||allEvents[activeIdx].keyword)}&eX=${allEvents[activeIdx].lng}&eY=${allEvents[activeIdx].lat}&eType=PLACE`} target="_blank" rel="noreferrer" style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      background: "#007aff",
                      color: "#fff",
                      textDecoration: "none",
                      fontWeight: 700
                    }}>
                      길찾기
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Global Styles
const actionBtnStyle = {
  padding: "6px 8px",
  borderRadius: 8,
  border: "1px solid #eee",
  background: "#fff",
  cursor: "pointer",
  fontSize: 12,
  textDecoration: "none",
  color: "#333",
  fontWeight: 700,
  minWidth: 50,
};

// (추가) 좋아요 버튼 스타일
const likeBtnStyle = (isLiked) => ({
  background: 'transparent',
  border: 'none',
  fontSize: 18,
  cursor: 'pointer',
  padding: 4,
  lineHeight: 1,
  color: isLiked ? '#dc3545' : '#888',
  transition: 'transform 0.1s ease',
});

const badgeBaseStyle = {
  padding: "4px 8px",
  borderRadius: 6,
  fontSize: 11,
  fontWeight: 700,
  minWidth: 50,
  textAlign: 'center',
  whiteSpace: 'nowrap'
};

const modalOverlayStyle = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(0,0,0,0.45)",
  display: "flex",
  justifyContent: "center",
  alignItems: "flex-end",
  zIndex: 2000,
  padding: 12
};

const modalBoxStyle = {
  width: "100%",
  maxWidth: 480,
  borderRadius: 12,
  background: "#fff",
  padding: 12,
  boxShadow: "0 6px 24px rgba(0,0,0,0.2)",
  maxHeight: "86vh",
  overflow: "auto",
};

const closeBtnStyle = {
  position: "absolute",
  right: 16,
  top: 10,
  background: "transparent",
  border: "none",
  fontSize: 20,
  cursor: "pointer"
};