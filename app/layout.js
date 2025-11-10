// app/layout.js
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "WASEE: 내 주변 할인 정보",
  description: "WASEE와 함께 주변의 HOT한 할인 정보를 놓치지 마세요!",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        {/* Kakao Map SDK를 비동기로 로드하기 위한 메타데이터. 
            NEXT_PUBLIC_KAKAO_KEY는 .env 파일에 설정되어 있어야 합니다. */}
        <script
          defer
          src={`https://dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_KEY}&libraries=services,clusterer&autoload=false`}
        ></script>
      </head>
      <body className={inter.className} style={{ margin: 0, padding: 0 }}>
        {/* 모든 페이지에 공통으로 적용될 네비게이션 바 */}
        <Navbar />
        
        {/* 페이지별 내용이 들어갈 부분 */}
        <main style={{ 
          minHeight: 'calc(100vh - 100px)', // Navbar와 Footer 높이를 고려하여 설정
          paddingTop: '60px', // Navbar 높이만큼 공백 추가
          paddingBottom: '40px', // Footer 높이만큼 공백 추가
          maxWidth: '1200px', // 페이지 최대 너비 설정 (선택 사항)
          margin: '0 auto', 
        }}>
          {children}
        </main>
        
        {/* 모든 페이지에 공통으로 적용될 푸터 */}
        <Footer />
      </body>
    </html>
  );
}