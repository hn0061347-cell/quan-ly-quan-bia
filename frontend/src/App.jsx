import { useCallback, useEffect, useState } from "react";
import BieuTuong from "./thanhphan/BieuTuong";
import DangNhap from "./DangNhap";
import { API_BASE, INITIAL_CATEGORIES, STAFF_PAGES, nav } from "./hangSo";
import BoLocKy, { khoangKy, kyMacDinh, trongKy } from "./BoLocKy";
import TrangDoanhThu from "./chucnang/doanhthu/TrangDoanhThu";
import TrangKhoHang from "./chucnang/khohang/TrangKhoHang";
import TrangNhanVien from "./chucnang/nhanvien/TrangNhanVien";
import TrangQuanLyBan from "./chucnang/quanlyban/TrangQuanLyBan";
import TrangThongKe from "./chucnang/thongke/TrangThongKe";

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("billiards_user") || "null");
    } catch {
      return null;
    }
  });
  const [active, setActive] = useState("Quản lý bàn");
  const [ky, setKy] = useState(kyMacDinh); // kỳ xem dữ liệu (ngày/tháng) dùng chung các tab
  const [searchQuery, setSearchQuery] = useState("");
  const [tables, setTables] = useState([]);
  const [products, setProducts] = useState([]);
  const [bills, setBills] = useState([]);
  const [inventoryLogs, setInventoryLogs] = useState([]);
  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem("billiards_categories");
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : INITIAL_CATEGORIES;
    } catch {
      return INITIAL_CATEGORIES;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("billiards_categories", JSON.stringify(categories));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }, [categories]);

  const [now, setNow] = useState(new Date());
  const [connectionError, setConnectionError] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark",
  );

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.body.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const { from, to } = khoangKy(ky);
      const qs = new URLSearchParams({ from, to }).toString();
      const [resT, resP, resB, resL] = await Promise.all([
        fetch(`${API_BASE}/api/tables`),
        fetch(`${API_BASE}/api/products`),
        fetch(`${API_BASE}/api/bills?${qs}`),
        fetch(`${API_BASE}/api/inventory/logs?${qs}`),
      ]);
      if (resT.ok) setTables(await resT.json());
      if (resP.ok) {
        const productList = await resP.json();
        setProducts(productList);
        const dbCats = Array.from(
          new Set(productList.map((p) => p.category).filter(Boolean)),
        );
        if (dbCats.length > 0) {
          setCategories((prev) => {
            const missing = dbCats.filter((c) => !prev.includes(c));
            return missing.length > 0 ? [...prev, ...missing] : prev;
          });
        }
      }
      if (resB.ok) setBills(await resB.json());
      if (resL.ok) setInventoryLogs(await resL.json());
      if (resT.ok && resP.ok && resB.ok && resL.ok) {
        setConnectionError(false);
      } else {
        setConnectionError(true);
      }
    } catch (err) {
      console.error("Lỗi kết nối server:", err);
      setConnectionError(true);
    }
  }, [ky.mode, ky.value]);

  useEffect(() => {
    if (!currentUser) return;
    fetchData();
    const interval = setInterval(() => {
      if (!document.hidden) fetchData();
    }, 5000);
    const onVisible = () => {
      if (!document.hidden) fetchData();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [currentUser, fetchData]);

  const isAdmin = currentUser?.role === "admin";
  const billsInPeriod = bills.filter((b) => trongKy(b.endTime, ky));
  const logsInPeriod = inventoryLogs.filter((l) => trongKy(l.date, ky));
  const visibleNav = isAdmin
    ? nav
    : nav.filter(([, label]) => STAFF_PAGES.includes(label));

  const q = searchQuery.trim().toLowerCase();
  const visibleTables = tables.filter((t) =>
    t.name.toLowerCase().includes(q),
  );
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q),
  );
  const filteredBills = !q
    ? billsInPeriod
    : billsInPeriod.filter(
        (b) =>
          (b.tableName || "").toLowerCase().includes(q) ||
          (b.paymentMethod === "transfer" ? "chuyển khoản" : "tiền mặt").includes(
            q,
          ) ||
          (b.items || []).some((it) =>
            (it.name || "").toLowerCase().includes(q),
          ),
      );
  const showHeaderSearch = active !== "Nhân viên";
  const searchPlaceholder =
    active === "Quản lý bàn"
      ? "Tìm tên bàn..."
      : active === "Kho hàng"
        ? "Tìm sản phẩm, danh mục..."
        : active === "Doanh thu & Hóa đơn"
          ? "Tìm theo tên bàn, món, thanh toán..."
          : "Tìm tên mặt hàng...";

  const handleLogin = (user, token) => {
    sessionStorage.setItem("billiards_token", token);
    sessionStorage.setItem("billiards_user", JSON.stringify(user));
    setCurrentUser(user);
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, { method: "POST" });
    } catch (e) {
      console.error(e);
    }
    sessionStorage.removeItem("billiards_user");
    sessionStorage.removeItem("billiards_token");
    setCurrentUser(null);
    setActive("Quản lý bàn");
  };

  if (!currentUser) return <DangNhap onLogin={handleLogin} />;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <img src="/images/logo.png" alt="Logo Phúc Lộc" />
          </div>
          <div>
            <strong>PHƯỚC LỘC</strong>
            <small>BILLIARDS CLUB</small>
          </div>
        </div>
        <nav>
          <p className="nav-label">VẬN HÀNH</p>
          {visibleNav.map(([icon, label]) => (
            <button
              key={label}
              className={`nav-item ${active === label ? "active" : ""}`}
              onClick={() => setActive(label)}
            >
              <BieuTuong name={icon} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main>
        <header>
          {showHeaderSearch ? (
            <div className="search">
              <BieuTuong name="search" size={18} />
              <input
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          ) : (
            <div style={{ flex: 1 }} />
          )}
          <div className="header-right">
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-sub)",
                display: "flex",
                alignItems: "center",
                cursor: "pointer",
                padding: "8px",
              }}
              title={
                isDarkMode ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"
              }
            >
              <BieuTuong name={isDarkMode ? "sun" : "moon"} size={22} />
            </button>
            <div className="clock">
              <BieuTuong name="clock" size={18} />
              <span>{now.toLocaleTimeString("vi-VN")}</span>
            </div>
            <div className="user-session">
              <span className="user-avatar">
                {(currentUser.name || currentUser.username || "A")
                  .charAt(0)
                  .toUpperCase()}
              </span>
              <span className="user-name">
                {currentUser.name || currentUser.username}
              </span>
              <button
                className="logout-button"
                onClick={handleLogout}
                title="Đăng xuất"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </header>

        <section className="content">
          {connectionError && (
            <div className="status-banner">
              <span>
                Đang mất kết nối hoặc máy chủ đang khởi động lại (trên Render
                gói Free có thể mất 20–40 giây)...
              </span>
              <button
                className="secondary"
                style={{ padding: "5px 10px", fontSize: "11px" }}
                onClick={fetchData}
              >
                Thử lại ngay
              </button>
            </div>
          )}

          {active !== "Quản lý bàn" && <BoLocKy ky={ky} setKy={setKy} />}

          {active === "Quản lý bàn" && (
            <TrangQuanLyBan
              tables={visibleTables}
              allTables={tables}
              products={products}
              categories={categories}
              canEdit={isAdmin}
              now={now}
              onRefresh={fetchData}
              onUpdateTable={(updated) =>
                setTables((prev) =>
                  prev.map((t) => (t.id === updated.id ? updated : t)),
                )
              }
            />
          )}

          {active === "Kho hàng" && (
            <TrangKhoHang
              canEdit={isAdmin}
              periodBills={billsInPeriod}
              categories={categories}
              setCategories={setCategories}
              filteredProducts={filteredProducts}
              allProducts={products}
              setProducts={setProducts}
              inventoryLogs={logsInPeriod}
              onRefresh={fetchData}
            />
          )}

          {active === "Doanh thu & Hóa đơn" && (
            <TrangDoanhThu
              bills={filteredBills}
              canEdit={isAdmin}
              tables={tables}
              products={products}
              onRefresh={fetchData}
            />
          )}

          {active === "Thống kê mặt hàng" && (
            <TrangThongKe bills={billsInPeriod} searchQuery={searchQuery} />
          )}

          {isAdmin && active === "Nhân viên" && (
            <TrangNhanVien currentUser={currentUser} ky={ky} />
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
