// app/components/EventList.js
"use client";
import { useState, useEffect, useMemo } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import EventItem from './EventItem'; // 다음 단계에서 구현할 컴포넌트

// 분류 옵션 (관리자 등록 시 사용된 category 필드 기준)
const CATEGORIES = [
    { value: 'all', label: '전체 보기' },
    { value: '학원', label: '학원/교육' },
    { value: '식당', label: '식당/음식점' },
    { value: '카페', label: '카페/음료' },
    { value: '서비스', label: '생활 서비스' },
    { value: '기타', label: '기타' },
];

const SORT_OPTIONS = [
    { value: 'latest', label: '📅 최신순' },
    { value: 'price_asc', label: '💰 낮은 가격순' },
    { value: 'price_desc', label: '💸 높은 가격순' },
];


const EventList = () => {
    const [allMemos, setAllMemos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedSort, setSelectedSort] = useState('latest');
    
    // 🔥 [추가 필드 반영] price, imageUrl, isHot을 포함하도록 데이터 구조 정의
    useEffect(() => {
        const fetchAllMemos = async () => {
            try {
                const querySnapshot = await getDocs(collection(db, "memos"));
                const fetchedMemos = [];
                
                querySnapshot.forEach((doc) => {
                    const data = doc.data();
                    fetchedMemos.push({
                        id: doc.id,
                        storeName: data.storeName || '업체명 미정',
                        category: data.category || '기타',
                        keyword: data.keyword,
                        message: data.message || '상세 내용 없음',
                        price: data.price || 0, // Number 타입 (정렬을 위해 기본값 0)
                        imageUrl: data.imageUrl || '/default-event.png',
                        isHot: data.isHot || false,
                        startDate: data.startDate,
                        endDate: data.endDate,
                        createdAt: data.createdAt ? data.createdAt.toDate() : new Date(), // Date 객체로 변환
                    });
                });
                
                setAllMemos(fetchedMemos);
            } catch (error) {
                console.error("전체 메모를 가져오는 중 오류 발생:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchAllMemos();
    }, []);

    // 🚀 필터링 및 정렬 로직 (useMemo로 최적화)
    const filteredAndSortedMemos = useMemo(() => {
        let result = allMemos;

        // 1. 필터링 (Category)
        if (selectedCategory !== 'all') {
            // 카테고리는 소문자로 변환하여 비교 (대소문자 무시)
            result = result.filter(memo => memo.category.toLowerCase() === selectedCategory.toLowerCase());
        }

        // 2. 정렬
        result.sort((a, b) => {
            if (selectedSort === 'latest') {
                // 최신순 (생성일 기준 내림차순)
                return b.createdAt.getTime() - a.createdAt.getTime();
            } else if (selectedSort === 'price_asc') {
                // 낮은 가격순 (오름차순)
                return a.price - b.price;
            } else if (selectedSort === 'price_desc') {
                // 높은 가격순 (내림차순)
                return b.price - a.price;
            }
            return 0;
        });

        return result;
    }, [allMemos, selectedCategory, selectedSort]);

    
    if (loading) {
        return <div style={{ textAlign: 'center', padding: '40px', fontSize: '16px', color: '#007aff' }}>데이터를 불러오는 중입니다...</div>;
    }

    return (
        <div style={{ padding: '10px 0' }}>
            {/* 🛠️ 필터 및 정렬 UI */}
            <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', alignItems: 'center' }}>
                <span style={{ fontWeight: 'bold', color: '#555' }}>목록 옵션:</span>
                
                {/* 분류 드롭다운 */}
                <select 
                    value={selectedCategory} 
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    style={selectStyle}
                >
                    {CATEGORIES.map(cat => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                </select>

                {/* 정렬 드롭다운 */}
                <select 
                    value={selectedSort} 
                    onChange={(e) => setSelectedSort(e.target.value)}
                    style={selectStyle}
                >
                    {SORT_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
                
                <span style={{ marginLeft: 'auto', fontWeight: 'bold', color: '#007aff' }}>
                    총 {filteredAndSortedMemos.length} 건
                </span>
            </div>

            {/* 🚧 결과 목록 */}
            {filteredAndSortedMemos.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px', backgroundColor: '#f0f8ff', borderRadius: '8px', border: '1px solid #cceeff', color: '#007aff' }}>
                    선택한 조건에 맞는 할인 정보가 없습니다.
                </div>
            ) : (
                <div style={listGridStyle}>
                    {/* EventItem 컴포넌트에 데이터를 전달하여 목록을 렌더링 */}
                    {filteredAndSortedMemos.map((memo) => (
                        <EventItem key={memo.id} memo={memo} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default EventList;


// 🎨 스타일 정의
const selectStyle = {
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid #ccc',
    backgroundColor: 'white',
    fontSize: '15px',
    cursor: 'pointer',
};

const listGridStyle = {
    display: 'grid',
    // 4열 그리드로 표시 (화면 너비에 따라 자동으로 조정)
    gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', 
    gap: '20px',
    padding: '10px 0',
};