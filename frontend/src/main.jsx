import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { API_BASE } from "./hangSo";

// Tự động gắn token đăng nhập vào mọi request gọi tới backend.
// Nếu server trả 401 (hết phiên) thì đăng xuất để người dùng đăng nhập lại.
const rawFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  if (!url.startsWith(API_BASE)) return rawFetch(input, init);
  const token = sessionStorage.getItem("billiards_token");
  const headers = new Headers(init.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await rawFetch(input, { ...init, headers });
  if (res.status === 401 && !url.endsWith("/api/auth/login") && token) {
    sessionStorage.removeItem("billiards_token");
    sessionStorage.removeItem("billiards_user");
    window.location.reload();
  }
  return res;
};

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
