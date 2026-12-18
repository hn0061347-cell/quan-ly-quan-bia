import { useState } from "react";
import { API_BASE } from "./hangSo";

export default function DangNhap({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Đăng nhập thất bại");
      onLogin(data.user, data.token);
    } catch (err) {
      setError(
        err.message || "Không thể kết nối máy chủ. Vui lòng kiểm tra Backend.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <div className="login-logo">
          <img src="/images/logo.png" alt="Phước Lộc Billiards" />
        </div>
        <p className="login-eyebrow">PHƯỚC LỘC BILLIARDS CLUB</p>
        <h1>Đăng nhập hệ thống</h1>
        <p className="login-description">
          Vui lòng đăng nhập để tiếp tục quản lý câu lạc bộ
        </p>
        <label htmlFor="login-user">Tên đăng nhập</label>
        <input
          id="login-user"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Nhập tên đăng nhập"
          required
        />
        <label htmlFor="login-password">Mật khẩu</label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Nhập mật khẩu"
          required
        />
        {error && <div className="login-error">{error}</div>}
        <button className="login-submit" disabled={loading}>
          {loading ? "Đang xác thực..." : "ĐĂNG NHẬP"}
        </button>
        <p className="login-footnote">Hệ thống quản lý vận hành · Phước Lộc</p>
      </form>
    </div>
  );
}
