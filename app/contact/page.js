// app/contact/page.js

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
// import { Suspense } from 'react'; // ⬅️ Suspense 제거됨

export default function ContactPage() {
    return (
        <div className="min-h-screen flex flex-col">
            
            {/* ⬅️ 외부 Suspense 제거됨 */}
            <Navbar /> 

            <main className="flex-grow container mx-auto p-8 max-w-screen-xl">
                <h2 className="text-3xl font-bold mb-6 text-gray-800">✉️ 문의하기</h2>
                {/* ... (나머지 내용 유지) ... */}
            </main>
            <Footer />
        </div>
    );
}