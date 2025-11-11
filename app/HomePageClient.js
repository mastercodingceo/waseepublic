// app/page.js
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
  const [categoryFilter, setCategoryFilter] = useState(""); // empty means no filter
  const [sortBy, setSortBy] = useState("latest"); // latest, lowPrice, highPrice, distance, rating, reviews
  const [userLocation, setUserLocation] = useState(null);
  const [visibleCount, setVisibleCount] = useState(8);
  const [distinctCategories, setDistinctCategories] = useState([]);
  const [loading, setLoading] = useState(true);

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
  //  - Filter by categoryFilter and searchText
  //  - Group by same storeName + lat + lng: for grid we show one card per group (primary event is shortest-duration)
  const groupedAndFiltered = useMemo(() => {
    // raw filter first
    const filterText = (searchText || "").trim().toLowerCase();
    let arr = allEvents.filter((e) => {
      // exclude expired by default
      if (e.endDate) {
        const end = new Date(e.endDate + "T23:59:59");
        if (end < new Date()) return false;
      }
      if (categoryFilter) {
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

    // For each group choose primary event: the one with shortest duration (endDate - startDate),
    // if dates missing, fallback to earliest endDate or createdAt.
    const result = Object.keys(groups).map((k) => {
      const items = groups[k];

      // compute duration days (if both dates exist)
      const computeDuration = (it) => {
        if (it.startDate && it.endDate) {
          const s = new Date(it.startDate);
          const e = new Date(it.endDate);
          return Math.max(0, Math.ceil((e - s) / (1000 * 60 * 60 * 24)));
        }
        if (it.endDate) {
          // treat as short if end near
          return 1;
        }
        return 999999;
      };

      // pick min duration; tie-break: latest createdAt -> show recent? We'll pick min duration then earliest endDate
      const sorted = items.slice().sort((a, b) => {
        const da = computeDuration(a);
        const db = computeDuration(b);
        if (da !== db) return da - db;
        // tie-breaker: earlier endDate first
        if (a.endDate && b.endDate) return new Date(a.endDate) - new Date(b.endDate);
        // fallback createdAt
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
          // show soonest-ending first in modal
          if (a.endDate && b.endDate) return new Date(a.endDate) - new Date(b.endDate);
          if (a.endDate) return -1;
          if (b.endDate) return 1;
          return 0;
        })
      };
    });

    // apply sortBy to result groups (we'll use primaryEvent fields)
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
        // home click handled inside Navbar -> Link("/")
      />

      <div style={{ marginTop: 70 }} /> {/* 네비 고정 대비 여백 */}

      {/* HOT 배너 (정중앙, 빨간색) */}
      <section style={{ marginTop: 6 }}>
        <HomeBanner items={hotItems} />
      </section>

      {/* 필터 / 정렬 / 지도 링크 */}
      <section style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {/* 전체보기 토글: 클릭하면 분류 항목들이 아래로 펼쳐짐 (handled inside EventList via prop) */}
          {/* We'll show a basic button that toggles category visibility inside EventList; keep here a "전체보기" quick button */}
          <button
            onClick={() => { setCategoryFilter(""); setVisibleCount(8); }}
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              border: categoryFilter === "" ? "2px solid #007aff" : "1px solid #ddd",
              background: categoryFilter === "" ? "#e8f2ff" : "#fff",
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(0,0,0,0.06)"
            }}
          >
            전체보기
          </button>

          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            <Link href="/map" style={{
              padding: "8px 10px",
              borderRadius: 8,
              background: "#fff",
              border: "1px solid #ccc",
              textDecoration: "none",
              display: "inline-block",
              minWidth: 76,
              textAlign: "center"
            }}>
              지도보기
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
        </div>
      </section>

      {/* 이벤트 목록 (한 줄에 2개) */}
      <section style={{ marginTop: 12 }}>
        <EventList
          groups={visible}
          allCount={groupedAndFiltered.length}
          loadMore={() => setVisibleCount((v)=>v+8)}
          distinctCategories={distinctCategories}
        />
      </section>

      <Footer />
    </div>
  );
}
