"use client";

import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase"; // firebase.js 경로 확인

import React, { useEffect, useState, useRef, useCallback } from "react";

export default function Home() {
  const [map, setMap] = useState(null);
  const [selectedPosition, setSelectedPosition] = useState(null); // 사용되지 않음
  const [input, setInput] = useState({ keyword: "", message: "" });
  const [markers, setMarkers] = useState([]); // { id, marker, memos: [], overlay, clickHandler } 
  const [searchKeyword, setSearchKeyword] = useState(""); 
  const [searchKeywordInput, setSearchKeywordInput] = useState(""); // 사용되지 않음
  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [categories, setCategories] = useState(["전체"]);
  const mapRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
  // 🚨 [수정] isInitialLoad 상태는 제거하고, 필터링 로직을 단순화합니다.
  const isInitialLoad = useRef(true); // 남겨두고, 마커 초기화 시에만 사용합니다.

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
  
  // ⭐ 내 위치로 지도 중심 이동 함수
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

  // 🚀 공유 기능 (Web Share API 우선, 클립보드 폴백)
  const shareMemo = useCallback(async (memo) => {
    const title = `WASEE - ${memo.storeName || memo.keyword} 할인 정보`; // storeName 우선 사용
    const text = `[${memo.category}] ${memo.storeName || memo.keyword}: ${memo.message} (기간: ${memo.startDate} ~ ${memo.endDate})`;
    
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
  
  // 📅 [추가] 남은 일수를 계산하는 헬퍼 함수
  const getRemainingDays = (endDateStr) => {
    if (!endDateStr) return null;
    
    // YYYY-MM-DD 형식의 날짜 문자열을 Date 객체로 변환
    const today = new Date();
    today.setHours(0, 0, 0, 0); // 오늘 00시 00분
    
    const endDate = new Date(endDateStr);
    endDate.setHours(0, 0, 0, 0); // 마감일 00시 00분
    
    // 날짜 차이 (밀리초) 계산 후 일(day)로 변환
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    
    return diffDays;
  };


  // =======================================================
  // 🎯 renderOverlay 함수 (D-Day 뱃지 로직 추가 및 storeName 반영)
  // =======================================================
  const renderOverlay = useCallback((markerEntry, filteredMemos = null, isFullList = false) => {
    if (!map) return;

    // 기존 오버레이가 있다면 닫습니다.
    if (markerEntry.overlay) {
      markerEntry.overlay.setMap(null);
      markerEntry.overlay = null;
    }

    const targetMemos = filteredMemos ?? markerEntry.memos;
    // 오버레이에 표시할 메모: 전체 목록을 보거나 (isFullList=true) 대표 메모만 표시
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

    // 모든 메모 중 가장 짧게 남은 D-Day (최대 긴급성) 계산
    let minRemainingDays = Infinity;
    targetMemos.forEach(m => {
        const days = getRemainingDays(m.endDate);
        // 마감일이 유효하고 오늘 이후인 경우만 카운트 (days >= 0)
        if (days !== null && days >= 0) {
            minRemainingDays = Math.min(minRemainingDays, days);
        }
    });

    const remainingDays = minRemainingDays === Infinity ? null : minRemainingDays;

    let badgeText = ''; // 뱃지 텍스트 초기화
    let badgeColor = '';
    let badgeBg = '';

    if (remainingDays !== null && remainingDays >= 0) {
        if (remainingDays === 0) {
            badgeText = '🚨 오늘 마감!';
            badgeColor = 'white';
            badgeBg = '#dc3545'; // 진한 빨강
        } else if (remainingDays === 1) {
            badgeText = 'D-1 (마감 임박)'; 
            badgeColor = 'white';
            badgeBg = '#ff9900'; // 주황
        } else if (remainingDays <= 7) {
            badgeText = `D-${remainingDays} (마감 7일이내)`; 
            badgeColor = '#333';
            badgeBg = '#ffc107'; // 노랑
        } else if (remainingDays <= 30) {
            badgeText = `D-${remainingDays} (마감 한 달 이내)`; 
            badgeColor = '#333';
            badgeBg = '#e9ecef'; // 연한 회색
        }
    }
    
    // 뱃지 텍스트가 실제로 할당된 경우에만 뱃지 div를 생성하고 추가합니다.
    if(badgeText) {
        const badgeDiv = document.createElement("div"); 
        badgeDiv.textContent = badgeText;
        badgeDiv.style.cssText = `
            position: sticky; 
            top: -5px; 
            left: -7px;
            right: -7px;
            margin: 0 -7px 5px -7px; 
            padding: 4px 0;
            text-align: center;
            font-weight: bold;
            font-size: 11px;
            background: ${badgeBg};
            color: ${badgeColor};
            border-radius: 5px 5px 0 0; 
            z-index: 50; 
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        `;
        container.appendChild(badgeDiv);
    }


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
      // ----------------------------------------------------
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
        // 좋아요 상태가 바뀌면 오버레이를 닫고 다시 열어서 반영
        const newIsLiked = !isLiked;
        heartBtn.textContent = newIsLiked ? '❤️' : '🤍';
      };
      
      memoDiv.appendChild(heartBtn);
      // ----------------------------------------------------
      
      // 🚀 공유 버튼 (좌측 상단)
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
        shareMemo(m); 
      };

      memoDiv.appendChild(shareBtn);
      // ----------------------------------------------------

      const textDiv = document.createElement("div");
      textDiv.style.wordBreak = "break-word";
      textDiv.style.textAlign = "center"; 
      // 찜 버튼과 공유 버튼과 겹치지 않도록 좌우에 공간 확보
      textDiv.style.padding = '0 20px 0 20px'; 
      
      // 기간 텍스트
      const itemRemainingDays = getRemainingDays(m.endDate);
      let dateColor = '#555';
      if (itemRemainingDays !== null) {
          if (itemRemainingDays === 0) dateColor = '#dc3545';
          else if (itemRemainingDays === 1) dateColor = '#ff9900';
          else if (itemRemainingDays <= 7) dateColor = '#ffc107';
      }

      const dateStr = (m.startDate && m.endDate)
        ? `<div style="font-size: 11px; color: ${dateColor}; font-weight: 500; margin: 0 0 2px 0; text-align: left;">📅 ${m.startDate.replace(/-/g, '.')} ~ ${m.endDate.replace(/-/g, '.')}</div>`
        : '';
      
      // 🔥 [추가] 업체명 (StoreName)
      const storeNameStr = (m.storeName && m.storeName.trim())
        ? `<strong style="display: block; font-weight: 700; color: #007aff; font-size: 12px; margin: 4px 0;">${escapeHtml(m.storeName)}</strong>`
        : '';

      const categoryStr = (m.category && m.category.trim())
        ? `<span style="color: #888;">[${escapeHtml(m.category)}]</span>`
        : '';
      // 키워드는 할인 내용 (메모)
      const keywordStr = (m.keyword && m.keyword.trim())
        ? `<strong style="font-weight: 600; color: #333; margin: 0 4px;">${escapeHtml(m.keyword)}</strong>`
        : '';
      const messageStr = (m.message && m.message.trim())
        ? `<span style="color: #777;">${escapeHtml(m.message)}</span>`
        : '';
      
      // 🎯 화살표 정렬 (유지)
      // storeName을 맨 위에 별도로 추가
      const contentHtml = `
          ${storeNameStr}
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
          // 클릭 시 전체 목록 표시
          renderOverlay(markerEntry, filteredMemos, true);
        };
      } else {
        toggleBtn.textContent = `첫 행사만 보기`;
        toggleBtn.onclick = (e) => {
          // 클릭 시 첫 행사만 표시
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

    // 🔥 [수정] 길찾기 목적지 이름을 storeName으로 변경
    const memoName = escapeHtml(targetMemos[0].storeName || targetMemos[0].keyword || "할인 장소"); // storeName 우선 사용
    const position = markerEntry.marker.getPosition();

    // 카카오맵 길찾기 URL 생성: '현재위치'에서 마커 위치로 연결
    const roadLink = `https://map.kakao.com/?sName=현재위치&eName=${memoName}&eX=${position.getLng()}&eY=${position.getLat()}&eType=PLACE`;

    const directionBtn = document.createElement("button");
    directionBtn.textContent = '🧭 길찾기 (카카오맵)';
    directionBtn.style.cssText = `
        display: block;
        width: 100%;
        margin-top: 8px; 
        padding: 6px 0;
        background: #f7e600; /* 카카오톡 옐로우 */
        color: #3c1e1e; /* 카카오톡 블랙 */ 
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
        font-weight: 700;
    `;
    directionBtn.onclick = (e) => { 
        e.stopPropagation();
        window.open(roadLink, '_blank'); // 새 탭에서 열기
    };
    
    const directionWrapper = document.createElement("div");
    directionWrapper.style.cssText = 'margin-top: 5px; border-top: 1px solid #f0f0f0; padding-top: 5px;';
    directionWrapper.appendChild(directionBtn);

    // ----------------------------------------------------
    // 🚀 [추가] 마지막에 길찾기 버튼을 오버레이 컨테이너에 붙입니다.
    // ----------------------------------------------------
    container.appendChild(directionWrapper);

    const overlay = new window.kakao.maps.CustomOverlay({
      content: container,
      position: markerEntry.marker.getPosition(),
      yAnchor: 1.1,
      clickable: true
    });
    overlay.setMap(map);
    markerEntry.overlay = overlay;
  }, [map, likedMemos, toggleLike, shareMemo]);
  // =======================================================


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

  // 맵 초기화 및 데이터 로드 (컴포넌트 마운트 시 1회)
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
        // 마감일이 없거나 오늘 이후인 것만 유효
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
          // 🔥 [수정] storeName 필드 추가 (관리자 페이지에서 이 필드를 Firestore에 저장한다고 가정)
          storeName: data.storeName || '', 
          category: data.category || '', 
          keyword: data.keyword, // 할인 내용
          message: data.message, // 상세 메시지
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

  // =======================================================
  // 🎯 [핵심 수정] 마커 필터링 및 오버레이 관리 (useEffect)
  // =======================================================
  useEffect(() => {
    if (!map || markers.length === 0) return;
    
    // 이전 지도 클릭 리스너 제거 (이전 코드의 중복 등록 방지)
    if (mapRef.current.mapClickListener) {
      window.kakao.maps.event.removeListener(map, 'click', mapRef.current.mapClickListener);
    }

    // 지도 전체 클릭 시 모든 오버레이 닫기 로직은 유지
    const mapClickListener = window.kakao.maps.event.addListener(map, "click", () => {
      markers.forEach(entry => {
        if (entry.overlay) {
          entry.overlay.setMap(null);
          entry.overlay = null;
        }
      });
    });
    mapRef.current.mapClickListener = mapClickListener;
    
    // 오버레이 토글 로직: 마커 클릭 시 동작
    const toggleOverlay = (entry, memosToShow) => {
      // 다른 마커 오버레이 닫기
      markers.forEach(m => {
        if (m.id !== entry.id && m.overlay) {
          m.overlay.setMap(null);
          m.overlay = null;
        }
      });
      
      // 현재 마커의 오버레이 상태를 토글
      if (entry.overlay) {
        entry.overlay.setMap(null);
        entry.overlay = null;
      } else {
        renderOverlay(entry, memosToShow, false);
      }
    };

    // 검색 키워드를 소문자로 변환하여 대소문자 구분 없이 검색 준비
    const searchKeywordLower = searchKeyword.toLowerCase().trim();

    markers.forEach((entry) => {
      const memosToShow = entry.memos.filter((m) => {
        const categoryMatch = selectedCategory === "전체" || m.category === selectedCategory;
        
        // 🔥 [수정] 키워드 필터링: storeName과 keyword 모두에서 검색
        const keywordMatch = !searchKeywordLower || 
                           (m.storeName && m.storeName.toLowerCase().includes(searchKeywordLower)) ||
                           (m.keyword && m.keyword.toLowerCase().includes(searchKeywordLower));
        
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
      
      // 필터링된 메모가 있고, 거리 조건도 맞으면 마커 표시 및 이벤트 연결
      if (memosToShow.length > 0 && distanceMatch) {
        entry.marker.setMap(map);

        // 이전 클릭 핸들러가 있다면 제거
        if (entry.clickHandler) {
          window.kakao.maps.event.removeListener(entry.marker, 'click', entry.clickHandler); 
        }
        
        // 새 클릭 핸들러 설정
        entry.clickHandler = () => toggleOverlay(entry, memosToShow);
        window.kakao.maps.event.addListener(entry.marker, "click", entry.clickHandler);
        
        // 🚨 [핵심 수정]: 필터링이나 검색이 변경되면 오버레이를 닫고 다시 열어 메모가 즉시 표시되도록 합니다.
        // 마커는 지도에 남아있으므로, 오버레이만 닫고 다시 열어 메모 내용을 업데이트합니다.
        if (!isInitialLoad.current) {
             if (entry.overlay) {
                 entry.overlay.setMap(null);
                 entry.overlay = null;
             }
             // 필터링된 내용으로 바로 오버레이를 표시합니다.
             // 이 부분을 주석 처리하여 마커 클릭시에만 열리도록 유지하는 것이 일반적입니다.
             // 현재 로직은 필터 변경 시 자동으로 오버레이가 열리게 되어있었으므로, 이 동작을 유지합니다.
             // renderOverlay(entry, memosToShow, false); 
        }
        
      } else {
        // 조건에 맞지 않으면 마커와 오버레이 모두 제거
        entry.marker.setMap(null);
        if (entry.overlay) entry.overlay.setMap(null); 
      }
    }); 
    
    // 초기 로드 플래그는 여기서 해제
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
    }
    
    return () => {
      if (mapRef.current.mapClickListener) {
        window.kakao.maps.event.removeListener(map, 'click', mapRef.current.mapClickListener);
        mapRef.current.mapClickListener = null;
      }
    };
    // 의존성: 필터링/검색 관련 모든 상태를 포함
  }, [markers, searchKeyword, selectedCategory, map, renderOverlay, isRadiusSearch, currentLocation, radius, likedMemos, showOnlyLiked]); 
  // =======================================================

  // 검색 버튼 클릭 시 실행
  const handleSearch = () => {
    isInitialLoad.current = false;
    // searchKeyword 상태 변경 시 useEffect가 재실행되므로, 여기서 추가적인 상태 변경은 필요하지 않습니다.
  };
  
  // 전체 보기 버튼 클릭 시 실행
  const handleShowAll = () => {
    isInitialLoad.current = false; 
    setSearchKeyword("");
    setSelectedCategory("전체");
    setIsRadiusSearch(false);
    setShowOnlyLiked(false);
    
    // 모든 필터가 해제되었을 때, 모든 마커의 오버레이를 닫고 필터링된 결과만 남기도록 합니다.
    // 기존 코드의 자동 열기 로직은 너무 공격적이므로 주석 처리하고, 마커가 지도에 표시되게만 합니다.
    markers.forEach(entry => {
         if (entry.overlay) {
              entry.overlay.setMap(null);
              entry.overlay = null;
         }
    }); 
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
            placeholder="업체명 또는 할인 내용" // 🔥 [수정] 플레이스 홀더 변경
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            style={{
              padding: isMobile ? '4px 8px' : '6px 10px', 
              // 🎯 [키워드 크기 수정] 모바일 100px로 축소
              width: isMobile ? 120 : 180, // 🔥 [수정] 검색창 너비 확보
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