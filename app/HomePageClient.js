// app/HomePageClient.js
"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HomeBanner from "./components/HomeBanner";
import EventList from "./components/EventList";
import Link from "next/link";
import { collection, getDocs, query, deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebase";

export default function HomePageClient() {
  const [allEvents, setAllEvents] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(""); // empty => 전체
  const [sortBy, setSortBy] = useState("latest"); // latest, lowPrice, highPrice, distance
  const [statusFilter, setStatusFilter] = useState("all"); // all, ongoing, expired
  const [userLocation, setUserLocation] = useState(null);
  const [visibleCount, setVisibleCount] = useState(8);
  const [distinctCategories, setDistinctCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // liked memos state (Set)
  const [likedMemos, setLikedMemos] = useState(new Set());
  const [showOnlyLiked, setShowOnlyLiked] = useState(false);

  // load likes from localStorage & listen to storage events
  useEffect(() => {
    const stored = localStorage.getItem('wasee_likes');
    if (stored) {
      try {
        setLikedMemos(new Set(JSON.parse(stored)));
      } catch (e) { console.error(e); }
    }
    const onStorage = (ev) => {
      if (ev.key === 'wasee_likes') {
        try {
          setLikedMemos(new Set(JSON.parse(ev.newValue || "[]")));
        } catch (e) {}
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persistLikes = useCallback((set) => {
    const arr = Array.from(set);
    localStorage.setItem('wasee_likes', JSON.stringify(arr));
    // also update state
    setLikedMemos(new Set(arr));
  }, []);

  const toggleLike = useCallback((id) => {
    setLikedMemos(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      persistLikes(next);
      return next;
    });
  }, [persistLikes]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const q = query(collection(db, "memos"));
        const snap = await getDocs(q);
        const arr = snap.docs.map((d) => {
          const data = d.data();
          // normalize createdAt to Date
          return { id: d.id, ...data };
        });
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

  // HOT items (isHot true)
  const hotItems = useMemo(() => allEvents.filter((e) => e.isHot === true), [allEvents]);

  // grouped & filtered
  const groupedAndFiltered = useMemo(() => {
    const filterText = (searchText || "").trim().toLowerCase();

    // status helper
    const isExpired = (e) => {
      if (!e.endDate) return false;
      const end = new Date(e.endDate + "T23:59:59");
      return end < new Date();
    };

    let arr = allEvents.filter((e) => {
      // category filter (apply to all)
      if (categoryFilter) {
        if (!e.category) return false;
        if ((e.category || "").trim() !== categoryFilter) return false;
      }

      // status filter
      if (statusFilter === "ongoing") {
        if (isExpired(e)) return false;
      } else if (statusFilter === "expired") {
        if (!isExpired(e)) return false;
      }

      // search text
      if (filterText) {
        const matchesStore = e.storeName && e.storeName.toLowerCase().includes(filterText);
        const matchesKeyword = e.keyword && e.keyword.toLowerCase().includes(filterText);
        if (!matchesStore && !matchesKeyword) return false;
      }

      // showOnlyLiked
      if (showOnlyLiked) {
        if (!likedMemos.has(e.id)) return false;
      }

      return true;
    });

    // group by storeName + lat + lng
    const groups = {};
    arr.forEach((ev) => {
      const key = `${(ev.storeName||"").trim()}__${ev.lat}__${ev.lng}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(ev);
    });

    const result = Object.keys(groups).map((k) => {
      const items = groups[k];

      const computeDuration = (it) => {
        if (it.startDate && it.endDate) {
          const s = new Date(it.startDate);
          const e = new Date(it.endDate);
          return Math.max(0, Math.ceil((e - s) / (1000 * 60 * 60 * 24)));
        }
        if (it.endDate) return 1;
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

    // sort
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
  }, [allEvents, searchText, categoryFilter, sortBy, userLocation, likedMemos, showOnlyLiked, statusFilter]);

  const visible = groupedAndFiltered.slice(0, visibleCount);

  // handle show all (reset filters)
  const handleShowAll = () => {
    setSearchText("");
    setCategoryFilter("");
    setShowOnlyLiked(false);
    setStatusFilter("all");
    setVisibleCount(8);
  };

  // admin helper: remove expired (not necessary for home, but expose UI)
  const deleteExpiredFromClient = async () => {
    // This will just refetch after deletion; actual deletion should be done from admin page
    try {
      const today = new Date().toISOString().split('T')[0];
      const snapshot = await getDocs(collection(db, "memos"));
      const deletions = [];
      snapshot.forEach((d) => {
        const data = d.data();
        if (data.endDate && data.endDate < today) {
          deletions.push(deleteDoc(doc(db, "memos", d.id)));
        }
      });
      await Promise.all(deletions);
      // refresh
      const snap2 = await getDocs(collection(db, "memos"));
      setAllEvents(snap2.docs.map(d=>({id:d.id,...d.data()})));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: 12 }}>
      <Navbar onSearch={(text) => { setSearchText(text); setVisibleCount(8); }} />
      <div style={{ marginTop: 70 }} />

      <section style={{ marginTop: 6 }}>
        <HomeBanner items={hotItems} likedMemos={likedMemos} toggleLike={toggleLike} />
      </section>

      {/* controls: 전체보기(분류) | 찜한행사 | 지도보기 | 정렬(상태포함) */}
      <section style={{
        marginTop: 12,
        display: "flex",
        gap: 8,
        alignItems: "center",
        flexWrap: 'wrap',
        justifyContent: 'space-between'
      }}>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setVisibleCount(8); }}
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

        <button onClick={() => { setShowOnlyLiked(prev => !prev); setVisibleCount(8); }} style={{
          padding: "8px 10px",
          borderRadius: 8,
          background: showOnlyLiked ? "#ffc107" : "#fff",
          border: "1px solid #ccc",
          minWidth: 96,
          textAlign: "center",
          fontWeight: 700,
          cursor: "pointer"
        }}>
          ❤️ 찜한행사
        </button>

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

        <div style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 120 }}>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              border: "1px solid #ddd",
              minWidth: 100
            }}
          >
            <option value="latest">최신 등록순</option>
            <option value="lowPrice">낮은 가격순</option>
            <option value="highPrice">높은 가격순</option>
            <option value="distance">거리순 (내 위치)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setVisibleCount(8); }}
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              border: "1px solid #ddd",
              minWidth: 120
            }}
          >
            <option value="all">전체행사</option>
            <option value="ongoing">진행중행사</option>
            <option value="expired">마감된행사</option>
          </select>
        </div>
      </section>

      <section style={{ marginTop: 12 }}>
        <EventList
          groups={visible}
          allCount={groupedAndFiltered.length}
          loadMore={() => setVisibleCount((v)=>v+8)}
          likedMemos={likedMemos}
          toggleLike={toggleLike}
        />
      </section>

      <Footer />
    </div>
  );
}
