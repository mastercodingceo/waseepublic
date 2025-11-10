// app/page.js
"use client";
import HomeBanner from "./components/HomeBanner";
import EventList from "./components/EventList";
import Link from "next/link";

// 🎯 참고: HomeBanner와 EventList는 아직 생성되지 않은 파일입니다.

export default function HomePage() {
  return (
    <div className="home-page-container" style={{ padding: '0 16px' }}>
      
      {/* 1. 🚀 HOT 할인 이슈 배너 영역 */}
      <section style={{ margin: '20px 0' }}>
        <HomeBanner />
      </section>

      <hr style={{ border: 'none', borderTop: '1px dashed #eee', margin: '20px 0' }} />

      {/* 2. 🗺️ 지도 바로가기 및 메인 타이틀 */}
      <section style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', margin: '20px 0 10px' }}>
        <h2 style={{ 
            fontSize: '24px', 
            fontWeight: 'bold', 
            color: '#333',
            margin: 0,
            padding: 0,
        }}>
            ✨ WASEE 할인 행사 목록
        </h2>
        
        {/* 지도 바로가기 버튼 */}
        <Link href="/map" style={{ textDecoration: 'none' }}>
            <button 
                style={{
                    padding: '8px 16px',
                    backgroundColor: '#28a745', // 녹색 강조
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '15px',
                    fontWeight: 'bold',
                    boxShadow: '0 4px 6px rgba(40, 167, 69, 0.2)',
                }}
            >
                지도에서 찾아보기 🗺️
            </button>
        </Link>
      </section>

      {/* 3. 📝 행사 목록 및 필터링 영역 */}
      <section style={{ marginBottom: '40px' }}>
        {/* 이 영역에 EventList 컴포넌트가 위치하며, 필터/정렬 로직이 구현됩니다. */}
        <EventList />
      </section>

    </div>
  );
}