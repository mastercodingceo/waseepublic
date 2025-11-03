"use client";

import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase"; // firebase.js 경로 확인

import React, { useEffect, useState, useRef, useCallback } from "react";

export default function Home() {
  const [map, setMap] = useState(null);
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [input, setInput] = useState({ keyword: "", message: "" });
  // 💡 clickHandler 속성 추가 (필터링 useEffect에서 사용)
  const [markers, setMarkers] = useState([]); // { id, marker, memos: [], overlay, clickHandler } 
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchKeywordInput, setSearchKeywordInput] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [categories, setCategories] = useState(["전체"]);
  const mapRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
const isInitialLoad = useRef(true);

  const escapeHtml = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  // 💡 renderOverlay를 useCallback으로 감싸 의존성 배열에 안전하게 추가
  const renderOverlay = useCallback((markerEntry, filteredMemos = null, isFullList = false) => {
    if (!map) return;

    if (markerEntry.overlay) {
      markerEntry.overlay.setMap(null);
      markerEntry.overlay = null;
    }

    // 표시할 최종 메모 목록 결정
    const targetMemos = filteredMemos ?? markerEntry.memos;
    
    // 💡 핵심: 전체 목록 보기가 아니면 첫 번째 메모만, 맞으면 전체 목록 사용
    const memosToDisplay = isFullList ? targetMemos : [targetMemos[0]]; 

    if (!memosToDisplay || memosToDisplay.length === 0) return;

    const container = document.createElement("div");
    // 💡 수정: 오버레이 폭/너비 3분의 2로 축소 (220px -> 150px)

    container.style.minWidth = "80px"; 
    container.style.background = "white";
    container.style.border = "1px solid #eee";
    container.style.borderRadius = "5px";
    container.style.padding = "3px";
    container.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
    container.style.fontSize = "11px";

    memosToDisplay.forEach((m,index) => {
      const memoDiv = document.createElement("div");
      memoDiv.style.display = "flex";
      memoDiv.style.alignItems = "center";
      memoDiv.style.justifyContent = "space-between";
      memoDiv.style.paddingBottom = "4px";
      
if (isFullList && index < memosToDisplay.length - 1) {
        memoDiv.style.borderBottom = "1px solid #f0f0f0";
        memoDiv.style.marginBottom = "4px"; // 구분선 아래 여백
      }

      const textDiv = document.createElement("div");
      textDiv.style.wordBreak = "break-word";
      // 💡 수정: 내용이 너무 길어지지 않게 최대 높이 제한 (스크롤) 추가
      textDiv.style.maxHeight = isFullList ? '150px' : '50px'; 
      textDiv.style.overflowY = isFullList && targetMemos.length > 3 ? 'auto' : 'visible'; // 여러 개일 때 스크롤

      
      textDiv.innerHTML = `
        <div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px;"> 
          ${m.category 
            ? `<span style="color: #888; margin-right: 2px;">[${escapeHtml(m.category)}]</span> ` 
            : ''} 
          <strong style="font-weight: 600; color: #333;">${escapeHtml(m.keyword)}</strong>
          <span style="color: #777; margin-left: 4px;">${escapeHtml(m.message)}</span>
        </div>
      `;

      memoDiv.appendChild(textDiv);
      container.appendChild(memoDiv);
    });
    
    // 💡 핵심 추가: 전체 보기 / 첫 메모 보기 버튼 로직
    if (targetMemos.length > 1) { 
        const toggleBtn = document.createElement("button");
        
        if (!isFullList) {
            toggleBtn.textContent = `총 ${targetMemos.length}개의 행사 모두 보기...`;
            // 전체 보기 버튼 클릭 시 isFullList = true 로 재호출
            toggleBtn.onclick = (e) => { 
              
                renderOverlay(markerEntry, filteredMemos, true);
            };
        } else {
            toggleBtn.textContent = `첫 행사만 보기`;
            // 첫 메모 보기 버튼 클릭 시 isFullList = false 로 재호출
            toggleBtn.onclick = (e) => {
                
                renderOverlay(markerEntry, filteredMemos, false);
            };
        }

        // 버튼 스타일 적용
        toggleBtn.style.cssText = `
            display: block;
            width: 100%;
            margin-top: 3px;
            padding: 4px 4px;
            background: transparent; // 🎨 배경 투명
            color: #007aff;         // 🎨 텍스트 파란색
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 10px;
            text-align: right;     // 🎨 텍스트 오른쪽 정렬
            font-weight: 500;      // 🎨 폰트 두께 조정
        `;
        
        container.appendChild(toggleBtn);
    }

    const overlay = new window.kakao.maps.CustomOverlay({
      content: container,
      position: markerEntry.marker.getPosition(),
      yAnchor: 1.1,
clickable: true
    });
    overlay.setMap(map);
    markerEntry.overlay = overlay;
  }, [map]); // renderOverlay 내부에서 map만 의존

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkSize = () => setIsMobile(window.innerWidth < 600);
    checkSize();
    window.addEventListener("resize", checkSize);
    
    // 💡 수정: 메모리 누수 방지 리스너 제거
    const cleanupResize = () => window.removeEventListener("resize", checkSize);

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

    // 💡 수정: 마커 그룹화 로직 적용
    async function createMap(lat, lng) {
      const container = document.getElementById("map");
      const options = { center: new window.kakao.maps.LatLng(lat, lng), level: 3 };
      const mapObj = new window.kakao.maps.Map(container, options);
      setMap(mapObj);
      mapRef.current = mapObj;

      // 클릭 위치 선택
      

      const snapshot = await getDocs(collection(db, "memos"));
      const memosByPos = {}; 
      const allCategories = new Set(["전체"]);

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const posKey = `${data.lat}-${data.lng}`;

        if(data.category && data.category.trim()) {
            allCategories.add(data.category.trim());
        }

        const newMemo = { id: docSnap.id, category: data.category || '', keyword: data.keyword, message: data.message };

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
                clickHandler: null, // 💡 clickHandler 초기화
            };
        }
      });

      // 마커 상태 설정 후 useEffect에서 오버레이를 초기화합니다.
      setMarkers(Object.values(memosByPos));
      setCategories(Array.from(allCategories).sort());
    }

    return cleanupResize; // 💡 resize 리스너 제거 함수 반환
  }, []);


  // 💡 수정: 필터링, 마커 클릭 리스너 등록, 그리고 초기 오버레이 노출을 처리하는 useEffect
  useEffect(() => {
    if (!map || markers.length === 0) return;
    
    // ==============================================
    // 💡 수정된 부분: 지도 클릭 리스너를 이 곳으로 이동 및 재등록
    // ==============================================
    
    // 1. 기존 리스너 제거 (중복 등록 방지)
    if (mapRef.current.mapClickListener) {
        window.kakao.maps.event.removeListener(map, 'click', mapRef.current.mapClickListener);
    }

    // 2. 새로운 리스너 등록: 지도 클릭 시 모든 열린 오버레이 닫기 로직 포함
    const mapClickListener = window.kakao.maps.event.addListener(map, "click", (mouseEvent) => {
      setSelectedPosition(mouseEvent.latLng); // 기존 기능 (선택 위치 설정) 유지

      markers.forEach(entry => { // ⚠️ 이제 최신 markers 상태를 참조합니다.
          if (entry.overlay) {
              entry.overlay.setMap(null);
              entry.overlay = null;
          }
      });
    });
    mapRef.current.mapClickListener = mapClickListener; // 새로 등록된 리스너를 useRef에 저장

    // ==============================================
    
    
    // 오버레이 열기/닫기 헬퍼 함수
    const toggleOverlay = (entry, memosToShow) => {
      // 💡 핵심 추가: 다른 열려있는 오버레이를 모두 닫는 로직 (이전에 수정 완료된 toggleOverlay 코드)
      markers.forEach(m => {
          // 현재 클릭된 마커의 오버레이가 아니고, 오버레이가 열려 있다면 닫습니다.
          if (m.id !== entry.id && m.overlay) {
              m.overlay.setMap(null);
              m.overlay = null;
          }
      });
      
      if (entry.overlay) {
        entry.overlay.setMap(null);
        entry.overlay = null;
      } else {
        // 오버레이 렌더링 (첫 메모만 보이게)
        renderOverlay(entry, memosToShow, false);
      }
    };

    markers.forEach((entry) => {
      // 카테고리와 키워드를 모두 포함하여 필터링
      const memosToShow = entry.memos.filter((m) => {
          const categoryMatch = selectedCategory === "전체" || m.category === selectedCategory;
          const keywordMatch = !searchKeyword || m.keyword.includes(searchKeyword);
          return categoryMatch && keywordMatch;
      });

      if (memosToShow.length > 0) {
        entry.marker.setMap(map);

        // 1. 기존 클릭 리스너 제거
        if (entry.clickHandler) {
            window.kakao.maps.event.removeListener(entry.marker, 'click', entry.clickHandler); 
        }

        // 2. 새로운 클릭 핸들러 등록
        entry.clickHandler = () => toggleOverlay(entry, memosToShow);
        window.kakao.maps.event.addListener(entry.marker, "click", entry.clickHandler);
        
        // 3. 초기 노출/갱신 로직 제거 및 필터링 시 오버레이 닫기 로직 유지
        const keywordIsPresent = searchKeyword.trim() !== "";
        const isShowAllState = searchKeyword === "" && selectedCategory === "전체";
        
        // (1) 키워드 검색 시 (keywordIsPresent)
        // (2) "전체" 버튼 클릭 시 (isShowAllState && !isInitialLoad.current)
        const shouldShowOverlay = keywordIsPresent || (isShowAllState && !isInitialLoad.current);

        if (shouldShowOverlay) {
            // 1. 키워드 검색 시 또는 2. "전체" 버튼 클릭 시 -> 오버레이 표시
            renderOverlay(entry, memosToShow, false);
        } else {
            // 그 외의 모든 경우 (초기 로드 / 카테고리만 필터링) -> 오버레이 숨김
            if (entry.overlay) {
                entry.overlay.setMap(null);
                entry.overlay = null;
            }
        }

// ... (markers.forEach 루프의 끝부분) ...
      } else {
        entry.marker.setMap(null);
        if (entry.overlay) entry.overlay.setMap(null);
      }
    }); // markers.forEach 루프의 닫는 괄호
    
    // 💡 [수정] useEffect가 처음 실행된 후, isInitialLoad를 false로 설정합니다.
    if (isInitialLoad.current) {
        isInitialLoad.current = false;
    }
    
    // 3. 클린업 함수: 언마운트 시 리스너 제거
    return () => {
        if (mapRef.current.mapClickListener) {
            window.kakao.maps.event.removeListener(map, 'click', mapRef.current.mapClickListener);
            mapRef.current.mapClickListener = null;
        }
    };
    
  }, [markers, searchKeyword, selectedCategory, map, renderOverlay]);

  const handleSearch = () => setSearchKeyword(searchKeyword.trim());
  const handleShowAll = () => {
    // 💡 [수정] "전체" 버튼이 클릭되었으므로, 더 이상 초기 로드가 아님을 명시합니다.
    isInitialLoad.current = false; 

    // 💡 [수정] 상태가 이미 "전체"인지 확인합니다.
    const alreadyShowingAll = searchKeyword === "" && selectedCategory === "전체";
    setSearchKeyword("");
    setSelectedCategory("전체");
if (alreadyShowingAll) {
        markers.forEach(entry => {
            // 필터링이 필요 없는 전체 메모를 대상으로 합니다.
            const memosToShow = entry.memos; 
            if (memosToShow.length > 0) {
                renderOverlay(entry, memosToShow, false);
            }
        });
    } 
  };
  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ textAlign: "center", marginTop: 8 }}>WASEE 내 주변 할인 정보</h2>

      <div style={{ textAlign: "center", marginTop: 12 }}>

  <div style={{ 
    display: 'flex', 
    justifyContent: 'center', 
    gap: 8, 
    marginBottom: isMobile ? 8 : 0
  }}>
  <input
    type="text"
    placeholder="검색 키워드"
    value={searchKeyword}
    onChange={(e) => setSearchKeyword(e.target.value)}
    style={{
      padding: 8,
      width: 160,
      marginBottom: isMobile ? 8 : 0, 
      borderRadius: 6,
      border: "1px solid #ddd",
      transition: 'border-color 0.2s',    
    }}
