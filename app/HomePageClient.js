// app/page.js (HomePageClient)
"use client";

import { useEffect, useState, useMemo } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HomeBanner from "./components/HomeBanner";
import EventList from "./components/EventList";
import Link from "next/link";
import { collection, getDocs, query } from "firebase/firestore";
import { db } from "../firebase";

export default function HomePageClient() {
  const [allEvents, setAllEvents] = useState([]);
  const [searchText, setSearchText] = useState("");
  // (수정) categoryFilter 상태를 관리합니다.
  const [categoryFilter, setCategoryFilter] = useState(""); // empty means no filter
  const [sortBy, setSortBy] = useState("latest"); // latest, lowPrice, highPrice, distance, rating, reviews
  const [userLocation, setUserLocation] = useState(null);
  const [visibleCount, setVisibleCount] = useState(8);
  const [distinctCategories, setDistinctCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // (추가) 카테고리 필터 변경 핸들러
  const handleCategoryFilter = (category) => {
    setCategoryFilter(category);
    setVisibleCount(8); // 필터가 변경되면 목록을 초기화합니다.
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const q = query(collection(db, "memos"));
        const snap = await getDocs(q);
        const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setAllEvents(arr);

        // 카테고리 목록 추출 및 상태 업데이트
        const cats = Array.from(new Set(arr.map((a) => (a.category || "").trim()).filter(Boolean)));
        setDistinctCategories(cats);
      } catch (e) {
        console.error("fetch events error", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // get user location for distance sorting (best-effort)
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {}
    );
  }, []);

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

  // HOT (isHot true) always shown in banner - unaffected by search/category
  const hotItems = useMemo(() => allEvents.filter((e) => e.isHot === true), [allEvents]);

  // Filter & Group logic:
  const groupedAndFiltered = useMemo(() => {
    // raw filter first
    const filterText = (searchText || "").trim().toLowerCase();
    let arr = allEvents.filter((e) => {
      // exclude expired by default
      if (e.endDate) {
        const end = new Date(e.endDate + "T23:59:59");
        if (end < new Date()) return false;
      }
      // **(수정됨)** categoryFilter 상태를 사용한 필터링
      if (categoryFilter && e.isHot !== true) { // HOT 이벤트는 카테고리 필터링에서 제외
        if (!e.category) return false;
        if ((e.category || "").trim() !== categoryFilter) return false;
      }
      if (filterText) {
        const matchesStore = e.storeName && e.storeName.toLowerCase().includes(filterText);
        const matchesKeyword = e.keyword && e.keyword.toLowerCase().includes(filterText);
        return matchesStore || matchesKeyword;
      }
      return true;
    });

    // group by storeName + lat + lng (use strings)
    const groups = {};
    arr.forEach((ev) => {
      const key = `${(ev.storeName||"").trim()}__${ev.lat}__${ev.lng}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(ev);
    });

    // For each group choose primary event (logic kept same: shortest duration)
    const result = Object.keys(groups).map((k) => {
      const items = groups[k];

      const computeDuration = (it) => {
        if (it.startDate && it.endDate) {
          const s = new Date(it.startDate);
          const e = new Date(it.endDate);
          return Math.max(0, Math.ceil((e - s) / (1000 * 60 * 60 * 24)));
        }
        if (it.endDate) {
          return 1;
        }
        return 999999;
      };

      const sorted = items.slice().sort((a, b) => {
        const da = computeDuration(a);
        const db = computeDuration(b);
        if (da !== db) return da - db;
        if (a.endDate && b.endDate) return new Date(a.endDate) - new Date(b.endDate);
        const ta = a.createdAt ? (a.createdAt.seconds ? a.createdAt.toDate() : new Date(a.createdAt)) : new Date(0);
        const tb = b.createdAt ? (b.createdAt.seconds ? b.createdAt.toDate() : new Date(b.createdAt)) : new Date(0);
        return tb - ta;
      });

      const primary = sorted[0];
      return {
        groupKey: k,
        storeName: primary.storeName,
        lat: primary.lat,
        lng: primary.lng,
        primaryEvent: primary,
        allEvents: items.slice().sort((a,b)=> {
          if (a.endDate && b.endDate) return new Date(a.endDate) - new Date(b.endDate);
          if (a.endDate) return -1;
          if (b.endDate) return 1;
          return 0;
        })
      };
    });

    // apply sortBy to result groups
    if (sortBy === "lowPrice") {
      result.sort((a,b)=> (Number(a.primaryEvent.price||0) - Number(b.primaryEvent.price||0)));
    } else if (sortBy === "highPrice") {
      result.sort((a,b)=> (Number(b.primaryEvent.price||0) - Number(a.primaryEvent.price||0)));
    } else if (sortBy === "distance" && userLocation) {
      result.sort((a,b)=> {
        const da = distanceKm(userLocation.lat, userLocation.lng, a.lat, a.lng);
        const db = distanceKm(userLocation.lat, userLocation.lng, b.lat, b.lng);
        return da - db;
      });
    } else if (sortBy === "latest") {
      result.sort((a,b) => {
        const ta = a.primaryEvent.createdAt ? (a.primaryEvent.createdAt.seconds ? a.primaryEvent.createdAt.toDate() : new Date(a.primaryEvent.createdAt)) : new Date(0);
        const tb = b.primaryEvent.createdAt ? (b.primaryEvent.createdAt.seconds ? b.primaryEvent.createdAt.toDate() : new Date(b.primaryEvent.createdAt)) : new Date(0);
        return tb - ta;
      });
    }

    return result;
  }, [allEvents, searchText, categoryFilter, sortBy, userLocation]);

  const visible = groupedAndFiltered.slice(0, visibleCount);

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: 12 }}>
      <Navbar
        onSearch={(text) => { setSearchText(text); setVisibleCount(8); }}
      />

      <div style={{ marginTop: 70 }} />

      {/* HOT 배너 */}
      <section style={{ marginTop: 6 }}>
        <HomeBanner items={hotItems} />
      </section>

      {/* 필터 / 정렬 / 지도 링크 (모바일 최적화 UI) */}
      <section style={{ 
        marginTop: 12, 
        display: "flex", 
        gap: 8, 
        alignItems: "center",
        flexWrap: 'wrap', // 모바일에서 공간 부족 시 줄바꿈
        justifyContent: 'space-between' 
      }}>
        
        {/* **(수정됨)** 카테고리 드롭다운 (CategoryAccordion 대신 직접 구현) */}
        <select
          value={categoryFilter}
          onChange={(e) => handleCategoryFilter(e.target.value)}
          style={{ 
            padding: "8px 10px", 
            borderRadius: 8, 
            border: "1px solid #007aff", 
            backgroundColor: categoryFilter === "" ? "#e8f2ff" : "#fff",
            cursor: "pointer",
            flexGrow: 1, // 공간 채우기
            minWidth: 90,
            fontWeight: 700
          }}
        >
          <option value="">전체보기 (분류)</option>
          {distinctCategories.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <Link href="/map" style={{
          padding: "8px 10px",
          borderRadius: 8,
          background: "#fff",
          border: "1px solid #ccc",
          textDecoration: "none",
          display: "inline-block",
          minWidth: 76,
          textAlign: "center",
          fontWeight: 700,
          boxShadow: "0 2px 6px rgba(0,0,0,0.06)"
        }}>
          지도보기
        </Link>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{ 
            padding: "8px 10px", 
            borderRadius: 8, 
            border: "1px solid #ddd",
            flexGrow: 1, // 공간 채우기
            minWidth: 100,
          }}
        >
          <option value="latest">최신 등록순</option>
          <option value="lowPrice">낮은 가격순</option>
          <option value="highPrice">높은 가격순</option>
          <option value="distance">거리순 (내 위치)</option>
          {/* <option value="rating">별점순</option> (기능 구현 안 됨, 일단 유지) */}
          {/* <option value="reviews">리뷰 많은순</option> (기능 구현 안 됨, 일단 유지) */}
        </select>
      </section>

      {/* 이벤트 목록 (한 줄에 2개) */}
      <section style={{ marginTop: 12 }}>
        <EventList
          groups={visible}
          allCount={groupedAndFiltered.length}
          loadMore={() => setVisibleCount((v)=>v+8)}
          // distinctCategories와 onCategoryChange는 이제 EventList 내부 CategoryAccordion 대신 상단 select에서 처리
        />
      </section>

      <Footer />
    </div>
  );
}