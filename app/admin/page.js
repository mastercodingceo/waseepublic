"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { collection, doc, setDoc, deleteDoc, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import { useRouter } from "next/navigation";
//import React, { useEffect, useState, useRef, useCallback } from "react";


export default function Home() {
  const [map, setMap] = useState(null);
  const [selectedPosition, setSelectedPosition] = useState(null);
  // 🔥 [수정] storeName 필드 추가
  const [input, setInput] = useState({ storeName: "", category: "", keyword: "", message: "", startDate: '', endDate: '' }); 
  const [markers, setMarkers] = useState([]); // { id, marker, memos: [], overlay, clickHandler } 
  const [searchKeyword, setSearchKeyword] = useState("");
  const mapRef = useRef(null);
  const router = useRouter(); 

  const [isChecked, setIsChecked] = useState(false);

  const escapeHtml = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  const renderOverlay = useCallback((markerEntry, filteredMemos = null) => {
    if (!map) return;

    if (markerEntry.overlay) {
      markerEntry.overlay.setMap(null);
      markerEntry.overlay = null;
    }

    const memosToShow = filteredMemos ?? markerEntry.memos;
    if (!memosToShow || memosToShow.length === 0) {
        if (markerEntry.overlay) markerEntry.overlay.setMap(null);
        return;
    }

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
      memoDiv.style.alignItems = "flex-start"; // flex-start로 변경하여 텍스트 정렬 유지
      memoDiv.style.justifyContent = "space-between";
      memoDiv.style.marginBottom = "6px";
      memoDiv.style.paddingBottom = "6px";
      memoDiv.style.borderBottom = "1px solid #f0f0f0";


      const textDiv = document.createElement("div");
      textDiv.style.wordBreak = "break-word";
      textDiv.style.flexGrow = 1;

      // 🔥 [수정] storeName 추가 및 기존 필드 내용 포함
      textDiv.innerHTML = `
        <div style="font-weight: bold; color: #007aff; margin-bottom: 4px;">
            ${m.storeName ? `🏬 ${escapeHtml(m.storeName)}` : '❌ 업체명 미입력'} 
        </div>
        <div style="margin-bottom: 2px;">
            ${m.category ? `[${escapeHtml(m.category)}] ` : ''} 
            <strong>${escapeHtml(m.keyword)}</strong>
        </div>
        <div style="color: #666;">${escapeHtml(m.message)}</div>
        <div style="font-size: 11px; color: #888; margin-top: 4px;">
            ${m.startDate && m.endDate 
              ? `기간: ${m.startDate.replace(/-/g, '.')} ~ ${m.endDate.replace(/-/g, '.')}`
              : `<span style="color: #dc3545; font-weight: bold;">기간 미입력</span>`}
        </div>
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
      delBtn.style.marginLeft = "8px";
      delBtn.style.alignSelf = 'flex-start'; // 버튼을 맨 위에 정렬

      delBtn.onclick = async () => {
        try {
          // Firestore 삭제
          await deleteDoc(doc(db, "memos", m.id));

          // 로컬 상태 삭제
          setMarkers((prev) => {
              const nextMarkers = prev.map((entry) => {
                  if (entry.id !== markerEntry.id) return entry;
                  const updatedMemos = entry.memos.filter((mm) => mm.id !== m.id);
                  // 메모가 0개가 되면 마커도 제거
                  if (updatedMemos.length === 0) {
                      entry.marker.setMap(null); // 지도에서 마커 제거
                      return null; 
                  }
                  return { ...entry, memos: updatedMemos };
              }).filter(Boolean); // null (제거된 마커)을 제외

              return nextMarkers;
          });


          // overlay 갱신 (메모가 남아있다면)
          const remainingMemos = markerEntry.memos.filter((mm) => mm.id !== m.id);
          if (remainingMemos.length > 0) {
            // 삭제된 메모를 제외한 나머지 메모로 오버레이 갱신
            renderOverlay({ ...markerEntry, memos: remainingMemos }); 
          } else if (markerEntry.overlay) {
            // 남은 메모가 없으면 오버레이 닫기
            markerEntry.overlay.setMap(null);
            markerEntry.overlay = null;
          }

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
  }, [map, setMarkers]);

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
      const memosByPos = {}; 

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const posKey = `${data.lat}-${data.lng}`; // 위치 키 생성
        
        const newMemo = { 
            id: docSnap.id, 
            // 🔥 [추가] storeName 필드 로드
            storeName: data.storeName || '', 
            category: data.category || '', 
            keyword: data.keyword, 
            message: data.message,
            startDate: data.startDate || '',
            endDate: data.endDate || '' 
        };

        if (memosByPos[posKey]) {
            memosByPos[posKey].memos.push(newMemo);
        } else {
            const position = new window.kakao.maps.LatLng(data.lat, data.lng);
            const marker = new window.kakao.maps.Marker({ position, map: mapObj });

            memosByPos[posKey] = {
              id: posKey,
              marker,
              memos: [newMemo],
              overlay: null,
              clickHandler: null, 
            };
        }
      });
      
      setMarkers(Object.values(memosByPos)); 
    }
  }, []);


  // 마커 필터링 및 클릭 리스너 등록 useEffect
  useEffect(() => {
    if (!map) return;

    // 오버레이 열기/닫기 헬퍼 함수
    const toggleOverlay = (entry, memosToShow) => {
      if (entry.overlay) {
        entry.overlay.setMap(null);
        entry.overlay = null;
      } else {
        // 관리자 화면은 필터링된 메모 전체를 보여줌
        renderOverlay(entry, memosToShow); 
      }
    };

    const searchKeywordLower = searchKeyword.toLowerCase().trim();

    markers.forEach((entry) => {
      // 🔥 [수정] 검색 키워드를 storeName과 keyword 모두에서 찾도록 변경
      const memosToShow = searchKeyword
        ? entry.memos.filter((m) => 
            (m.storeName && m.storeName.toLowerCase().includes(searchKeywordLower)) || 
            (m.keyword && m.keyword.toLowerCase().includes(searchKeywordLower))
          )
        : entry.memos;

      if (memosToShow.length > 0) {
        entry.marker.setMap(map);
        
        // 1. 기존 리스너 제거
        if (entry.clickHandler) {
            window.kakao.maps.event.removeListener(entry.marker, 'click', entry.clickHandler); 
        }
        
        // 2. 새로운 클릭 핸들러 등록
        entry.clickHandler = () => toggleOverlay(entry, memosToShow);
        window.kakao.maps.event.addListener(entry.marker, "click", entry.clickHandler);

        // 3. 오버레이가 열려있다면 갱신
        if (entry.overlay) {
             renderOverlay(entry, memosToShow);
        }
      } else {
        entry.marker.setMap(null);
        if (entry.overlay) entry.overlay.setMap(null);
      }
    });
  }, [markers, searchKeyword, map, renderOverlay]);


  // 로그인 체크
  useEffect(() => {
    const isLoggedIn = sessionStorage.getItem("adminLoggedIn");
    if (!isLoggedIn) {
      router.push("/admin/login"); // 로그인 안 되어 있으면 로그인 페이지로 이동
    } else {
      setIsChecked(true); // 로그인 확인 완료
    }
  }, [router]);

  if (!isChecked) return null;
  const genMemoId = () =>
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

  
  const handleLogout = () => {
    // 세션 스토리지에서 로그인 상태 제거
    sessionStorage.removeItem("adminLoggedIn");
    // 로그인 페이지로 리디렉션
    router.push("/admin/login");
  };


  const handleAddMarker = async () => {
    if (!selectedPosition) return alert("지도에서 위치를 먼저 선택하세요");
    // 🔥 [수정] storeName 유효성 검사 추가
    if (!input.storeName.trim() || !input.keyword.trim() || !input.message.trim())
      return alert("업체명, 키워드, 내용을 모두 입력하세요"); 
    
    // 🔥 [수정] 날짜 유효성 검사
    if (!input.startDate || !input.endDate) {
        return alert("행사 시작일과 종료일을 모두 입력하세요.");
    }
    // Date 객체로 변환 시 시차 문제 방지
    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (start.getTime() > end.getTime()) {
        return alert("행사 시작일은 종료일보다 빨라야 합니다.");
    }

    const posKey = `${selectedPosition.getLat()}-${selectedPosition.getLng()}`;
    const newMemo = {
      id: genMemoId(),
      // 🔥 [추가] storeName 필드 저장
      storeName: input.storeName.trim(), 
      category: input.category.trim(),
      keyword: input.keyword.trim(),
      message: input.message.trim(),
      lat: selectedPosition.getLat(),
      lng: selectedPosition.getLng(),
      startDate: input.startDate, 
      endDate: input.endDate,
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
      const entry = { id: posKey, marker, memos: [newMemo], overlay: null, clickHandler: null }; 
      setMarkers((prev) => [...prev, entry]);
    }

    try {
      await setDoc(doc(db, "memos", newMemo.id), newMemo);
      console.log("메모가 Firestore에 저장되었습니다!");
    } catch (error) {
      console.error("Firestore 저장 중 오류:", error);
    }

    // 🔥 [수정] 모든 입력 필드 초기화
    setInput({ storeName: "", category: "", keyword: "", message: "", startDate: '', endDate: '' }); 
  };

  const handleSearch = () => setSearchKeyword(searchKeyword.trim());
  const handleShowAll = () => setSearchKeyword("");

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ textAlign: "center", marginTop: 8 }}>관리자 페이지: 할인 정보 등록/삭제</h2>
      <div style={{ textAlign: "right", paddingRight: 12 }}>
        <button 
          onClick={handleLogout} 
          style={{ 
            padding: "6px 10px", 
            background: "#dc3545", 
            color: "white", 
            border: "none", 
            borderRadius: 6, 
            cursor: 'pointer' 
          }}
        >
          로그아웃
        </button>
      </div>
      <div style={{ textAlign: "center", marginTop: 12 }}>
        <input
          type="text"
          placeholder="검색 키워드 (업체명/할인내용)"
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          style={{ padding: 8, width: 260, marginRight: 8, borderRadius: 6, border: "1px solid #ccc" }}
        />
        <button onClick={handleSearch} style={{ padding: "8px 12px", marginRight: 8, background: "#007aff", color: "white", border: "none", borderRadius: 6 }}>
          검색
        </button>
        <button onClick={handleShowAll} style={{ padding: "8px 12px", background: "#28a745", color: "white", border: "none", borderRadius: 6 }}>
          전체
        </button>
      </div>

      <div id="map" style={{ width: "100%", height: 520, marginTop: 12, borderRadius: 8 }} />

      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <input
            type="date"
            value={input.startDate}
            onChange={(e) => setInput({ ...input, startDate: e.target.value })}
            style={{ padding: 8, width: 140, borderRadius: 6, border: "1px solid #ccc" }} 
            title="행사 시작일"
        />
        <input
            type="date"
            value={input.endDate}
            onChange={(e) => setInput({ ...input, endDate: e.target.value })}
            style={{ padding: 8, width: 140, borderRadius: 6, border: "1px solid #ccc" }} 
            title="행사 종료일"
        />
        
        {/* 🔥 [추가] 업체명 입력 필드 */}
        <input
            type="text"
            placeholder="업체명 (필수)" 
            value={input.storeName}
            onChange={(e) => setInput({ ...input, storeName: e.target.value })}
            style={{ padding: 8, width: 140, borderRadius: 6, border: "1px solid #dc3545" }} 
        />
        
        <input
          type="text"
          placeholder="분류 (예: 학원)" 
          value={input.category}
          onChange={(e) => setInput({ ...input, category: e.target.value })}
          style={{ padding: 8, width: 100, borderRadius: 6, border: "1px solid #ccc" }} 
        />
        <input
          type="text"
          placeholder="키워드 (할인 내용)"
          value={input.keyword}
          onChange={(e) => setInput({ ...input, keyword: e.target.value })}
          style={{ padding: 8, width: 100, borderRadius: 6, border: "1px solid #ccc" }} 
        />
        <input
          type="text"
          placeholder="상세 내용"
          value={input.message}
          onChange={(e) => setInput({ ...input, message: e.target.value })}
          style={{ padding: 8, width: 220, borderRadius: 6, border: "1px solid #ccc" }} 
        />
        <button onClick={handleAddMarker} style={{ padding: "8px 14px", background: "#007aff", color: "white", border: "none", borderRadius: 6 }}>
          입력
        </button>
      </div>
    </div>
  );
}