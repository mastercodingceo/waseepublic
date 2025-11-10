// app/components/EventItem.js
"use client";
import { useState } from 'react';

const EventItem = ({ memo }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    // 가격을 한국 원화 형식으로 포맷하는 헬퍼 함수
    const formatPrice = (p) => {
        if (p === 0) return '가격 미정';
        return `${p.toLocaleString()}원`;
    };

    // 날짜 포맷팅 (YYYY.MM.DD)
    const formatDate = (dateString) => {
        if (!dateString) return '미입력';
        return dateString.replace(/-/g, '.');
    }

    return (
        <>
            {/* 1. 할인 정보 카드 */}
            <div 
                style={cardStyle}
                // 마우스 오버 시 효과 (선택 사항)
                onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-3px)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
                {/* 1-1. 이미지 및 HOT 태그 */}
                <div style={imageContainerStyle}>
                    {/* 🔥 3x3cm (약 113x113px) 정사각형 비율 유지 */}
                    <img 
                        src={memo.imageUrl} 
                        alt={`${memo.storeName} 행사 품목`} 
                        style={imageStyle} 
                        onError={(e) => { e.target.onerror = null; e.target.src = '/default-event.png' }} // 이미지 오류 시 대체 이미지
                    />
                    {memo.isHot && <span style={hotTagStyle}>🔥 HOT</span>}
                </div>

                {/* 1-2. 텍스트 정보 */}
                <div style={contentStyle}>
                    <div style={categoryStyle}>[{memo.category || '기타'}]</div>
                    
                    {/* 업체명 (Bolding) */}
                    <h3 style={storeNameStyle}>
                        {memo.storeName}
                    </h3>
                    
                    {/* 행사 품목 / 키워드 */}
                    <p style={keywordStyle}>
                        행사 품목: <strong>{memo.keyword}</strong>
                    </p>

                    {/* 가격 */}
                    <div style={priceStyle}>
                        {formatPrice(memo.price)}
                    </div>
                </div>

                {/* 1-3. 상세 버튼 */}
                <button 
                    onClick={() => setIsModalOpen(true)}
                    style={detailButtonStyle}
                >
                    상세 보기
                </button>
            </div>

            {/* 2. 상세 정보 모달 */}
            {isModalOpen && (
                <div style={modalOverlayStyle} onClick={() => setIsModalOpen(false)}>
                    <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => setIsModalOpen(false)} style={modalCloseButtonStyle}>✖</button>
                        
                        <h2 style={{ color: '#007aff', marginBottom: '10px' }}>{memo.storeName}</h2>
                        <h4 style={{ color: '#dc3545', margin: '5px 0 15px' }}>{memo.keyword}</h4>

                        <p style={modalDetailTextStyle}>
                            <strong>기간: </strong> 
                            {formatDate(memo.startDate)} ~ {formatDate(memo.endDate)}
                        </p>
                        
                        <p style={modalDetailTextStyle}>
                            <strong>분류: </strong> {memo.category}
                        </p>

                        <p style={modalDetailTextStyle}>
                            <strong>가격: </strong> <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#28a745' }}>{formatPrice(memo.price)}</span>
                        </p>
                        
                        <hr style={{ margin: '15px 0', border: '1px solid #eee' }} />

                        <p style={{ ...modalDetailTextStyle, whiteSpace: 'pre-wrap' }}>
                            <strong>상세 내용:</strong>
                            <br/>
                            {memo.message}
                        </p>

                    </div>
                </div>
            )}
        </>
    );
};

export default EventItem;


// 🎨 스타일 정의
const cardStyle = {
    border: '1px solid #e0e0e0',
    borderRadius: '10px',
    padding: '10px',
    backgroundColor: 'white',
    boxShadow: '0 4px 8px rgba(0,0,0,0.05)',
    transition: 'transform 0.2s',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
};

const imageContainerStyle = {
    width: '100%',
    paddingTop: '100%', // 1:1 비율 유지를 위한 트릭
    position: 'relative',
    marginBottom: '10px',
    borderRadius: '6px',
    overflow: 'hidden',
};

const imageStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover', // 이미지가 컨테이너를 꽉 채우도록
};

const hotTagStyle = {
    position: 'absolute',
    top: '5px',
    right: '5px',
    backgroundColor: 'rgba(220, 53, 69, 0.9)', // 빨간색
    color: 'white',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 'bold',
    zIndex: 10,
};

const contentStyle = {
    flexGrow: 1, // 남은 공간을 채우도록 설정
};

const categoryStyle = {
    fontSize: '12px',
    color: '#888',
    marginBottom: '3px',
};

const storeNameStyle = {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333',
    margin: '0 0 5px 0',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
};

const keywordStyle = {
    fontSize: '14px',
    color: '#555',
    margin: '0 0 10px 0',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
};

const priceStyle = {
    fontSize: '18px',
    fontWeight: '900',
    color: '#007aff',
    marginBottom: '10px',
};

const detailButtonStyle = {
    padding: '8px',
    backgroundColor: '#007aff',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    marginTop: 'auto', // 카드의 바닥에 버튼을 붙임
    transition: 'background-color 0.2s',
};

// 모달 스타일
const modalOverlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2000,
};

const modalContentStyle = {
    backgroundColor: 'white',
    padding: '30px',
    borderRadius: '12px',
    width: '90%',
    maxWidth: '500px',
    position: 'relative',
    boxShadow: '0 5px 15px rgba(0, 0, 0, 0.3)',
};

const modalCloseButtonStyle = {
    position: 'absolute',
    top: '10px',
    right: '10px',
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: '#666',
};

const modalDetailTextStyle = {
    fontSize: '15px',
    color: '#333',
    lineHeight: '1.6',
    marginBottom: '8px',
};