onFocus={(e) => e.target.style.borderColor = '#007aff'} 
    onBlur={(e) => e.target.style.borderColor = '#ddd'}
  />
  <select 
      value={selectedCategory}
      onChange={(e) => setSelectedCategory(e.target.value)}
      style={{
        padding: 8,
        width: 100,
        borderRadius: 6,
        border: "1px solid #ddd",
        height: '40px',
        // 💡 수정 1: 텍스트 정중앙 정렬 및 흐릿한 색상 적용
        textAlign: 'center', 
        color: '#000', 
        //textAlign: 'center',       // 선택값 가운데 정렬
      textAlignLast: 'center',   // 마지막 옵션 가운데 정렬 (크롬/IE 대응)
      appearance: 'none',        // 브라우저 기본 드롭다운 스타일 제거
      WebkitAppearance: 'none',  // 사파리 대응
      MozAppearance: 'none',
      
       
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
      flexDirection: "row",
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
        cursor: 'pointer', // 🎨 커서 추가
        boxShadow: '0 2px 4px rgba(0, 122, 255, 0.2)', // 🎨 그림자 추가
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
        cursor: 'pointer', // 🎨 커서 추가
        boxShadow: '0 2px 4px rgba(40, 167, 69, 0.2)', // 🎨 그림자 추가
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
          height: isMobile ? 'calc(100vh - 200px)' : 520,
          marginTop: 12,
          borderRadius: 8,
        }}
      />
    </div>
  );
}