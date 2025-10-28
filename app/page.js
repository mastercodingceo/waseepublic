"use client";

import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase"; // firebase.js 경로 확인

import React, { useEffect, useState, useRef } from "react";

export default function Home() {
  const [map, setMap] = useState(null);
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [input, setInput] = useState({ keyword: "", message: "" });
  const [markers, setMarkers] = useState([]); // { id, marker, memos: [], overlay }
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchKeywordInput, setSearchKeywordInput] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("전체"); // 👈 1. 카테고리 State 추가
  const [categories, setCategories] = useState(["전체"]);
  const mapRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);

  const escapeHtml = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkSize = () => setIsMobile(window.innerWidth < 600);
  checkSize();
  window.addEventListener("resize", checkSize)

    const scriptId = "kakao-map-sdk";
    if (!document.getElementById(scriptId)) {
      const s = document.createElement("script");
      s.id = scriptId;
      s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_KEY}&autoload=false`;
      s.async = true;
      document.head.appendChild(s);
      s.onload = () => initAfterSdk();
    } else initAfterSdk();

    function initAfterSdk() {
      window.kakao.maps.load(() => {
        navigator.geolocation.getCurrentPosition(
          (pos) => createMap(pos.coords.latitude, pos.coords.longitude),
          () => createMap(37.5665, 126.978)
        );
      });
    }

    async function createMap(lat, lng) {
      const container = document.getElementById("map");
      const options = { center: new window.kakao.maps.LatLng(lat, lng), level: 3 };
      const mapObj = new window.kakao.maps.Map(container, options);
      setMap(mapObj);
      mapRef.current = mapObj;

      // 클릭 위치 선택
      window.kakao.maps.event.addListener(mapObj, "click", (mouseEvent) => {
        setSelectedPosition(mouseEvent.latLng);
      });

      // Firestore 메모 불러오기
      const snapshot = await getDocs(collection(db, "memos"));
      const loadedMarkers = [];
      const allCategories = new Set(["전체"]);

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const position = new window.kakao.maps.LatLng(data.lat, data.lng);
        const marker = new window.kakao.maps.Marker({ position, map: mapObj });

        if(data.category && data.category.trim()) {
            allCategories.add(data.category.trim());
        }

        const entry = {
          id: `${data.lat}-${data.lng}`,
          marker,
          memos: [{ id: docSnap.id, category: data.category || '', keyword: data.keyword, message: data.message }],
          overlay: null,
        };

        window.kakao.maps.event.addListener(marker, "click", () => renderOverlay(entry));
        loadedMarkers.push(entry);
      });

      setMarkers(loadedMarkers);
      setCategories(Array.from(allCategories).sort());
    }
  }, []);

  const renderOverlay = (markerEntry, filteredMemos = null) => {
    if (!map) return;

    if (markerEntry.overlay) {
      markerEntry.overlay.setMap(null);
      markerEntry.overlay = null;
    }

    const memosToShow = filteredMemos ?? markerEntry.memos;
    if (!memosToShow || memosToShow.length === 0) return;

    const container = document.createElement("div");
    container.style.minWidth = "220px";
    container.style.background = "white";
    container.style.border = "1px solid #ddd";
    container.style.borderRadius = "8px";
    container.style.padding = "8px";
    container.style.boxShadow = "0 6px 18px rgba(0,0,0,0.12)";
    container.style.fontSize = "13px";

    memosToShow.forEach((m) => {
      const memoDiv = document.createElement("div");
      memoDiv.style.display = "flex";
      memoDiv.style.alignItems = "center";
      memoDiv.style.justifyContent = "space-between";
      memoDiv.style.marginBottom = "6px";

      const textDiv = document.createElement("div");
      textDiv.style.wordBreak = "break-word";
      textDiv.innerHTML = `<strong>${escapeHtml(m.keyword)}</strong><div>${escapeHtml(m.message)}</div>`;

      memoDiv.appendChild(textDiv);
      container.appendChild(memoDiv);
    });

    const overlay = new window.kakao.maps.CustomOverlay({
      content: container,
      position: markerEntry.marker.getPosition(),
      yAnchor: 1.1,
    });
    overlay.setMap(map);
    markerEntry.overlay = overlay;
  };

  useEffect(() => {
    if (!map) return;
    markers.forEach((entry) => {
      const isCategoryMatch = selectedCategory === "전체" || 
                                entry.memos.some(m => m.category === selectedCategory);
      
      const isKeywordMatch = !searchKeyword || 
                                entry.memos.some(m => m.keyword.includes(searchKeyword));

      const memosToShow = entry.memos.filter((m) => {
          const categoryMatch = selectedCategory === "전체" || m.category === selectedCategory;
          const keywordMatch = !searchKeyword || m.keyword.includes(searchKeyword);
          return categoryMatch && keywordMatch;
      });

      if (memosToShow.length > 0) {
        entry.marker.setMap(map);
        renderOverlay(entry, memosToShow);
      } else {
        entry.marker.setMap(null);
        if (entry.overlay) entry.overlay.setMap(null);
      }
    });
  }, [markers, searchKeyword, selectedCategory, map]);

  const handleSearch = () => setSearchKeyword(searchKeyword.trim());
  const handleShowAll = () => {
    setSearchKeyword("");
    setSearchKeywordInput("");
setSelectedCategory("전체"); // 👈 카테고리 기능 추가 시 함께 추가
  };
  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ textAlign: "center", marginTop: 8 }}>WASEE 내 주변 할인 정보</h2>

      <div style={{ textAlign: "center", marginTop: 12 }}>

  <div style={{ 
    display: 'flex', 
    justifyContent: 'center', 
    gap: 8, 
    marginBottom: isMobile ? 8 : 0 // 모바일 여백 유지
  }}>
  <input
    type="text"
    placeholder="검색 키워드"
    value={searchKeyword}
    onChange={(e) => setSearchKeyword(e.target.value)}
    style={{
      padding: 8,
      width: 160,
      marginBottom: isMobile ? 8 : 0, // 모바일이면 input 아래 공간
      borderRadius: 6,
      border: "1px solid #ccc",
    }}
  />
  <select // 👈 드롭다운 추가
      value={selectedCategory}
      onChange={(e) => setSelectedCategory(e.target.value)}
      style={{
        padding: 8,
        width: 100, // 👈 너비 조정
        borderRadius: 6,
        border: "1px solid #ccc",
        height: '40px', // 버튼 높이와 맞춤
      }}
    >
      {categories.map((cat) => (
        <option key={cat} value={cat}>
          {cat}
        </option>
      ))}
    </select>
  </div>
  <div
    style={{
      display: "flex",
      flexDirection: "row", // 모바일이면 나란히
      justifyContent: "center",
      gap: 8,
    }}
  >
    <button
      onClick={handleSearch}
      style={{
        padding: "8px 12px",
        background: "#007aff",
        color: "white",
        border: "none",
        borderRadius: 6,
      }}
    >
      검색
    </button>
    <button
      onClick={handleShowAll}
      style={{
        padding: "8px 12px",
        background: "#28a745",
        color: "white",
        border: "none",
        borderRadius: 6,
      }}
    >
      전체
    </button>
  </div>
</div>


      <div
        id="map"
        style={{
          width: "100%",
          height: 520,
          marginTop: 12,
          borderRadius: 8,
        }}
      />
    </div>
  );
}
