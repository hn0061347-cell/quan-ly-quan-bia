// Bộ chọn kỳ xem dữ liệu dùng chung cho các tab: theo NGÀY hoặc theo THÁNG.
// ky = { mode: "day" | "month", value: "YYYY-MM-DD" | "YYYY-MM" }

const pad = (n) => String(n).padStart(2, "0");

// Chuỗi ngày theo giờ máy người dùng (không dùng toISOString để khỏi lệch múi giờ)
export const ngayStr = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const kyMacDinh = () => ({
  mode: "day",
  value: ngayStr(new Date()),
});

// Một mốc thời gian (ISO) có nằm trong kỳ đã chọn không
export const trongKy = (iso, ky) => {
  if (!iso) return false;
  const d = ngayStr(new Date(iso));
  return ky.mode === "day" ? d === ky.value : d.slice(0, 7) === ky.value;
};

// Đổi kỳ thành khoảng ngày [from, to] (YYYY-MM-DD) để gửi lên server
export const khoangKy = (ky) => {
  if (ky.mode === "day") return { from: ky.value, to: ky.value };
  const [y, m] = ky.value.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${ky.value}-01`, to: `${ky.value}-${pad(last)}` };
};

export const nhanKy = (ky) => {
  if (ky.mode === "month") {
    const [y, m] = ky.value.split("-");
    return `Tháng ${m}/${y}`;
  }
  const [y, m, d] = ky.value.split("-");
  return `Ngày ${d}/${m}/${y}`;
};

const dichKy = (ky, step) => {
  if (ky.mode === "month") {
    const [y, m] = ky.value.split("-").map(Number);
    const d = new Date(y, m - 1 + step, 1);
    return {
      mode: "month",
      value: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`,
    };
  }
  const [y, m, d] = ky.value.split("-").map(Number);
  return { mode: "day", value: ngayStr(new Date(y, m - 1, d + step)) };
};

const box = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  flexWrap: "wrap",
  padding: "10px 14px",
  marginBottom: "18px",
  background: "var(--bg-card)",
  border: "1px solid var(--border-color)",
  borderRadius: "8px",
  color: "var(--text-main)",
};
const inp = {
  padding: "6px 8px",
  borderRadius: "6px",
  border: "1px solid var(--border-color)",
  background: "var(--bg-card)",
  color: "var(--text-main)",
};

function BoLocKy({ ky, setKy }) {
  const homNay = ngayStr(new Date());

  const doiCheDo = (mode) => {
    if (mode === ky.mode) return;
    if (mode === "month") setKy({ mode, value: ky.value.slice(0, 7) });
    else
      setKy({
        mode,
        value:
          ky.value.slice(0, 7) === homNay.slice(0, 7)
            ? homNay
            : `${ky.value}-01`,
      });
  };

  const veHienTai = () =>
    setKy(
      ky.mode === "month"
        ? { mode: "month", value: homNay.slice(0, 7) }
        : { mode: "day", value: homNay },
    );

  return (
    <div style={box}>
      <div className="filters" style={{ padding: "3px" }}>
        <button
          className={ky.mode === "day" ? "active" : ""}
          onClick={() => doiCheDo("day")}
          style={{ fontSize: "12px", padding: "6px 14px" }}
        >
          Theo ngày
        </button>
        <button
          className={ky.mode === "month" ? "active" : ""}
          onClick={() => doiCheDo("month")}
          style={{ fontSize: "12px", padding: "6px 14px" }}
        >
          Theo tháng
        </button>
      </div>

      <button
        onClick={() => setKy(dichKy(ky, -1))}
        title="Kỳ trước"
        style={{ padding: "6px 10px" }}
      >
        ‹
      </button>
      <input
        type={ky.mode === "month" ? "month" : "date"}
        value={ky.value}
        onChange={(e) =>
          e.target.value && setKy({ mode: ky.mode, value: e.target.value })
        }
        style={inp}
      />
      <button
        onClick={() => setKy(dichKy(ky, 1))}
        title="Kỳ sau"
        style={{ padding: "6px 10px" }}
      >
        ›
      </button>
      <button onClick={veHienTai} style={{ padding: "6px 12px" }}>
        {ky.mode === "month" ? "Tháng này" : "Hôm nay"}
      </button>

      <strong style={{ marginLeft: "auto", fontSize: "14px" }}>
        Đang xem: {nhanKy(ky)}
      </strong>
    </div>
  );
}

export default BoLocKy;
