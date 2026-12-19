import { parseISODateTimeInput } from "../../tienich/ngayGio";

function ModalThanhToan({
  busy = false,
  checkoutEndDate,
  checkoutEndTime,
  checkoutPaymentMethod = "cash",
  checkoutStartDate,
  checkoutStartTime,
  checkoutTable,
  checkoutTimeEdited,
  handleConfirmCheckout,
  now,
  setCheckoutEndDate,
  setCheckoutEndTime,
  setCheckoutPaymentMethod,
  setCheckoutStartDate,
  setCheckoutStartTime,
  setCheckoutTable,
  setCheckoutTimeEdited,
}) {
  const sDate = checkoutTimeEdited
    ? parseISODateTimeInput(checkoutStartDate, checkoutStartTime)
    : new Date(checkoutTable.startTime || now);
  const eDate = checkoutTimeEdited
    ? parseISODateTimeInput(checkoutEndDate, checkoutEndTime)
    : now;

  const isRangeValid = sDate && eDate && eDate >= sDate;
  const durationHours = isRangeValid
    ? Math.max(0, (eDate - sDate) / (1000 * 60 * 60))
    : 0;
  const tableFee = Math.round(durationHours * (checkoutTable.hourly_rate || 0));
  const items = checkoutTable.items || [];
  const itemsTotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const totalAmount = tableFee + itemsTotal;

  const inputStyle = {
    width: "100%",
    padding: "7px 8px",
    borderRadius: "6px",
    border: "1px solid var(--border-color)",
    background: "var(--bg-body)",
    color: "var(--text-main)",
    fontSize: "12px",
  };

  return (
    <div
      className="modal-backdrop"
      onClick={() => !busy && setCheckoutTable(null)}
    >
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "430px", padding: "22px" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "14px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "18px" }}>
            Thanh toán: {checkoutTable.name}
          </h2>
          <button
            disabled={busy}
            onClick={() => setCheckoutTable(null)}
            style={{
              border: 0,
              background: "var(--bg-hover)",
              color: "var(--text-main)",
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "10px",
            marginBottom: "14px",
          }}
        >
          <div>
            <label
              style={{
                display: "block",
                fontSize: "11px",
                marginBottom: "4px",
                color: "var(--text-sub)",
              }}
            >
              Ngày / Giờ vào:
            </label>
            <div style={{ display: "grid", gap: "6px" }}>
              <input
                type="date"
                value={checkoutStartDate}
                onChange={(e) => {
                  setCheckoutTimeEdited(true);
                  setCheckoutStartDate(e.target.value);
                }}
                style={inputStyle}
              />
              <input
                type="time"
                value={checkoutStartTime}
                onChange={(e) => {
                  setCheckoutTimeEdited(true);
                  setCheckoutStartTime(e.target.value);
                }}
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: "11px",
                marginBottom: "4px",
                color: "var(--text-sub)",
              }}
            >
              Ngày / Giờ ra:
            </label>
            <div style={{ display: "grid", gap: "6px" }}>
              <input
                type="date"
                value={checkoutEndDate}
                onChange={(e) => {
                  setCheckoutTimeEdited(true);
                  setCheckoutEndDate(e.target.value);
                }}
                style={inputStyle}
              />
              <input
                type="time"
                value={checkoutEndTime}
                onChange={(e) => {
                  setCheckoutTimeEdited(true);
                  setCheckoutEndTime(e.target.value);
                }}
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        {/* TẠM TÍNH TRƯỚC KHI XÁC NHẬN */}
        <div
          style={{
            background: "var(--bg-sub)",
            border: "1px solid var(--border-color)",
            borderRadius: "8px",
            padding: "12px",
            marginBottom: "16px",
            fontSize: "12px",
            display: "grid",
            gap: "6px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "var(--text-sub)" }}>
              Tiền giờ ({durationHours.toFixed(2)}h ×{" "}
              {(checkoutTable.hourly_rate || 0).toLocaleString()}đ/h):
            </span>
            <strong>{tableFee.toLocaleString()}đ</strong>
          </div>

          {items.length > 0 && (
            <div
              style={{
                borderTop: "1px dashed var(--border-dashed)",
                paddingTop: "6px",
                display: "grid",
                gap: "4px",
              }}
            >
              {items.map((it) => (
                <div
                  key={it.productId}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    color: "var(--text-sub)",
                  }}
                >
                  <span>
                    {it.name} (x{it.quantity})
                  </span>
                  <span>{(it.price * it.quantity).toLocaleString()}đ</span>
                </div>
              ))}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderTop: "1px solid var(--border-color)",
              paddingTop: "8px",
              fontSize: "14px",
              color: "var(--accent)",
            }}
          >
            <strong>TỔNG TẠM TÍNH:</strong>
            <strong>{totalAmount.toLocaleString()}đ</strong>
          </div>
          {!isRangeValid && (
            <div style={{ color: "#dc2626", fontSize: "11px" }}>
              Thời gian ra không được nhỏ hơn thời gian vào!
            </div>
          )}
        </div>

        {/* PHƯƠNG THỨC THANH TOÁN */}
        <div style={{ marginBottom: "16px" }}>
          <div
            style={{
              fontSize: "11px",
              color: "var(--text-sub)",
              marginBottom: "6px",
            }}
          >
            Phương thức thanh toán:
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {[
              ["cash", "Tiền mặt"],
              ["transfer", "Chuyển khoản"],
            ].map(([val, label]) => {
              const active = checkoutPaymentMethod === val;
              return (
                <button
                  key={val}
                  type="button"
                  disabled={busy}
                  onClick={() => setCheckoutPaymentMethod(val)}
                  style={{
                    padding: "9px 10px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 600,
                    border: active
                      ? "2px solid var(--accent)"
                      : "1px solid var(--border-color)",
                    background: active ? "var(--bg-active)" : "var(--bg-card)",
                    color: "var(--text-main)",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
          }}
        >
          <button
            className="secondary"
            disabled={busy}
            onClick={() => setCheckoutTable(null)}
          >
            Hủy
          </button>
          <button
            className="primary"
            disabled={busy || !isRangeValid}
            onClick={handleConfirmCheckout}
          >
            {busy ? "Đang xử lý..." : "Xác nhận thanh toán"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalThanhToan;
