"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = () => {
    const adminPassword = process.env.NEXT_PUBLIC_ADMIN_PASSWORD;
    if (password === adminPassword) {
      sessionStorage.setItem("adminLoggedIn", "true");
      // 로그인 성공 → 관리자 페이지 이동
      router.push("/admin");
    } else {
      setError("비밀번호가 틀렸습니다.");
    }
  };

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h2>관리자 로그인</h2>
      <input
        type="password"
        placeholder="비밀번호 입력"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ padding: 8, width: 200, marginRight: 8 }}
      />
      <button onClick={handleLogin} style={{ padding: "8px 12px" }}>
        로그인
      </button>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}
