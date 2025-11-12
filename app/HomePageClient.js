// app/HomePageClient.js
"use client";

import { useEffect, useState, useMemo } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HomeBanner from "./components/HomeBanner";
import EventList from "./components/EventList";
import Link from "next/link";
import { collection, getDocs, query, doc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { db } from "../firebase"; // 경로는 프로젝트 구조에 맞게 확인하세요.
// import { auth } from "../firebase"; // 좋아요 기능을 위한 인증 모듈은 현재 코드에 없으므로 주석 처리합니다.

export default function HomePageClient() {
  const [allEvents, setAllEvents] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortBy, setSortBy] = useState("latest");
  const [userLocation, setUserLocation] = useState(null);
  const [visibleCount, setVisibleCount] = useState(8);
  const [distinctCategories, setDistinctCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // (추가) 좋아요 상태 관리 (Key: eventId, Value: boolean)
  // 실제 연동 시에는 'userId_eventId' 또는 'eventId'를 기준으로 DB에서 좋아요 목록을 가져와야 합니다.
  // 여기서는 간단한 In-Memory 상태로 구현하고, EventItem/HomeBanner의 ID를 키로 사용합니다.
  const [userLikes, setUserLikes] = useState({}); 
  
  // (추가) 좋아요 토글 함수 (실제 DB 연동은 생략하고 상태만 변경합니다.)
  const toggleLike = (eventId) => {
    // const userId = auth.currentUser?.uid; // 실제 연동 시 필요
    // if (!userId) { /* 로그인 요청 */ return; } 
    
    setUserLikes(prev => ({
      ...prev,
      [eventId]: !prev[eventId]
    }));
    
    // DB 업데이트 로직 (주석 처리)
    /*
    const eventRef = doc(db, "memos", eventId);
    if (!userLikes[eventId]) {
      // 좋아요 추가 (DB에 userId를 저장)
      updateDoc(eventRef, { likedBy: arrayUnion(userId) });
    } else {
      // 좋아요 제거
      updateDoc(eventRef, { likedBy: arrayRemove(userId) });
    }
    */
  };

  const handleCategoryFilter = (category) => {
    setCategoryFilter(category);
    setVisibleCount(8);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const q = query(collection(db, "memos"));
        const snap = await getDocs(q);
        const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setAllEvents(arr);

        const cats = Array.from(new Set(arr.map((a) => (a.category || "").trim()).filter(Boolean)));
        setDistinctCategories(cats);
        
        // (추가) 실제 좋아요 연동 시: 여기서 사용자 좋아요 목록을 가져와 userLikes 상태를 채워야 합니다.

      } catch (e) {
        console.error("fetch events error", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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

  // HOT (isHot true)는 항상 전체 목록 중 isHot=true인 항목으로 필터링
  const hotItems = useMemo(() => allEvents.filter((e) => e.isHot === true), [allEvents]);

  // 필터링 및 그룹화 로직
  const groupedAndFiltered = useMemo(() => {
    const filterText = (searchText || "").trim().toLowerCase();
    let arr = allEvents.filter((e) => {
      // 1. 기간 만료 제외
      if (e.endDate) {
        const end = new Date(e.endDate + "T23:59:59");
        if (end < new Date()) return false;
      }

      // **(수정)** 2. 카테고리 필터링 (HOT 이벤트를 제외한 일반 목록만 필터링)
      // HOT 이벤트는 배너에 별도로 표시되므로, 일반 목록에서는 제외
      if (e.isHot === true) return false; 
      
      if (categoryFilter) {
        if (!e.category) return false;
        if ((e.category || "").trim() !== categoryFilter) return false;
      }
      
      // 3. 검색어 필터링
      if (filterText) {
        const matchesStore = e.storeName && e.storeName.toLowerCase().includes(filterText);
        const matchesKeyword = e.keyword && e.keyword.toLowerCase().includes(filterText);
        return matchesStore || matchesKeyword;
      }
      
      // 검색어/카테고리 필터링을 통과하고 HOT 이벤트가 아닌 항목
      return true;
    });

    // group by storeName + lat + lng (로직 유지)
    const groups = {};
    arr.forEach((ev) => {
      const key = `${(ev.storeName||"").trim()}__${ev.lat}__${ev.lng}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(ev);
    });

    // Choose primary event (로직 유지)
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

    // apply sortBy to result groups (로직 유지)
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

      {/* HOT 배너 (좋아요 로직 전달) */}
      <section style={{ marginTop: 6 }}>
        <HomeBanner items={hotItems} userLikes={userLikes} toggleLike={toggleLike} />
      </section>

      {/* 필터 / 정렬 / 지도 링크 */}
      <section style={{ 
        marginTop: 12, 
        display: "flex", 
        gap: 8, 
        alignItems: "center",
        flexWrap: 'wrap',
        justifyContent: 'space-between' 
      }}>
        
        {/* 카테고리 드롭다운 */}
        <select
          value={categoryFilter}
          onChange={(e) => handleCategoryFilter(e.target.value)}
          style={{ 
            padding: "8px 10px", 
            borderRadius: 8, 
            border: "1px solid #007aff", 
            backgroundColor: categoryFilter === "" ? "#e8f2ff" : "#fff",
            cursor: "pointer",
            flexGrow: 1,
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
            flexGrow: 1,
            minWidth: 100,
          }}
        >
          <option value="latest">최신 등록순</option>
          <option value="lowPrice">낮은 가격순</option>
          <option value="highPrice">높은 가격순</option>
          <option value="distance">거리순 (내 위치)</option>
          <option value="rating">별점순</option>
          <option value="reviews">리뷰 많은순</option>
        </select>
      </section>

      {/* 이벤트 목록 (좋아요 로직 전달) */}
      <section style={{ marginTop: 12 }}>
        <EventList
          groups={visible}
          allCount={groupedAndFiltered.length}
          loadMore={() => setVisibleCount((v)=>v+8)}
          userLikes={userLikes} 
          toggleLike={toggleLike}
        />
      </section>

      <Footer />
    </div>
  );
}