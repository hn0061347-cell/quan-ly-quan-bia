export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const nav = [
  ["grid", "Quản lý bàn"],
  ["box", "Kho hàng"],
  ["chart", "Doanh thu & Hóa đơn"],
  ["cart", "Thống kê mặt hàng"],
  ["users", "Nhân viên"],
];

// Trang nhân viên (staff) được vào. Chủ quán (admin) vào được tất cả.
export const STAFF_PAGES = [
  "Quản lý bàn",
  "Kho hàng",
  "Doanh thu & Hóa đơn",
  "Thống kê mặt hàng",
];

export const INITIAL_CATEGORIES = [
  "Nước ngọt",
  "Bia",
  "Đồ ăn",
  "Snack",
  "Thuốc lá",
  "Khác",
];
