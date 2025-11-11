"use client";
import React, { useRef } from 'react';
import EventItems from './EventItems'; // 업체 아이템 재사용
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';

export default function HomeBanner({ hotEvents, formatPrice }) {
    const scrollRef = useRef(null);

    if (hotEvents.length === 0) return null;

    const scroll = (direction) => {
        if (scrollRef.current) {
            const containerWidth = scrollRef.current.offsetWidth;
            const scrollAmount = containerWidth / 2; // 한 화면의 절반 정도 이동
            
            if (direction === 'left') {
                scrollRef.current.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
            } else {
                scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            }
        }
    };

    return (
        <section className="my-8">
            <h2 className="text-2xl sm:text-3xl font-bold mb-4 flex items-center text-gray-800">
    <Flame className="w-6 h-6 mr-2 text-red-500" /> {/* Fire -> Flame으로 변경 */}
    <span className="text-red-600">[ HOT 할인 행사! ]</span>
</h2>

            <div className="relative">
                {/* 좌우 스크롤 버튼 (데스크톱/태블릿에서만 보이고 모바일에서는 숨김) */}
                <button 
                    onClick={() => scroll('left')} 
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white rounded-full shadow-lg hover:bg-gray-100 hidden sm:block"
                >
                    <ChevronLeft className="w-6 h-6 text-gray-700" />
                </button>
                <button 
                    onClick={() => scroll('right')} 
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white rounded-full shadow-lg hover:bg-gray-100 hidden sm:block"
                >
                    <ChevronRight className="w-6 h-6 text-gray-700" />
                </button>

                {/* HOT 이벤트 목록 (모바일 최적화: 세로 한줄, 터치 슬라이드, 한 화면에 2개 업체) */}
                <div 
                    ref={scrollRef}
                    className="flex overflow-x-scroll snap-x snap-mandatory hide-scrollbar pb-2"
                    style={{ WebkitOverflowScrolling: 'touch' }} // iOS에서 부드러운 스크롤링
                >
                    {hotEvents.map((event, index) => (
                        <div 
                            key={event.id} 
                            // 모바일: 1/2 화면 너비 (한 화면에 2개), 데스크톱: 1/4 (4개)
                            className="flex-shrink-0 w-1/2 sm:w-1/3 md:w-1/4 snap-start px-2"
                        >
                            <EventItems event={event} formatPrice={formatPrice} isHot={true} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

// 스크롤바 숨김을 위한 CSS (globals.css에 추가하거나 style 태그 사용)
/*
.hide-scrollbar {
    -ms-overflow-style: none;  // IE and Edge
    scrollbar-width: none;  // Firefox
}
.hide-scrollbar::-webkit-scrollbar {
    display: none;  // Chrome, Safari, Opera
}
*/