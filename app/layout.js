import "./globals.css"; // globals.css에 Tailwind import 필요
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase"; // firebase.js 경로는 프로젝트에 맞게 확인해주세요.

// 모든 페이지에서 사용할 이벤트 데이터 불러오기
async function getEventData() {
    try {
        const snapshot = await getDocs(collection(db, "memos"));
        const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            // Firestore Timestamp 처리 (필요시)
            createdAt: doc.data().createdAt?.toDate()?.toISOString() || null,
        }));
        return data;
    } catch (error) {
        console.error("Failed to fetch event data in layout:", error);
        return [];
    }
}

export const metadata = {
    title: "WASEE - Hot Sale Events",
    description: "지역 할인 행사 정보 플랫폼",
};

export default async function RootLayout({ children }) {
    // 모든 이벤트를 미리 서버 컴포넌트에서 로드
    const allEvents = await getEventData();

    return (
        <html lang="ko">
            <body>
                <main>
                    {/* 클라이언트 컴포넌트에 서버에서 가져온 데이터를 전달 */}
                    {/* 이벤트 목록, 분류 목록 추출 등의 로직은 클라이언트 컴포넌트에서 처리 */}
                    <div id="event-data" data-events={JSON.stringify(allEvents)} style={{ display: 'none' }}></div>
                    {children}
                </main>
            </body>
        </html>
    );
}

// globals.css 파일에는 최소한 아래 내용이 포함되어야 합니다.
/*
@tailwind base;
@tailwind components;
@tailwind utilities;
*/