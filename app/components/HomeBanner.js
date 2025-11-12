// app/components/HomeBanner.js
"use client";

import Link from "next/link";
import { useState } from "react"; // 상세보기 버튼을 위한 모달 상태를 HomeBanner 내부에서 처리할 경우 필요

// (수정) props에 좋아요 로직 추가
export default function HomeBanner({ items = [], userLikes = {}, toggleLike = ()=>{} }) {
  const [isModalOpen, setModalOpen] = useState(false);
  const [activeEvent, setActiveEvent] = useState(null);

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
  
  const formatDate = (d) => d ? d.replace(/-/g, ".") : "미입력";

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
              const isLiked = userLikes[it.id] || false;
              
              return (
                <div key={it.id} style={{
                  minWidth: "46%",
                  boxSizing: "border-box",
                  scrollSnapAlign: "start",
                  background: "#fff",
                  borderRadius: 10,
                  padding: 10,
                  boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
                  textDecoration: "none",
                  color: "inherit",
                }}>
                  {/* 상단 섹션: 이미지, 텍스트, D-day, 좋아요 */}
                  <div style={{ display: "flex", gap: 8, position: 'relative' }}>
                    <img src={it.imageUrl || "/default-event.png"} alt={it.keyword || it.storeName}
                      style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} 
                      onError={(e)=>{ e.currentTarget.src = "/default-event.png"; }} 
                    />
                    <div style={{ flex: 1, paddingRight: 4 }}>
                      <div style={{ fontSize: 13, color: "#007aff", fontWeight: 800 }}>{it.category || "기타"}</div>
                      <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6 }}>{it.storeName}</div>
                      
                      {/* (수정) 행사가격 텍스트 삭제 */}
                      <div style={{ fontSize: 13, color: "#28a745", fontWeight: 700, marginTop: 6 }}>
                        <strong>{formatPrice(it.price)}</strong>
                      </div>

                      {/* (수정) 행사품목 텍스트 삭제 */}
                      <div style={{ fontSize: 12, color: "#666", marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        <strong>{it.keyword}</strong>
                      </div>
                    </div>
                    
                    {/* D-day 뱃지 */}
                    <div style={{ position: 'absolute', top: 0, right: 0 }}>
                      {getDDayBadge(remDays)}
                    </div>
                  </div>
                  
                  {/* 하단 섹션: 좋아요, 상세보기 버튼 */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8, borderTop: "1px solid #f3f3f3", marginTop: 8 }}>
                      {/* (추가) 좋아요 버튼 */}
                      <button onClick={(e) => { e.stopPropagation(); toggleLike(it.id); }} style={likeBtnStyle(isLiked)}>
                          {isLiked ? '❤️' : '🤍'}
                      </button>

                      {/* (추가) 상세보기 버튼 */}
                      <button onClick={() => { setActiveEvent(it); setModalOpen(true); }} style={{...actionBtnStyle, marginLeft: 'auto'}}>
                          상세보기
                      </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      {/* (추가) HOT 이벤트 상세보기 모달 (EventItem의 모달 로직을 재사용) */}
      {isModalOpen && activeEvent && (
        <HotEventDetailModal 
          event={activeEvent} 
          onClose={() => setModalOpen(false)} 
          isLiked={userLikes[activeEvent.id] || false}
          onToggleLike={() => toggleLike(activeEvent.id)}
        />
      )}
    </div>
  );
}

// (추가) HOT 이벤트 상세 모달 컴포넌트 (EventItem의 모달 부분을 분리하여 재활용)
function HotEventDetailModal({ event, onClose, isLiked, onToggleLike }) {
  
  const formatDate = (d) => d ? d.replace(/-/g, ".") : "미입력";
  const formatPrice = (p) => {
    const n = Number(p);
    if (!p || isNaN(n) || n === 0) return "가격 미정";
    return `${n.toLocaleString()}원`;
  };
  
  const getRemainingDays = (endDateStr) => {
    if (!endDateStr) return null;
    const today = new Date(); today.setHours(0,0,0,0);
    const end = new Date(endDateStr + "T23:59:59");
    end.setHours(0,0,0,0);
    const diff = Math.ceil((end - today) / (1000*60*60*24));
    return diff;
  };
  
  const remDays = getRemainingDays(event.endDate);
  
  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={modalBoxStyle} onClick={(e)=>e.stopPropagation()}>
        <button onClick={onClose} style={closeBtnStyle}>✖</button>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <img src={event.imageUrl || "/default-event.png"} alt="thumb" style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} onError={(e)=>{ e.currentTarget.src = "/default-event.png"; }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{event.storeName}</div>
            <div style={{ color: "#dc3545", fontWeight: 800 }}>{event.keyword}</div>
          </div>
          
          <button onClick={onToggleLike} style={likeBtnStyle(isLiked)}>
            {isLiked ? '❤️' : '🤍'}
          </button>
        </div>

        <div style={{ padding: 10, borderRadius: 8, background: "#fff", border: "1px solid #f0f0f0", marginTop: 10 }}>
          <div style={{ fontSize: 13, color: "#888" }}>[{event.category || "기타"}]</div>
          <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>{event.storeName}</div>
          <div style={{ marginTop: 8, fontSize: 14 }}>
            {/* (수정) 행사품목 텍스트 삭제 */}
            <strong>{event.keyword}</strong>
          </div>
          <div style={{ marginTop: 8, fontSize: 16, color: "#28a745", fontWeight: 800 }}>
            {/* (수정) 행사가격 텍스트 삭제 */}
            {formatPrice(event.price)}
          </div>
          <div style={{ marginTop: 8, fontSize: 13, color: "#666" }}>
            <strong>기간:</strong> {formatDate(event.startDate)} ~ {formatDate(event.endDate)}
            &nbsp; {(() => {
              if (remDays === null) return null;
              if (remDays < 0) return <span style={{ color: "#999", marginLeft: 6 }}>종료됨</span>;
              if (remDays === 0) return <span style={{ color: "#dc3545", marginLeft: 6 }}>D-day</span>;
              return <span style={{ marginLeft: 6 }}>D-{remDays}</span>;
            })()}
          </div>

          <hr style={{ margin: "12px 0", border: "1px solid #f3f3f3" }} />

          <div style={{ whiteSpace: "pre-wrap", color: "#333", fontSize: 14 }}>
            {event.message || event.description || "상세 내용이 없습니다."}
          </div>

          <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
            <a href={`https://map.kakao.com/?sName=현재위치&eName=${encodeURIComponent(event.storeName||event.keyword)}&eX=${event.lng}&eY=${event.lat}&eType=PLACE`} target="_blank" rel="noreferrer" style={{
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
      </div>
    </div>
  );
}

// Global Styles (EventItem에서 가져옴)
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