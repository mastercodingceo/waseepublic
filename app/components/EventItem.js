"use client";

import { useState, useEffect } from "react";

export default function EventItem({ group, likedMemos = new Set(), toggleLike = () => {} }) {
  const { primaryEvent, allEvents = [] } = group;
  const [isModalOpen, setModalOpen] = useState(false);
  const [isListMode, setListMode] = useState(false); // ✅ 목록 모드 구분
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (activeIdx >= allEvents.length) setActiveIdx(0);
  }, [allEvents, activeIdx]);

  // D-day 계산
  const getRemainingDays = (endDateStr) => {
    if (!endDateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(endDateStr + "T23:59:59");
    end.setHours(0, 0, 0, 0);
    const diff = Math.ceil((end - today) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const getDDayBadge = (remDays) => {
    if (remDays === null || remDays < 0) {
      const text = remDays < 0 ? "종료됨" : "기간 미정";
      const style = { color: "#999", backgroundColor: "#f5f5f5" };
      return <span style={{ ...badgeBaseStyle, ...style }}>{text}</span>;
    }
    let text, style;
    if (remDays === 0) {
      text = "🔥 D-DAY";
      style = { color: "#fff", backgroundColor: "#dc3545", fontWeight: 800 };
    } else if (remDays === 1) {
      text = `⚠️ D-${remDays}`;
      style = { color: "#333", backgroundColor: "#ffc107", fontWeight: 700 };
    } else if (remDays <= 7) {
      text = `D-${remDays}`;
      style = { color: "#fff", backgroundColor: "#fd7e14", fontWeight: 700 };
    } else {
      text = `D-${remDays}`;
      style = { color: "#333", backgroundColor: "#e9ecef" };
    }
    return <span style={{ ...badgeBaseStyle, ...style }}>{text}</span>;
  };

  const formatPrice = (p) => {
    const n = Number(p);
    if (!p || isNaN(n) || n === 0) return "가격 미정";
    return `${n.toLocaleString()}원`;
  };

  const formatDate = (d) => (d ? d.replace(/-/g, ".") : "미입력");

  const remDays = getRemainingDays(primaryEvent?.endDate);
  const isLiked = likedMemos && primaryEvent && likedMemos.has(primaryEvent.id);

  return (
    <>
      <div
        style={{
          borderRadius: 12,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
          transition: "transform .12s ease",
          cursor: "default",
          position: "relative",
        }}
      >
        {/* D-day (좌측 상단) */}
        <div style={{ position: "absolute", top: 6, left: 8, transform: "scale(0.67)", transformOrigin: "top left" }}>
          {getDDayBadge(remDays)}
        </div>

        {/* 찜 하트 (우측 상단) */}
        <button
          onClick={() => primaryEvent && toggleLike(primaryEvent.id)}
          title={isLiked ? "찜 해제" : "찜하기"}
          style={{
            position: "absolute",
            top: 6,
            right: 6,
            zIndex: 5,
            border: "none",
            background: "transparent",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          {isLiked ? "❤️" : "🤍"}
        </button>

        {/* 업체명 */}
        <div
          style={{
            textAlign: "center",
            fontSize: 16,
            fontWeight: 800,
            marginTop: 32,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            padding: "0 8px",
          }}
        >
          {primaryEvent?.storeName || "업체명 미입력"}
        </div>

        {/* 이미지 */}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 10 }}>
          <img
            src={primaryEvent?.imageUrl || "/default-event.png"}
            alt={primaryEvent?.keyword || primaryEvent?.storeName || "thumb"}
            style={{
              width: 80,
              height: 80,
              objectFit: "cover",
              borderRadius: 8,
            }}
            onError={(e) => {
              e.currentTarget.src = "/default-event.png";
            }}
          />
        </div>

        {/* 품목 */}
        <div
          style={{
            fontSize: 13,
            marginTop: 10,
            paddingLeft: 10,
            textAlign: "left",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {primaryEvent?.keyword || "품목 미입력"}
        </div>

        {/* 가격 */}
        <div
          style={{
            fontSize: 14,
            color: "#28a745",
            fontWeight: 700,
            marginTop: 6,
            paddingLeft: 10,
            textAlign: "left",
          }}
        >
          {formatPrice(primaryEvent?.price)}
        </div>

        {/* 하단 버튼 */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            padding: "8px 10px",
            borderTop: "1px solid #f3f3f3",
            marginTop: 8,
          }}
        >
          {allEvents.length > 1 && (
            <button
              onClick={() => {
                setListMode(true); // ✅ 목록 모드
                setModalOpen(true);
              }}
              style={actionBtnStyle}
            >
              다른행사
            </button>
          )}
          <button
            onClick={() => {
              setListMode(false); // ✅ 상세 모드
              setActiveIdx(0);
              setModalOpen(true);
            }}
            style={{
              ...actionBtnStyle,
              marginLeft: allEvents.length > 1 ? 8 : 0,
            }}
          >
            상세보기
          </button>
        </div>
      </div>

      {/* ✅ 모달 */}
      {isModalOpen && (
        <div style={modalOverlayStyle} onClick={() => setModalOpen(false)}>
          <div style={modalBoxStyle} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setModalOpen(false)} style={closeBtnStyle}>
              ✖
            </button>

            {/* 다른행사보기 모드 */}
            {isListMode ? (
              <>
                <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>
                  {primaryEvent?.storeName}의 다른 행사
                </h3>
                {allEvents.map((ev, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 0",
                      borderBottom: "1px solid #eee",
                    }}
                  >
                    <img
                      src={ev.imageUrl || "/default-event.png"}
                      alt={ev.keyword || "thumb"}
                      style={{
                        width: 60,
                        height: 60,
                        borderRadius: 6,
                        objectFit: "cover",
                      }}
                      onError={(e) => (e.currentTarget.src = "/default-event.png")}
                    />
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{ev.keyword || "품목 미입력"}</div>
                      <div style={{ fontSize: 13, color: "#28a745", fontWeight: 700 }}>
                        {formatPrice(ev.price)}
                      </div>
                      <div style={{ fontSize: 12, color: "#666" }}>
                        {formatDate(ev.startDate)} ~ {formatDate(ev.endDate)}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              // 상세보기 모드
              <>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <img
                    src={allEvents[activeIdx]?.imageUrl || "/default-event.png"}
                    alt="thumb"
                    style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }}
                    onError={(e) => {
                      e.currentTarget.src = "/default-event.png";
                    }}
                  />
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 800 }}>{allEvents[activeIdx]?.storeName}</div>
                    <div style={{ color: "#dc3545", fontWeight: 800 }}>{allEvents[activeIdx]?.keyword}</div>
                  </div>
                </div>

                <div style={{ marginTop: 10 }}>
                  {allEvents[activeIdx] && (
                    <div
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: "#fff",
                        border: "1px solid #f0f0f0",
                      }}
                    >
                      <div style={{ fontSize: 13, color: "#888" }}>
                        [{allEvents[activeIdx].category || "기타"}]
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>
                        {allEvents[activeIdx].storeName}
                      </div>
                      <div style={{ marginTop: 8, fontSize: 14 }}>
                        <strong>행사품목:</strong> {allEvents[activeIdx].keyword}
                      </div>
                      <div
                        style={{
                          marginTop: 8,
                          fontSize: 16,
                          color: "#28a745",
                          fontWeight: 800,
                        }}
                      >
                        {formatPrice(allEvents[activeIdx].price)}
                      </div>
                      <div style={{ marginTop: 8, fontSize: 13, color: "#666" }}>
                        <strong>기간:</strong>{" "}
                        {formatDate(allEvents[activeIdx].startDate)} ~{" "}
                        {formatDate(allEvents[activeIdx].endDate)}
                      </div>

                      {/* ✅ 상세내용(message) 추가 */}
                      {allEvents[activeIdx].message && (
                        <div
                          style={{
                            marginTop: 12,
                            fontSize: 14,
                            lineHeight: 1.5,
                            color: "#444",
                            whiteSpace: "pre-line",
                          }}
                        >
                          {allEvents[activeIdx].message}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ✅ styles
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
};

const badgeBaseStyle = {
  padding: "4px 8px",
  borderRadius: 6,
  fontSize: 11,
  fontWeight: 700,
  minWidth: 50,
  textAlign: "center",
  whiteSpace: "nowrap",
};

const modalOverlayStyle = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(0,0,0,0.45)",
  display: "flex",
  justifyContent: "center",
  alignItems: "flex-end",
  zIndex: 2000,
  padding: 12,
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
  position: "relative",
};

const closeBtnStyle = {
  position: "absolute",
  right: 16,
  top: 10,
  background: "transparent",
  border: "none",
  fontSize: 20,
  cursor: "pointer",
};
