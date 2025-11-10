"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { collection, doc, setDoc, deleteDoc, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import { useRouter } from "next/navigation";
//import React, { useEffect, useState, useRef, useCallback } from "react";


export default function Home() {
  const [map, setMap] = useState(null);
  const [selectedPosition, setSelectedPosition] = useState(null);
    
  // 🔥 [수정] price, isHot, imageUrl 필드 추가 및 초기화
  const [input, setInput] = useState({ 
        storeName: "", 
        category: "", 
        keyword: "", 
        message: "", 
        startDate: '', 
        endDate: '',
        price: "",           // 새로운 Number 타입 가격
        isHot: false,        // 새로운 Boolean 타입 HOT 이슈 여부
        imageUrl: ""         // 새로운 String 타입 이미지 URL
    }); 
  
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
    container.style.minWidth = "260px"; // 필드 추가로 인해 너비 확장
    container.style.background = "white";
    container.style.border = "1px solid #ddd";
    container.style.borderRadius = "8px";
    container.style.padding = "8px";
    container.style.boxShadow = "0 6px 18px rgba(0,0,0,0.12)";
    container.style.fontSize = "13px";

    // 가격 포맷팅 헬퍼 함수
    const formatPrice = (p) => {
        const priceNum = Number(p);
        if (isNaN(priceNum) || priceNum === 0) return '가격 미정';
        return priceNum.toLocaleString() + '원';
    };

    memosToShow.forEach((m) => {
      const memoDiv = document.createElement("div");
      memoDiv.style.display = "flex";
      memoDiv.style.alignItems = "flex-start"; 
      memoDiv.style.justifyContent = "space-between";
      memoDiv.style.marginBottom = "6px";
      memoDiv.style.paddingBottom = "6px";
      memoDiv.style.borderBottom = "1px solid #f0f0f0";


      const textDiv = document.createElement("div");
      textDiv.style.wordBreak = "break-word";
      textDiv.style.flexGrow = 1;

      // 🔥 [수정] price, isHot, imageUrl 정보 오버레이에 추가
      textDiv.innerHTML = `
        <div style="font-weight: bold; color: #007aff; margin-bottom: 4px; display: flex; align-items: center; justify-content: space-between;">
            <span>
                ${m.storeName ? `🏬 ${escapeHtml(m.storeName)}` : '❌ 업체명 미입력'} 
            </span>
            ${m.isHot ? '<span style="color: #dc3545; font-size: 11px; font-weight: bold;">[🔥 HOT]</span>' : ''}
        </div>
        <div style="margin-bottom: 2px;">
            ${m.category ? `[${escapeHtml(m.category)}] ` : ''} 
            <strong>${escapeHtml(m.keyword)}</strong> 
        </div>
        <div style="font-size: 14px; color: #28a745; font-weight: bold; margin-bottom: 4px;">
            가격: ${formatPrice(m.price)}
        </div>
        <div style="color: #666;">${escapeHtml(m.message)}</div>
        ${m.imageUrl ? 
            `<div style="font-size: 11px; color: #888; margin-top: 4px;">이미지: <a href="${escapeHtml(m.imageUrl)}" target="_blank" style="color:#007aff;">링크보기</a></div>` 
            : '<div style="font-size: 11px; color: #dc3545; margin-top: 4px;">이미지 URL 미입력</div>'}
        <div style="font-size: 11px; color: #888; margin-top: 4px;">
            ${m.startDate && m.endDate 
              ? `기간: ${m.startDate.replace(/-/g, '.')} ~ ${m.endDate.replace(/-/g, '.')}`
              : `<span style="color: #dc3545; font-weight: bold;">기간 미입력</span>`}
        </div>
      `;

      const delBtn = document.createElement("button");
      // ... (삭제 버튼 로직은 동일) ...
      delBtn.textContent = "✖";
      delBtn.title = "삭제";
      delBtn.style.border = "none";
      delBtn.style.background = "#f5f5f5";
      delBtn.style.padding = "4px 6px";
      delBtn.style.borderRadius = "6px";
      delBtn.style.cursor = "pointer";
      delBtn.style.color = "#666";
      delBtn.style.marginLeft = "8px";
      delBtn.style.alignSelf = 'flex-start'; 

      delBtn.onclick = async () => {
        try {
          // Firestore 삭제
          await deleteDoc(doc(db, "memos", m.id));

          // 로컬 상태 삭제 및 마커/오버레이 갱신
          setMarkers((prev) => {
              const nextMarkers = prev.map((entry) => {
                  if (entry.id !== markerEntry.id) return entry;
                  const updatedMemos = entry.memos.filter((mm) => mm.id !== m.id);
                  // 메모가 0개가 되면 마커도 제거
                  if (updatedMemos.length === 0) {
                      entry.marker.setMap(null); 
                      return null; 
                  }
                  return { ...entry, memos: updatedMemos };
              }).filter(Boolean); 

              return nextMarkers;
          });


          // overlay 갱신 
          const remainingMemos = markerEntry.memos.filter((mm) => mm.id !== m.id);
          if (remainingMemos.length > 0) {
            renderOverlay({ ...markerEntry, memos: remainingMemos }); 
          } else if (markerEntry.overlay) {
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
    // ... (기존 지도 초기화 로직은 동일) ...
    if (typeof window === "undefined") return;

    const scriptId = "kakao-map-sdk";
    if (!document.getElementById(scriptId)) {
      const s = document.createElement("script");
      s.id = scriptId;
      // 주의: app/layout.js에서 kakao sdk를 로드했으므로, 이중 로드 방지 로직 필요
      // 현재 코드는 Next.js가 아닌 환경을 가정한 것 같으나, 
      // app/layout.js에서 로드하고 있으므로 이 부분은 삭제하거나 간소화해도 무방합니다.
      // 다만, 기존 코드를 유지하고 `initAfterSdk()`만 호출하는 방식을 따르겠습니다.
      s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_KEY}&autoload=false`;
      s.async = true;
      s.onload = () => initAfterSdk();
      document.head.appendChild(s);
    } else initAfterSdk();


    async function initAfterSdk() {
      // SDK가 로드된 후에도, `window.kakao.maps.load`가 실행될 때까지 기다려야 할 수 있음.
      if (window.kakao && window.kakao.maps) {
        window.kakao.maps.load(() => {
          navigator.geolocation.getCurrentPosition(
            (pos) => createMap(pos.coords.latitude, pos.coords.longitude),
            () => createMap(37.5665, 126.978)
          );
        });
      } else {
        console.error("Kakao Maps SDK가 로드되지 않았습니다.");
      }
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
            storeName: data.storeName || '', 
            category: data.category || '', 
            keyword: data.keyword, 
            message: data.message,
            startDate: data.startDate || '',
            endDate: data.endDate || '',
            // 🔥 [추가] 새로운 필드 로드
            price: data.price || 0,
            isHot: data.isHot || false,
            imageUrl: data.imageUrl || '',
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


  // 마커 필터링 및 클릭 리스너 등록 useEffect (변경 없음)
  useEffect(() => {
    if (!map) return;

    // 오버레이 열기/닫기 헬퍼 함수
    const toggleOverlay = (entry, memosToShow) => {
      if (entry.overlay) {
        entry.overlay.setMap(null);
        entry.overlay = null;
      } else {
        renderOverlay(entry, memosToShow); 
      }
    };

    const searchKeywordLower = searchKeyword.toLowerCase().trim();

    markers.forEach((entry) => {
      // 검색 키워드를 storeName과 keyword 모두에서 찾도록 유지
      const memosToShow = searchKeyword
        ? entry.memos.filter((m) => 
            (m.storeName && m.storeName.toLowerCase().includes(searchKeywordLower)) || 
            (m.keyword && m.keyword.toLowerCase().includes(searchKeywordLower))
          )
        : entry.memos;

      if (memosToShow.length > 0) {
        entry.marker.setMap(map);
        
        // 기존 리스너 제거 후 등록
        if (entry.clickHandler) {
            window.kakao.maps.event.removeListener(entry.marker, 'click', entry.clickHandler); 
        }
        
        entry.clickHandler = () => toggleOverlay(entry, memosToShow);
        window.kakao.maps.event.addListener(entry.marker, "click", entry.clickHandler);

        // 오버레이가 열려있다면 갱신
        if (entry.overlay) {
             renderOverlay(entry, memosToShow);
        }
      } else {
        entry.marker.setMap(null);
        if (entry.overlay) entry.overlay.setMap(null);
      }
    });
  }, [markers, searchKeyword, map, renderOverlay]);


  // 로그인 체크 (변경 없음)
  useEffect(() => {
    const isLoggedIn = sessionStorage.getItem("adminLoggedIn");
    if (!isLoggedIn) {
      router.push("/admin/login"); 
    } else {
      setIsChecked(true); 
    }
  }, [router]);

  if (!isChecked) return null;
  
  const genMemoId = () =>
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

  
  const handleLogout = () => {
    sessionStorage.removeItem("adminLoggedIn");
    router.push("/admin/login");
  };


  // 🚀 [수정] handleAddMarker 로직 업데이트
  const handleAddMarker = async () => {
    if (!selectedPosition) return alert("지도에서 위치를 먼저 선택하세요");
    
    // 🔥 [수정] storeName, keyword, price 유효성 검사 추가 (message는 상세 내용이므로 필수X)
    if (!input.storeName.trim() || !input.keyword.trim() || !input.price.trim())
      return alert("업체명, 키워드(행사 품목), 가격은 필수 입력 항목입니다."); 
    
    // 날짜 유효성 검사
    if (!input.startDate || !input.endDate) {
        return alert("행사 시작일과 종료일을 모두 입력하세요.");
    }
    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (start.getTime() > end.getTime()) {
        return alert("행사 시작일은 종료일보다 빨라야 합니다.");
    }

    // 🔥 [추가] 가격 필드를 숫자로 변환 및 유효성 검사
    const priceAsNumber = parseInt(input.price.trim().replace(/,/g, ''), 10);
    if (isNaN(priceAsNumber)) {
        return alert("가격은 숫자만 입력해야 합니다.");
    }

    const posKey = `${selectedPosition.getLat()}-${selectedPosition.getLng()}`;
    const newMemo = {
      id: genMemoId(),
      storeName: input.storeName.trim(), 
      category: input.category.trim(),
      keyword: input.keyword.trim(),
      message: input.message.trim(),
      price: priceAsNumber,        // 🔥 Number 타입으로 저장
      isHot: input.isHot,          // 🔥 Boolean 타입으로 저장
      imageUrl: input.imageUrl.trim(), // 🔥 String 타입으로 저장
      lat: selectedPosition.getLat(),
      lng: selectedPosition.getLng(),
      startDate: input.startDate, 
      endDate: input.endDate,
      createdAt: new Date(),
    };

    // ... (마커 추가 로직은 동일) ...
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

    // 🔥 [수정] 모든 입력 필드 초기화 (새로운 필드 포함)
    setInput({ 
        storeName: "", 
        category: "", 
        keyword: "", 
        message: "", 
        startDate: '', 
        endDate: '', 
        price: "",
        isHot: false,
        imageUrl: ""
    }); 
  };

  const handleSearch = () => setSearchKeyword(searchKeyword.trim());
  const handleShowAll = () => setSearchKeyword("");

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ textAlign: "center", marginTop: 8 }}>관리자 페이지: 할인 정보 등록/삭제</h2>
      
        {/* 로그아웃 버튼 (유지) */}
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
        
        {/* 검색 UI (유지) */}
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

      {/* 🚀 할인 정보 입력 폼 (업데이트) */}
      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 12, flexWrap: 'wrap', padding: '10px', border: '1px solid #007aff', borderRadius: 8, backgroundColor: '#f0f8ff' }}>
        
        {/* 1. 기간 및 필수 입력 (storeName, keyword, price) */}
        <div style={{ display: "flex", gap: 8, flexWrap: 'wrap' }}>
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
            
            <input
                type="text"
                placeholder="업체명 (필수)" 
                value={input.storeName}
                onChange={(e) => setInput({ ...input, storeName: e.target.value })}
                style={{ padding: 8, width: 140, borderRadius: 6, border: "1px solid #dc3545" }} 
            />
            
            <input
                type="text"
                placeholder="키워드 (행사 품목, 필수)"
                value={input.keyword}
                onChange={(e) => setInput({ ...input, keyword: e.target.value })}
                style={{ padding: 8, width: 150, borderRadius: 6, border: "1px solid #dc3545" }} 
            />
            
            {/* 🔥 [신규] 가격 입력 (Number type) */}
            <input
                type="number"
                placeholder="가격 (숫자만, 필수)" 
                value={input.price}
                onChange={(e) => setInput({ ...input, price: e.target.value })}
                style={{ padding: 8, width: 120, borderRadius: 6, border: "1px solid #dc3545" }} 
            />
        </div>

        {/* 2. 상세 정보 및 이미지 URL */}
        <div style={{ display: "flex", gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <input
                type="text"
                placeholder="분류 (예: 학원)" 
                value={input.category}
                onChange={(e) => setInput({ ...input, category: e.target.value })}
                style={{ padding: 8, width: 100, borderRadius: 6, border: "1px solid #ccc" }} 
            />
            <input
                type="text"
                placeholder="상세 내용 (메시지)"
                value={input.message}
                onChange={(e) => setInput({ ...input, message: e.target.value })}
                style={{ padding: 8, width: 220, borderRadius: 6, border: "1px solid #ccc" }} 
            />
            
            {/* 🔥 [신규] 이미지 URL 입력 */}
            <input
                type="url"
                placeholder="행사 이미지 URL"
                value={input.imageUrl}
                onChange={(e) => setInput({ ...input, imageUrl: e.target.value })}
                style={{ padding: 8, width: 300, borderRadius: 6, border: "1px solid #28a745" }} 
                title="홈 화면에 노출될 이미지의 URL을 입력하세요"
            />
            
            {/* 🔥 [신규] HOT 이슈 체크박스 */}
            <label style={{ display: 'flex', alignItems: 'center', fontWeight: 'bold', color: '#dc3545' }}>
                <input
                    type="checkbox"
                    checked={input.isHot}
                    onChange={(e) => setInput({ ...input, isHot: e.target.checked })}
                    style={{ width: 18, height: 18, marginRight: 5 }}
                />
                🔥 HOT 이슈 등록
            </label>
            
            <button onClick={handleAddMarker} style={{ padding: "8px 14px", background: "#007aff", color: "white", border: "none", borderRadius: 6 }}>
                입력
            </button>
        </div>
      </div>
    </div>
  );
}