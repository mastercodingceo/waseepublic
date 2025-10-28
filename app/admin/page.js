"use client";

import { collection, doc, setDoc, deleteDoc, getDocs } from "firebase/firestore";
import { db } from "../../firebase";

import React, { useEffect, useState, useRef } from "react";

export default function Home() {
  const [map, setMap] = useState(null);
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [input, setInput] = useState({ category: "", keyword: "", message: "" });
  const [markers, setMarkers] = useState([]); // { id, marker, memos: [], overlay }
  const [searchKeyword, setSearchKeyword] = useState("");
  const mapRef = useRef(null);

  const genMemoId = () =>
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

  const escapeHtml = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  useEffect(() => {
    if (typeof window === "undefined") return;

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

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const position = new window.kakao.maps.LatLng(data.lat, data.lng);
        const marker = new window.kakao.maps.Marker({ position, map: mapObj });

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
      textDiv.innerHTML = `
        ${m.category ? `[${escapeHtml(m.category)}] ` : ''} 
        <strong>${escapeHtml(m.keyword)}</strong>
        <div>${escapeHtml(m.message)}</div>
      `;

      const delBtn = document.createElement("button");
      delBtn.textContent = "✖";
      delBtn.title = "삭제";
      delBtn.style.border = "none";
      delBtn.style.background = "#f5f5f5";
      delBtn.style.padding = "4px 6px";
      delBtn.style.borderRadius = "6px";
      delBtn.style.cursor = "pointer";
      delBtn.style.color = "#666";

      delBtn.onclick = async () => {
        try {
          // Firestore 삭제
          await deleteDoc(doc(db, "memos", m.id));

          // 로컬 상태 삭제
          setMarkers((prev) =>
            prev.map((entry) => {
              if (entry.id !== markerEntry.id) return entry;
              return { ...entry, memos: entry.memos.filter((mm) => mm.id !== m.id) };
            })
          );

          // overlay 갱신
          renderOverlay(markerEntry);

        } catch (error) {
          console.error("Firestore 삭제 중 오류:", error);
        }
      };

      memoDiv.appendChild(textDiv);
      memoDiv.appendChild(delBtn);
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
      const memosToShow = searchKeyword
        ? entry.memos.filter((m) => m.keyword.includes(searchKeyword))
        : entry.memos;

      if (memosToShow.length > 0) {
        entry.marker.setMap(map);
        renderOverlay(entry, memosToShow);
      } else {
        entry.marker.setMap(null);
        if (entry.overlay) entry.overlay.setMap(null);
      }
    });
  }, [markers, searchKeyword, map]);

  const handleAddMarker = async () => {
    if (!selectedPosition) return alert("지도에서 위치를 먼저 선택하세요");
    if (!input.keyword.trim() || !input.message.trim())
      return alert("키워드와 내용을 모두 입력하세요");

    const posKey = `${selectedPosition.getLat()}-${selectedPosition.getLng()}`;
    const newMemo = {
      id: genMemoId(),
      category: input.category.trim(),
      keyword: input.keyword.trim(),
      message: input.message.trim(),
      lat: selectedPosition.getLat(),
      lng: selectedPosition.getLng(),
      createdAt: new Date(),
    };

    const found = markers.find((m) => m.id === posKey);
    if (found) {
      found.memos.push(newMemo);
      setMarkers((prev) =>
        prev.map((m) =>
          m.id === posKey ? { ...m, memos: [...m.memos] } : m
        )
      );
      if (found.overlay) renderOverlay(found);
    } else {
      const marker = new window.kakao.maps.Marker({
        position: selectedPosition,
        map,
      });
      const entry = { id: posKey, marker, memos: [newMemo], overlay: null };

      window.kakao.maps.event.addListener(marker, "click", () =>
        renderOverlay(entry)
      );
      setMarkers((prev) => [...prev, entry]);
    }

    try {
      await setDoc(doc(db, "memos", newMemo.id), newMemo);
      console.log("메모가 Firestore에 저장되었습니다!");
    } catch (error) {
      console.error("Firestore 저장 중 오류:", error);
    }

    setInput({ keyword: "", message: "" });
  };

  const handleSearch = () => setSearchKeyword(searchKeyword.trim());
  const handleShowAll = () => setSearchKeyword("");

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ textAlign: "center", marginTop: 8 }}>내 위치 주변 지도 (CustomOverlay)</h2>

      <div style={{ textAlign: "center", marginTop: 12 }}>
        <input
          type="text"
          placeholder="검색 키워드"
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          style={{ padding: 8, width: 220, marginRight: 8, borderRadius: 6, border: "1px solid #ccc" }}
        />
        <button onClick={handleSearch} style={{ padding: "8px 12px", marginRight: 8, background: "#007aff", color: "white", border: "none", borderRadius: 6 }}>
          검색
        </button>
        <button onClick={handleShowAll} style={{ padding: "8px 12px", background: "#28a745", color: "white", border: "none", borderRadius: 6 }}>
          전체
        </button>
      </div>

      <div id="map" style={{ width: "100%", height: 520, marginTop: 12, borderRadius: 8 }} />

      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 12 }}>
        <input
          type="text"
          placeholder="분류 (예: 학원)" // 👈 분류 입력창 추가
          value={input.category}
          onChange={(e) => setInput({ ...input, category: e.target.value })}
          style={{ padding: 8, width: 100, borderRadius: 6, border: "1px solid #ccc" }} // 👈 크기 조정
        />
        <input
          type="text"
          placeholder="키워드"
          value={input.keyword}
          onChange={(e) => setInput({ ...input, keyword: e.target.value })}
          style={{ padding: 8, width: 100, borderRadius: 6, border: "1px solid #ccc" }} // 👈 크기 조정
        />
        <input
          type="text"
          placeholder="내용"
          value={input.message}
          onChange={(e) => setInput({ ...input, message: e.target.value })}
          style={{ padding: 8, width: 220, borderRadius: 6, border: "1px solid #ccc" }} // 👈 크기 조정
        />
        <button onClick={handleAddMarker} style={{ padding: "8px 14px", background: "#007aff", color: "white", border: "none", borderRadius: 6 }}>
          입력
        </button>
      </div>
    </div>
  );
}
