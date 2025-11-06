"use client";

import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase"; // firebase.js 경로 확인

import React, { useEffect, useState, useRef, useCallback } from "react";

export default function Home() {
  const [map, setMap] = useState(null);
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [input, setInput] = useState({ keyword: "", message: "" });
  const [markers, setMarkers] = useState([]); // { id, marker, memos: [], overlay, clickHandler } 
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchKeywordInput, setSearchKeywordInput] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [categories, setCategories] = useState(["전체"]);
  const mapRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
  const isInitialLoad = useRef(true);

  // 내 주변 검색을 위한 상태
  const [currentLocation, setCurrentLocation] = useState(null); // {lat, lng}
  const [radius, setRadius] = useState(1); // 반경 (km)
  const [isRadiusSearch, setIsRadiusSearch] = useState(false);

  // 찜한 메모 ID를 저장할 상태 (Local Storage 기반)
  const [likedMemos, setLikedMemos] = useState(new Set()); 
  const [showOnlyLiked, setShowOnlyLiked] = useState(false); 

  const escapeHtml = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  // 두 지점 간 거리를 계산하는 Haversine 공식
  const getDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // 지구의 반지름 (km)
    const toRad = (x) => (x * Math.PI) / 180;

    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // 거리 (km)
    return distance;
  };

  // 찜하기 토글 함수 정의
  const toggleLike = useCallback((memoId) => {
    setLikedMemos(prevLikes => {
      const newLikes = new Set(prevLikes);
      if (newLikes.has(memoId)) {
        newLikes.delete(memoId);
      } else {
        newLikes.add(memoId);
       }
      return newLikes;
     });
  }, []);
  
  // ⭐ [기존] 내 위치로 지도 중심 이동 함수
  const goToCurrentLocation = () => {
    if (map && currentLocation) {
      const moveLatLon = new window.kakao.maps.LatLng(currentLocation.lat, currentLocation.lng);
      map.panTo(moveLatLon); // 부드럽게 이동
      map.setLevel(3); // 적절한 줌 레벨로 설정
      
      // 재중심 시, 주변 검색 상태가 아니라면 반경 검색 상태로 변경
      if (!isRadiusSearch) {
          setIsRadiusSearch(true);
      }
    } else {
        alert("현재 위치 정보를 가져올 수 없습니다.");
    }
  };

  // =======================================================
  // 🚀 [추가] 공유 기능 (Web Share API 우선, 클립보드 폴백)
  // =======================================================
  const shareMemo = useCallback(async (memo) => {
    const title = `WASEE - ${memo.keyword} 할인 정보`;
    const text = `[${memo.category}] ${memo.keyword}: ${memo.message} (기간: ${memo.startDate} ~ ${memo.endDate})`;
    
    // 현재 URL (추후 상세 페이지 URL로 대체할 수 있음)
    const url = window.location.origin + window.location.pathname + `?memoId=${memo.id}`; 
    
    if (navigator.share) {
      // 1. Web Share API 지원 시 (모바일 최적화)
      try {
        await navigator.share({
          title: title,
          text: text,
          url: url,
        });
      } catch (error) {
        // 사용자가 공유를 취소하거나, 오류 발생 시
        console.error('Web Share API error or dismissed:', error);
      }
    } else {
      // 2. Web Share API 미지원 시 (PC, 폴백) - URL만 클립보드 복사
      try {
        await navigator.clipboard.writeText(url);
        alert(`공유 링크가 클립보드에 복사되었습니다. (URL: ${url})`);
      } catch (err) {
        console.error('클립보드 복사 실패:', err);
        alert('공유 기능을 사용할 수 없습니다.');
      }
    }
  }, []);
  // =======================================================


  const renderOverlay = useCallback((markerEntry, filteredMemos = null, isFullList = false) => {
    if (!map) return;

    if (markerEntry.overlay) {
      markerEntry.overlay.setMap(null);
      markerEntry.overlay = null;
    }

    const targetMemos = filteredMemos ?? markerEntry.memos;
    const memosToDisplay = isFullList ? targetMemos : (targetMemos.length > 0 ? [targetMemos[0]] : []);

    if (memosToDisplay.length === 0) return;

    const container = document.createElement("div");
    container.style.maxWidth = "220px";
    container.style.background = "white";
    container.style.border = "1px solid #eee";
    container.style.borderRadius = "5px";
    container.style.padding = "5px 7px";
    container.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
    container.style.fontSize = "11px";
    container.style.overflow = "hidden";
    container.style.maxHeight = isFullList ? '200px' : 'none';
    container.style.overflowY = isFullList ? 'auto' : 'hidden';
    container.style.position = 'relative'; 

    memosToDisplay.forEach((m, index) => {
      const memoDiv = document.createElement("div");
      memoDiv.style.padding = "0";
      memoDiv.style.position = 'relative'; 
      memoDiv.style.minHeight = '30px'; 

      if (isFullList && index < memosToDisplay.length - 1) {
        memoDiv.style.borderBottom = "1px solid #f0f0f0";
        memoDiv.style.marginBottom = "4px";
        memoDiv.style.paddingBottom = "4px";
      }

      // ----------------------------------------------------
      // ⭐ 좋아요 버튼 (우측 상단)
      const isLiked = likedMemos.has(m.id);
      const heartIcon = isLiked ? '❤️' : '🤍'; 

      const heartBtn = document.createElement("button");
      heartBtn.textContent = heartIcon;
      heartBtn.style.cssText = `
          position: absolute;
          top: 0; 
          right: 0;
          background: transparent;
          border: none;
          padding: 0;
          margin: 0;
          cursor: pointer;
          font-size: 14px; 
          z-index: 10; 
          transform: translateY(1px); 
          line-height: 1;
      `;
      
      heartBtn.onclick = (e) => {
        e.stopPropagation(); 
        toggleLike(m.id);
        const newIsLiked = !isLiked;
        heartBtn.textContent = newIsLiked ? '❤️' : '🤍';
      };
      
      memoDiv.appendChild(heartBtn);
      // ----------------------------------------------------
      
      // =======================================================
      // 🚀 [추가] 공유 버튼 (좌측 상단)
      // =======================================================
      const shareBtn = document.createElement("button");
      shareBtn.textContent = '🔗'; // 링크 아이콘
      shareBtn.style.cssText = `
          position: absolute;
          top: 0; 
          left: 0; 
          background: transparent;
          border: none;
          padding: 0;
          margin: 0;
          cursor: pointer;
          font-size: 14px; 
          z-index: 10; 
          transform: translateY(1px); 
          line-height: 1;
      `;
      
      shareBtn.onclick = (e) => {
        e.stopPropagation(); 
        shareMemo(m); // 새로 만든 shareMemo 함수 호출
      };

      memoDiv.appendChild(shareBtn);
      // =======================================================

      const textDiv = document.createElement("div");
      textDiv.style.wordBreak = "break-word";
      textDiv.style.textAlign = "center"; 
      // 찜 버튼과 겹치지 않도록 우측에 공간 확보, 공유 버튼과 겹치지 않도록 좌측에도 공간 확보
      textDiv.style.padding = '0 20px 0 20px'; 
      
      const dateStr = (m.startDate && m.endDate)
        ? `<div style="font-size: 11px; color: #fa7272; font-weight: 600; margin: 0 0 2px 0;">📅 ${m.startDate.replace(/-/g, '.')} ~ ${m.endDate.replace(/-/g, '.')}</div>`
        : '';
      
      const categoryStr = (m.category && m.category.trim())
        ? `<span style="color: #888;">[${escapeHtml(m.category)}]</span>`
        : '';
      const keywordStr = (m.keyword && m.keyword.trim())
        ? `<strong style="font-weight: 600; color: #333; margin: 0 4px;">${escapeHtml(m.keyword)}</strong>`
        : '';
      const messageStr = (m.message && m.message.trim())
        ? `<span style="color: #777;">${escapeHtml(m.message)}</span>`
        : '';
      
      // 🎯 화살표 정렬 (유지)
      const contentHtml = `
          <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; margin-top: 2px;">
            <div style="flex-grow: 1; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${categoryStr}</div>
            <div style="flex-shrink: 0; text-align: center;">${keywordStr}</div>
            <div style="flex-grow: 1; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${messageStr}</div>
          </div>
      `;
      
      textDiv.innerHTML = dateStr + contentHtml;
      memoDiv.appendChild(textDiv);
      
      container.appendChild(memoDiv);
    });
    
    
    if (targetMemos.length > 1) { 
      const toggleBtn = document.createElement("button");
      
      if (!isFullList) {
        toggleBtn.textContent = `총 ${targetMemos.length}개의 행사 모두 보기...`;
        toggleBtn.onclick = (e) => { 
          renderOverlay(markerEntry, filteredMemos, true);
        };
      } else {
        toggleBtn.textContent = `첫 행사만 보기`;
        toggleBtn.onclick = (e) => {
          renderOverlay(markerEntry, filteredMemos, false);
        };
      }

      toggleBtn.style.cssText = `
        display: block;
        width: 100%;
        margin-top: 5px; 
        padding: 4px 0;
        background: transparent; 
        color: #007aff;         
        border: none;
        border-top: 1px solid #f0f0f0;
        border-radius: 0;
        cursor: pointer;
        font-size: 10px;
        text-align: center;
        font-weight: 500;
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
  }, [map, likedMemos, toggleLike, shareMemo]); // shareMemo 의존성 추가

  // LocalStorage에서 데이터 로드 (초기 1회)
  useEffect(() => {
    const storedLikes = localStorage.getItem('wasee_likes');
    if (storedLikes) {
      try {
        const parsedLikes = JSON.parse(storedLikes);
        setLikedMemos(new Set(parsedLikes));
      } catch (e) {
        console.error("Failed to parse liked memos from localStorage", e);
      }
    }
  }, []); 

  // likedMemos가 바뀔 때마다 LocalStorage에 저장
  useEffect(() => {
    if (likedMemos.size > 0 || localStorage.getItem('wasee_likes')) {
      localStorage.setItem('wasee_likes', JSON.stringify(Array.from(likedMemos)));
    }
  }, [likedMemos]); 

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkSize = () => setIsMobile(window.innerWidth < 600);
    checkSize();
    window.addEventListener("resize", checkSize);
    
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
        const defaultLat = 37.5665; // 서울 시청 위도
        const defaultLng = 126.978; // 서울 시청 경도
        
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            setCurrentLocation({ lat: latitude, lng: longitude }); 
            createMap(latitude, longitude); 
          },
          () => {
            setCurrentLocation(null); 
            createMap(defaultLat, defaultLng); 
          }
        );
      });
    }

    async function createMap(lat, lng) {
      const container = document.getElementById("map");
      const options = { center: new window.kakao.maps.LatLng(lat, lng), level: 3 };
      const mapObj = new window.kakao.maps.Map(container, options);
      setMap(mapObj);
      mapRef.current = mapObj;
      
      const snapshot = await getDocs(collection(db, "memos"));
      const today = new Date().toISOString().split('T')[0]; 
      const validMemos = [];
      
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.endDate || data.endDate >= today) {
          validMemos.push({ id: docSnap.id, ...data });
        }
      });

      const memosByPos = {}; 
      const allCategories = new Set(["전체"]);

      validMemos.forEach((data) => {
        const posKey = `${data.lat}-${data.lng}`;

        if(data.category && data.category.trim()) {
          allCategories.add(data.category.trim());
        }

        const newMemo = { 
          id: data.id, 
          category: data.category || '', 
          keyword: data.keyword, 
          message: data.message,
          startDate: data.startDate,
          endDate: data.endDate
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
      setCategories(Array.from(allCategories).sort());
    }

    return cleanupResize;
  }, []);

  useEffect(() => {
    if (!map || markers.length === 0) return;
    
    if (mapRef.current.mapClickListener) {
      window.kakao.maps.event.removeListener(map, 'click', mapRef.current.mapClickListener);
    }

    const mapClickListener = window.kakao.maps.event.addListener(map, "click", (mouseEvent) => {
      setSelectedPosition(mouseEvent.latLng); 
      markers.forEach(entry => {
        if (entry.overlay) {
          entry.overlay.setMap(null);
          entry.overlay = null;
        }
      });
    });
    mapRef.current.mapClickListener = mapClickListener;
    
    const toggleOverlay = (entry, memosToShow) => {
      markers.forEach(m => {
        if (m.id !== entry.id && m.overlay) {
          m.overlay.setMap(null);
          m.overlay = null;
        }
      });
      
      if (entry.overlay) {
        entry.overlay.setMap(null);
        entry.overlay = null;
      } else {
        renderOverlay(entry, memosToShow, false);
      }
    };

    markers.forEach((entry) => {
      const memosToShow = entry.memos.filter((m) => {
        const categoryMatch = selectedCategory === "전체" || m.category === selectedCategory;
        const keywordMatch = !searchKeyword || m.keyword.includes(searchKeyword);
        const likedMatch = !showOnlyLiked || likedMemos.has(m.id);
        
        return categoryMatch && keywordMatch && likedMatch; 
      });

      let distanceMatch = true; 
      if (isRadiusSearch && currentLocation) {
        const position = entry.marker.getPosition();
        const dist = getDistance(
          currentLocation.lat,
          currentLocation.lng,
          position.getLat(),
          position.getLng()
        );
        distanceMatch = dist <= radius;
      }
      
      if (memosToShow.length > 0 && distanceMatch) {
        entry.marker.setMap(map);

        if (entry.clickHandler) {
          window.kakao.maps.event.removeListener(entry.marker, 'click', entry.clickHandler); 
        }

        entry.clickHandler = () => toggleOverlay(entry, memosToShow);
        window.kakao.maps.event.addListener(entry.marker, "click", entry.clickHandler);
        
        if (isInitialLoad.current) {
          if (entry.overlay) {
            entry.overlay.setMap(null);
            entry.overlay = null;
          }
        } else {
          renderOverlay(entry, memosToShow, false);
        }
      } else {
        entry.marker.setMap(null);
        if (entry.overlay) entry.overlay.setMap(null);
      }
    }); 
    
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
    }
    
    return () => {
      if (mapRef.current.mapClickListener) {
        window.kakao.maps.event.removeListener(map, 'click', mapRef.current.mapClickListener);
        mapRef.current.mapClickListener = null;
      }
    };
    
  }, [markers, searchKeyword, selectedCategory, map, renderOverlay, isRadiusSearch, currentLocation, radius, likedMemos, showOnlyLiked]); 

  const handleSearch = () => {
    isInitialLoad.current = false;
    setSearchKeyword(searchKeyword.trim());
  };
  
  const handleShowAll = () => {
    isInitialLoad.current = false; 
    const alreadyShowingAll = searchKeyword === "" && selectedCategory === "전체" && !isRadiusSearch && !showOnlyLiked;
    setSearchKeyword("");
    setSelectedCategory("전체");
    setIsRadiusSearch(false);
    setShowOnlyLiked(false);
    
    if (alreadyShowingAll) {
      markers.forEach(entry => {
        const memosToShow = entry.memos; 
        if (memosToShow.length > 0) {
          renderOverlay(entry, memosToShow, false);
        }
      });
    } 
  };

  return (
    <div style={{ padding: isMobile ? 8 : 12 }} className="map-ui-wrapper">
      {/* 🎯 [극한 압축] 제목: margin-bottom을 4px로 설정 */}
      <h2 style={{ textAlign: "center", fontSize: isMobile ? '16px' : '20px', margin: '0 0 4px 0' }}>
        WASEE 내 주변 할인 정보
      </h2>
      
      <div style={{ textAlign: "center", margin: 0 }}>
      
       {/* 🎯 [극한 압축] 1. 검색 통합 줄: 모바일에서 상하 마진 4px, 컴포넌트 높이 32px로 극단적 축소 */}
       <div style={{ 
         display: 'flex', 
         justifyContent: 'center', 
         gap: isMobile ? 4 : 8, 
         marginBottom: isMobile ? 4 : 8, 
         marginTop: isMobile ? 4 : 8, 
         alignItems: 'center'
       }}>
         <input
          type="text"
          placeholder="검색 키워드"
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          style={{
            padding: isMobile ? '4px 8px' : '6px 10px', 
            // 🎯 [키워드 크기 수정] 모바일 100px로 축소
            width: isMobile ? 100 : 100, 
            flexGrow: 0, 
            borderRadius: 6,
            border: "1px solid #ddd",
            transition: 'border-color 0.2s',    
            height: isMobile ? '32px' : '36px',
          }}
          onFocus={(e) => e.target.style.borderColor = '#007aff'} 
          onBlur={(e) => e.target.style.borderColor = '#ddd'}
        />
        <select 
          value={selectedCategory}
          onChange={(e) => {
            isInitialLoad.current = false;
            setSelectedCategory(e.target.value);
          }}
          style={{
            padding: isMobile ? '4px 8px' : '6px 10px', 
            // 🎯 [카테고리 크기 수정] 모바일에서 80px로 변경
            width: isMobile ? 80 : 100, 
            flexShrink: 0,
            borderRadius: 6,
            border: "1px solid #ddd",
            height: isMobile ? '32px' : '36px',
            textAlign: 'center', 
            color: '#000', 
            textAlignLast: 'center',
            appearance: 'none', 
            WebkitAppearance: 'none',
            MozAppearance: 'none',
          }}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <button
          onClick={handleSearch}
          style={{
            padding: isMobile ? '4px 8px' : '6px 12px', 
            background: "#007aff",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(0, 122, 255, 0.2)',
            flexShrink: 0,
            height: isMobile ? '32px' : '36px',
            fontSize: isMobile ? '12px' : '14px',
          }}
        >
          검색
        </button>
      </div>

      {/* 🎯 [극한 압축] 2. 내 주변 검색 UI: 모바일에서 상하 마진 4px, 컴포넌트 높이 32px로 극단적 축소 */}
      {currentLocation && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            gap: isMobile ? 4 : 8, 
            marginTop: isMobile ? 4 : 8, 
            marginBottom: isMobile ? 4 : 8, 
            alignItems: 'center',
          }}>
            <span style={{ fontSize: isMobile ? 12 : 13, color: '#555', whiteSpace: 'nowrap', flexShrink: 0 }}>내 주변</span>
            <input
              type="number"
              placeholder="반경(km)"
              value={radius}
              onChange={(e) => setRadius(Math.max(0.5, parseFloat(e.target.value)))}
              style={{
                padding: isMobile ? '4px 8px' : '6px 10px', 
                width: 60, 
                borderRadius: 6,
                border: "1px solid #ddd",
                textAlign: 'center',
                height: isMobile ? '32px' : '36px',
              }}
              min="0.5"
            />
            <span style={{ fontSize: isMobile ? 12 : 13, color: '#555', whiteSpace: 'nowrap', flexShrink: 0 }}>km 이내</span>
            <button
              onClick={() => {
                isInitialLoad.current = false;
                setIsRadiusSearch(true);
              if (map && currentLocation) {
                map.setCenter(new window.kakao.maps.LatLng(currentLocation.lat, currentLocation.lng));
                map.setLevel(3); 
              }
            }}
              disabled={!radius || radius <= 0}
              style={{
                padding: isMobile ? '4px 8px' : '6px 12px', 
                background: isRadiusSearch ? "#ffc107" : "#007aff",
                color: isRadiusSearch ? "#333" : "white",
                border: "none",
                borderRadius: 6,
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(0, 122, 255, 0.2)',
                fontWeight: isRadiusSearch ? 'bold' : 'normal',
                whiteSpace: 'nowrap', 
                fontSize: isMobile ? '11px' : '14px',
                height: isMobile ? '32px' : '36px',
              }}
            >
              {isRadiusSearch ? '주변 검색 중' : '주변 검색 시작'}
            </button>
            {isRadiusSearch && (
              <button
                onClick={() => setIsRadiusSearch(false)}
                style={{
                  padding: isMobile ? '4px 8px' : '6px 12px', 
                  background: "#dc3545",
                  color: "white",
                  border: "none",
                  borderRadius: 6,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap', 
                  fontSize: isMobile ? '11px' : '14px',
                  height: isMobile ? '32px' : '36px',
                }}
              >
                해제
              </button>
            )}
          </div>
         )}
          
          {/* 🎯 [극한 압축] 3. 찜 목록 필터 UI: 모바일에서 상하 마진 4px */}
          <div style={{ marginTop: isMobile ? 4 : 8, marginBottom: isMobile ? 4 : 8 }}>
           <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
             <input
               type="checkbox"
               checked={showOnlyLiked}
               onChange={() => {
                 isInitialLoad.current = false;
                 setShowOnlyLiked(prev => !prev);
               }}
               style={{ marginRight: 6 }}
             />
             <span style={{ fontSize: isMobile ? 13 : 14, color: '#333', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
               ❤️ 찜한 목록만 보기 ({likedMemos.size}개)
             </span>
           </label>
          </div>

        {/* 🎯 [극한 압축] 4. 전체 초기화 버튼: 모바일에서 상하 마진 4px, 버튼 높이 30px로 극단적 축소 */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "center",
            gap: 8,
            marginTop: isMobile ? 4 : 8, 
            marginBottom: isMobile ? 4 : 8, 
          }}
        >
          <button
            onClick={handleShowAll}
            style={{
              padding: isMobile ? '4px 10px' : '6px 12px', 
              background: "#28a745",
              color: "white",
              border: "none",
              borderRadius: 6,
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(40, 167, 69, 0.2)',
              fontSize: isMobile ? '12px' : '14px',
              height: isMobile ? '30px' : '36px',
            }}
          >
            행사 전체 보기
          </button>
        </div>
      </div>
      
      {/* ⭐ 지도 컨테이너와 내 위치 버튼을 묶는 Relative div */}
      <div 
        style={{
          position: 'relative',
          width: "100%",
          height: isMobile ? 'calc(100vh - 150px)' : 520, 
          marginTop: isMobile ? 4 : 8, 
          borderRadius: 8,
        }}
      >
        {/* 🎯 [극한 확보] 5. 지도 높이 조정: calc(100vh - 150px)로 지도 영역을 최대한 확보 */}
        <div
          id="map"
          style={{
            width: "100%",
            height: '100%', 
            borderRadius: 8,
          }}
        />

        {/* 🚀 내 위치 버튼 (지도 위에 Floating) */}
        {currentLocation && (
          <button
            onClick={goToCurrentLocation}
            style={{
              position: 'absolute',
              // 🎯 모바일 터치 영역 고려, 우측 하단에 배치
              bottom: isMobile ? 15 : 20, 
              right: isMobile ? 15 : 20,
              width: isMobile ? 40 : 44,
              height: isMobile ? 40 : 44,
              padding: 0,
              background: 'white',
              color: '#007aff',
              border: '1px solid #ddd',
              borderRadius: '50%',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              fontSize: isMobile ? '18px' : '20px',
              zIndex: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="현재 위치로 이동"
          >
            {/* 🎯 (타겟) 모양의 이모지 사용 */}
            <span style={{ transform: 'scale(1.1)' }}>🎯</span>
          </button>
        )}
      </div>
    </div>
  );
}