"use client";

import { useEffect, useState, useMemo } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HotCarousel from "./components/HotCarousel";
import EventList from "./components/EventList";
import Link from "next/link";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../firebase"; // 필요시 경로 조정

export default function HomePage() {
  const [allEvents, setAllEvents] = useState([]); // raw from firestore
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(""); // 분류 필터
  const [sortBy, setSortBy] = useState("latest"); // lowPrice, highPrice, latest, distance, rating, reviews
  const [userLocation, setUserLocation] = useState(null);
  const [visibleCount, setVisibleCount] = useState(8); // 더보기 페이징
  const [distinctCategories, setDistinctCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // 불러오기
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const q = query(collection(db, "memos")); // 관리자에서 저장한 컬렉션명: memos
        const snap = await getDocs(q);
        const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setAllEvents(arr);
        // 분류 목록은 관리자에서 입력한 category 텍스트 그대로 가져옴
        const cats = Array.from(new Set(arr.map((a) => (a.category || "").trim()).filter(Boolean)));
        setDistinctCategories(cats);
      } catch (e) {
        console.error("fetch events error", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // 거리 계산 헬퍼 (km)
  const distanceKm = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return Infinity;
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  // 요청: 내 위치 가져오기 (거리 정렬에 사용)
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {} // 권한 거부 시 무시
    );
  }, []);

  // HOT 아이템: isHot === true 로 고정 노출 (검색/분류 영향 없음)
  const hotItems = useMemo(() => allEvents.filter((e) => e.isHot === true), [allEvents]);

  // 검색/분류/정렬 적용된 리스트
  const filteredSorted = useMemo(() => {
    let arr = allEvents.filter((e) => {
      // 이벤트 기간이 이미 끝난 경우 기본적으로 제외 (원하면 주석 처리)
      if (e.endDate) {
        const end = new Date(e.endDate + "T23:59:59");
        if (end < new Date()) return false;
      }
      // 카테고리 필터
      if (categoryFilter) {
        if (!e.category) return false;
        if ((e.category || "").trim() !== categoryFilter) return false;
      }
      // 검색 필터: storeName 또는 keyword 에 검색어 포함
      if (searchText && searchText.trim() !== "") {
        const s = searchText.trim().toLowerCase();
        const matchesStore = e.storeName && e.storeName.toLowerCase().includes(s);
        const matchesKeyword = e.keyword && e.keyword.toLowerCase().includes(s);
        return matchesStore || matchesKeyword;
      }
      return true;
    });

    // 정렬
    if (sortBy === "lowPrice") {
      arr = arr.sort((a, b) => (Number(a.price || 0) - Number(b.price || 0)));
    } else if (sortBy === "highPrice") {
      arr = arr.sort((a, b) => (Number(b.price || 0) - Number(a.price || 0)));
    } else if (sortBy === "latest") {
      arr = arr.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt.seconds ? a.createdAt.toDate() : a.createdAt) : new Date(0);
        const tb = b.createdAt ? new Date(b.createdAt.seconds ? b.createdAt.toDate() : b.createdAt) : new Date(0);
        return tb - ta;
      });
    } else if (sortBy === "distance") {
      if (userLocation) {
        arr = arr.sort((a, b) => {
          const da = distanceKm(userLocation.lat, userLocation.lng, a.lat, a.lng);
          const db = distanceKm(userLocation.lat, userLocation.lng, b.lat, b.lng);
          return da - db;
        });
      }
    } else if (sortBy === "rating" || sortBy === "reviews") {
      // 데이터에 해당 필드가 없으면 안정적으로 동작하도록 기본값 처리
      arr = arr.sort((a, b) => (Number(b.rating || 0) - Number(a.rating || 0)));
    }

    return arr;
  }, [allEvents, searchText, categoryFilter, sortBy, userLocation]);

  const visibleEvents = filteredSorted.slice(0, visibleCount);

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", padding: 12 }}>
      <Navbar
        onSearch={(text) => {
          setSearchText(text);
          setVisibleCount(8); // 검색하면 페이징 초기화
        }}
        onHome={() => { setSearchText(""); setCategoryFilter(""); setSortBy("latest"); }}
      />

      {/* HOT 섹션 */}
      <section style={{ marginTop: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: "bold" }}>🔥 HOT 할인 행사!</h3>
          <div style={{ fontSize: 12, color: "#666" }}>{hotItems.length}건</div>
        </div>
        <HotCarousel items={hotItems} />
      </section>

      {/* 필터/정렬/지도보기 라인 */}
      <section style={{ marginTop: 18, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button
            onClick={() => { setCategoryFilter(""); setVisibleCount(8); }}
            style={btnStyle(categoryFilter === "" )}>전체보기</button>

          {/* 동적으로 관리자에서 등록한 분류목록을 노출 */}
          {distinctCategories.map((c) => (
            <button key={c} onClick={() => { setCategoryFilter(c); setVisibleCount(8); }} style={btnStyle(categoryFilter === c)}>
              {c}
            </button>
          ))}
        </div>

        {/* 지도보기(우측) */}
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <Link href="/map" style={linkBtnStyle}>지도보기
          </Link>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #ddd" }}
          >
            <option value="latest">최신등록순</option>
            <option value="lowPrice">낮은가격순</option>
            <option value="highPrice">높은가격순</option>
            <option value="distance">거리순 (내 위치기반)</option>
            <option value="rating">별점순</option>
            <option value="reviews">리뷰 많은순</option>
          </select>
        </div>
      </section>

      {/* 이벤트 목록 그리드 (모바일: 한 줄에 2개) */}
      <section style={{ marginTop: 14 }}>
        <EventList events={visibleEvents} mapLinkBase="/map" />
        {visibleCount < filteredSorted.length && (
          <div style={{ textAlign: "center", marginTop: 12 }}>
            <button
              onClick={() => setVisibleCount((v) => v + 8)}
              style={{ padding: "10px 16px", borderRadius: 10, border: "none", background: "#007aff", color: "white", cursor: "pointer" }}
            >
              더 보기
            </button>
          </div>
        )}

        {filteredSorted.length === 0 && !loading && (
          <div style={{ textAlign: "center", color: "#666", marginTop: 24 }}>검색/필터에 해당하는 행사가 없습니다.</div>
        )}
      </section>

      <Footer />
    </div>
  );
}

/* 버튼 공통 스타일 헬퍼 */
const btnStyle = (active) => ({
  padding: "8px 10px",
  borderRadius: 8,
  border: active ? "2px solid #007aff" : "1px solid #ddd",
  background: active ? "#e8f2ff" : "white",
  cursor: "pointer",
  boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
});

const linkBtnStyle = {
  padding: "8px 10px",
  borderRadius: 8,
  background: "#fff",
  border: "1px solid #ccc",
  textDecoration: "none",
  display: "inline-block",
  minWidth: 76,
  textAlign: "center",
};
