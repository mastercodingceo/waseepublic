// app/components/Navbar.js
"use client";
import Link from 'next/link';
import { useState } from 'react';

const Navbar = () => {
  const [search, setSearch] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    // 🎯 [향후 구현] 검색 기능: 
    // 여기서는 간단히 로그만 찍고, 실제로는 /map 페이지로 이동시키거나
    // API 검색을 실행하여 결과를 표시할 수 있습니다.
    console.log("Navbar 검색 실행:", search);
    // 홈 화면에서는 검색창이 메인 기능이 아니므로, /map 페이지의 검색 기능을 활용하는 것을 권장합니다.
  };

  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '60px',
      backgroundColor: '#007aff', // WASEE 메인 색상 (파란색)
      color: 'white',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 20px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      zIndex: 1000,
    }}>
      {/* 로고 / 홈 링크 */}
      <Link href="/" style={{ 
        fontSize: '24px', 
        fontWeight: 'bold', 
        textDecoration: 'none', 
        color: 'white',
        letterSpacing: '1px',
      }}>
        WASEE
      </Link>

      {/* 검색창 (홈 화면에서는 단순하게 유지) */}
      <form onSubmit={handleSearch} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <input
          type="text"
          placeholder="업체/키워드 검색"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: '6px 10px',
            borderRadius: '4px',
            border: '1px solid #ddd',
            width: '180px',
            fontSize: '14px',
            color: '#333',
          }}
        />
        <button 
          type="submit" 
          style={{ 
            padding: '6px 10px', 
            borderRadius: '4px', 
            border: 'none', 
            backgroundColor: '#ffc107', // 강조 색상 (노란색)
            color: '#333', 
            cursor: 'pointer',
            fontWeight: 'bold',
          }}
        >
          🔍 검색
        </button>
      </form>

      {/* 메뉴 링크 */}
      <div style={{ display: 'flex', gap: '20px', fontSize: '15px' }}>
        <Link href="/" style={{ textDecoration: 'none', color: 'white', fontWeight: '500' }}>
          🏠 홈
        </Link>
        <Link href="/map" style={{ textDecoration: 'none', color: 'white', fontWeight: '500' }}>
          🗺️ 지도보기
        </Link>
        <Link href="/contact" style={{ textDecoration: 'none', color: 'white', fontWeight: '500' }}>
          ✉️ 문의하기
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;