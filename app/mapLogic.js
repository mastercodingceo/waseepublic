"use client";

import { collection, doc, setDoc, deleteDoc, getDocs } from "firebase/firestore";
import { db } from "./firebase";

export async function loadKakaoSdk() {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return;
    if (window.kakao && window.kakao.maps) {
      resolve();
      return;
    }

    const existing = document.getElementById("kakao-map-sdk");
    if (existing) {
      existing.onload = () => resolve();
      return;
    }

    const s = document.createElement("script");
    s.id = "kakao-map-sdk";
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_KEY}&autoload=false`;
    s.async = true;
    s.onload = () => window.kakao.maps.load(resolve);
    document.head.appendChild(s);
  });
}

export async function loadMarkers(map, renderOverlay) {
  const snapshot = await getDocs(collection(db, "memos"));
  const markers = [];

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const pos = new window.kakao.maps.LatLng(data.lat, data.lng);
    const marker = new window.kakao.maps.Marker({ position: pos, map });
    const entry = {
      id: `${data.lat}-${data.lng}`,
      marker,
      memos: [{ id: docSnap.id, keyword: data.keyword, message: data.message }],
      overlay: null,
    };
    window.kakao.maps.event.addListener(marker, "click", () => renderOverlay(entry));
    markers.push(entry);
  });
  return markers;
}

export async function addMemoToFirestore(memo) {
  await setDoc(doc(db, "memos", memo.id), memo);
}

export async function deleteMemoFromFirestore(id) {
  await deleteDoc(doc(db, "memos", id));
}
