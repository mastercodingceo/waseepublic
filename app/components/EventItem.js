// app/components/EventItem.js
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

/**
 * props:
 *  group: {
 *    groupKey,
 *    storeName,
 *    lat, lng,
 *    primaryEvent, // event object
 *    allEvents: [ ... ] // array of event objects (same place)
 *  }
 *
 * We show primaryEvent in card (shortest duration). "다른행사" opens modal with tabs/list of allEvents.
 */

export default function EventItem({ group }) {
  const { primaryEvent, allEvents } = group;
  const [isModalOpen, setModalOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  // D-day calculation helper
  const getRemainingDays = (endDateStr) => {
    if (!endDateStr) return null;
    const today = new Date(); today.setHours(0,0,0,0);
    const end = new Date(endDateStr + "T23:59:59");
    end.setHours(0,0,0,0);
    const diff = Math.ceil((end - today) / (1000*60*60*24));
    return diff;
  };

  const formatDate = (d) => d ? d.replace(/-/g, ".") : "미입력";
  const formatPrice = (p) => {
    const n = Number(p);
    if (!p || isNaN(n) || n === 0) return "가격 미정";
    return `${n.toLocaleString()}원`;
  };

  // route to map with focus (use primary event id)
  const mapLink = `/map?focus=${encodeURIComponent(primaryEvent.id || "")}`;

  // content fields fallback
  const imageUrl = primaryEvent.imageUrl || "/default-event.png";
  const desc = primaryEvent.message || primaryEvent.description || "";

  // for mobile small card: show [분류], 업체명(bold), 행사품목(keyword), 가격, D-day, 버튼 row
  const remDays = getRemainingDays(primaryEvent.endDate);

  return (
    <>
      <div style={{
        borderRadius: 12,
        overflow: "hidden",
        background: "#fff",
        boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
        transition: "transform .12s ease",
        cursor: "pointer",
      }}>
        <div style={{ display: "flex", gap: 8, padding: 10 }}>
          <img src={imageUrl} alt={primaryEvent.keyword || primaryEvent.storeName}
            style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} onError={(e)=>{ e.currentTarget.src = "/default-event.png"; }} />

          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: "#007aff", fontWeight: 700 }}>{primaryEvent.category || "기타"}</div>
            <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{primaryEvent.storeName}</div>
            <div style={{ fontSize: 13, marginTop: 6 }}>행사품목: <strong>{primaryEvent.keyword}</strong></div>
            <div style={{ fontSize: 14, color: "#28a745", fontWeight: 700, marginTop: 6 }}>{formatPrice(primaryEvent.price)}</div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", borderTop: "1px solid #f3f3f3" }}>
          <div style={{ fontSize: 12, color: remDays === null ? "#666" : (remDays < 0 ? "#999" : (remDays === 0 ? "#dc3545" : "#333")) }}>
            {remDays === null ? "기간 미정" : remDays < 0 ? "종료됨" : (remDays === 0 ? "D-day" : `D-${remDays}`)}
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <Link href={mapLink} style={actionBtnStyle}>위치보기</Link>
            <button onClick={() => { setActiveIdx(0); setModalOpen(true); }} style={actionBtnStyle}>상세보기</button>
            {allEvents.length > 1 && (
              <button onClick={() => { setActiveIdx(0); setModalOpen(true); }} style={actionBtnStyle}>다른행사</button>
            )}
          </div>
        </div>
      </div>

      {/* Modal (mobile optimized) */}
      {isModalOpen && (
        <div style={modalOverlayStyle} onClick={() => setModalOpen(false)}>
          <div style={modalBoxStyle} onClick={(e)=>e.stopPropagation()}>
            <button onClick={() => setModalOpen(false)} style={closeBtnStyle}>✖</button>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <img src={primaryEvent.imageUrl || "/default-event.png"} alt="thumb" style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} onError={(e)=>{ e.currentTarget.src = "/default-event.png"; }} />
              <div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{primaryEvent.storeName}</div>
                <div style={{ color: "#dc3545", fontWeight: 800 }}>{primaryEvent.keyword}</div>
              </div>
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
                      <div style={{ fontSize: 12, color: days === 0 ? "#dc3545" : "#666" }}>{days === null ? "" : (days < 0 ? "종료" : (days === 0 ? "D-day" : `D-${days}`))}</div>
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
                    <strong>행사품목:</strong> {allEvents[activeIdx].keyword}
                  </div>
                  <div style={{ marginTop: 8, fontSize: 16, color: "#28a745", fontWeight: 800 }}>{formatPrice(allEvents[activeIdx].price)}</div>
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
                    <Link href={`/map?focus=${encodeURIComponent(allEvents[activeIdx].id || "")}`} style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      background: "#f7e600",
                      border: "none",
                      fontWeight: 800,
                      cursor: "pointer",
                      textDecoration: "none"
                    }}>
                      위치보기
                    </Link>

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

const actionBtnStyle = {
  padding: "6px 8px",
  borderRadius: 8,
  border: "1px solid #eee",
  background: "#fff",
  cursor: "pointer",
  fontSize: 12,
  textDecoration: "none",
  color: "#333",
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
