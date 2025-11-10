// app/components/HomeBanner.js
"use client";
import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase'; // 프로젝트 루트에 있는 firebase.js 경로 확인

const HomeBanner = () => {
    const [hotMemos, setHotMemos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchHotMemos = async () => {
            try {
                // isHot 필드가 true인 메모만 쿼리
                const q = query(
                    collection(db, "memos"),
                    where("isHot", "==", true)
                );
                
                const querySnapshot = await getDocs(q);
                const fetchedMemos = [];
                
                querySnapshot.forEach((doc) => {
                    // 🔥 [필드 변경 반영] price, storeName 등 최신 필드 구조로 로드
                    const data = doc.data();
                    fetchedMemos.push({
                        id: doc.id,
                        storeName: data.storeName || '업체명 미정',
                        category: data.category || '기타',
                        keyword: data.keyword, // 할인 내용
                        price: data.price ? data.price.toLocaleString() : '가격 미정', // 숫자를 통화 형식으로 변환
                        imageUrl: data.imageUrl || '/default-event.png', // 이미지 필드 (필요에 따라 경로 수정)
                    });
                });
                
                // 최신 4개 항목만 표시 (선택 사항)
                setHotMemos(fetchedMemos.slice(0, 4));
            } catch (error) {
                console.error("HOT 메모를 가져오는 중 오류 발생:", error);
                // 오류 발생 시 빈 배열 설정
                setHotMemos([]); 
            } finally {
                setLoading(false);
            }
        };

        fetchHotMemos();
    }, []);

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>🔥 HOT 할인 이슈 로딩 중...</div>;
    }

    // HOT 메모가 없을 경우
    if (hotMemos.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '20px', backgroundColor: '#fffbe6', border: '1px solid #ffe58f', borderRadius: '8px', color: '#d46b08' }}>
                ⭐ 현재 등록된 HOT 할인 이슈가 없습니다.
            </div>
        );
    }
    
    // 가격을 한국 원화 형식으로 포맷하는 헬퍼 함수
    const formatPrice = (p) => {
        // 이미 문자열로 변환되었지만, 안전을 위해 다시 확인
        if (typeof p === 'string' && p.includes('가격 미정')) return p;
        return `${p.toLocaleString()}원`;
    };


    return (
        <div style={{ padding: '0 10px', maxWidth: '1200px', margin: '0 auto' }}>
            <h3 style={{ 
                textAlign: 'center', 
                fontSize: '20px', 
                color: '#dc3545', // 빨간색 강조
                textShadow: '0 0 5px rgba(220, 53, 69, 0.3)',
                marginBottom: '15px',
                fontWeight: '900',
                borderBottom: '3px solid #dc3545',
                paddingBottom: '5px',
            }}>
                🔥 [ HOT 할인 이슈! ]
            </h3>
            
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', // 반응형 그리드
                gap: '12px',
                padding: '10px 0',
            }}>
                {hotMemos.map((memo) => (
                    <div 
                        key={memo.id} 
                        style={{
                            border: '1px solid #ffc107',
                            borderRadius: '10px',
                            padding: '10px',
                            backgroundColor: '#fffaf0', // 살짝 노란 배경
                            boxShadow: '0 4px 12px rgba(255, 193, 7, 0.1)',
                            cursor: 'pointer',
                            transition: 'transform 0.2s',
                        }}
                        // 마우스 오버 시 효과 (선택 사항)
                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                        <div style={{ fontWeight: 'bold', color: '#007aff', marginBottom: '4px', fontSize: '15px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {memo.storeName}
                        </div>
                        <div style={{ fontSize: '13px', color: '#333', marginBottom: '6px' }}>
                            <span style={{ fontWeight: 'bold', color: '#dc3545' }}>{memo.keyword}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#6c757d' }}>
                            [{memo.category}]
                        </div>
                        <div style={{ marginTop: '8px', fontSize: '16px', fontWeight: 'bold', color: '#28a745' }}>
                            가격: {formatPrice(memo.price)}
                        </div>
                        {/* 이미지 태그는 EventItem에서 구현할 예정입니다. 여기서는 생략 */}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default HomeBanner;