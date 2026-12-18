function ModalThanhToan({
  checkoutEndDate,
  checkoutEndTime,
  checkoutStartDate,
  checkoutStartTime,
  checkoutTable,
  handleConfirmCheckout,
  setCheckoutEndDate,
  setCheckoutEndTime,
  setCheckoutStartDate,
  setCheckoutStartTime,
  setCheckoutTable,
}) {
  return (
    <div className="modal-backdrop" onClick={() => setCheckoutTable(null)}>
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "340px", padding: "18px" }}
      >
        <h2 style={{ margin: "0 0 12px", fontSize: "17px" }}>
          Thanh toán: {checkoutTable.name}
        </h2>
        <div style={{ display: "grid", gap: "10px", marginBottom: "16px" }}>
          <div>
            <label
              style={{
                display: "block",
                fontSize: "11px",
                marginBottom: "3px",
                color: "var(--text-sub)",
              }}
            >
              Vào (DD/MM/YYYY - HH:mm):
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "88px 55px",
                gap: "6px",
              }}
            >
              <input
                type="text"
                placeholder="DD/MM/YYYY"
                value={checkoutStartDate}
                onChange={(e) => setCheckoutStartDate(e.target.value)}
                style={{
                  padding: "6px 6px",
                  borderRadius: "5px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                  fontSize: "11px",
                  textAlign: "center",
                }}
              />
              <input
                type="text"
                placeholder="HH:mm"
                value={checkoutStartTime}
                onChange={(e) => setCheckoutStartTime(e.target.value)}
                style={{
                  padding: "6px 6px",
                  borderRadius: "5px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                  fontSize: "11px",
                  textAlign: "center",
                }}
              />
            </div>
          </div>
          <div>
            <label
              style={{
                display: "block",
                fontSize: "11px",
                marginBottom: "3px",
                color: "var(--text-sub)",
              }}
            >
              Ra (DD/MM/YYYY - HH:mm):
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "88px 55px",
                gap: "6px",
              }}
            >
              <input
                type="text"
                placeholder="DD/MM/YYYY"
                value={checkoutEndDate}
                onChange={(e) => setCheckoutEndDate(e.target.value)}
                style={{
                  padding: "6px 6px",
                  borderRadius: "5px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                  fontSize: "11px",
                  textAlign: "center",
                }}
              />
              <input
                type="text"
                placeholder="HH:mm"
                value={checkoutEndTime}
                onChange={(e) => setCheckoutEndTime(e.target.value)}
                style={{
                  padding: "6px 6px",
                  borderRadius: "5px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                  fontSize: "11px",
                  textAlign: "center",
                }}
              />
            </div>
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
            onClick={() => setCheckoutTable(null)}
          >
            Hủy
          </button>
          <button className="primary" onClick={handleConfirmCheckout}>
            Xác nhận thanh toán
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalThanhToan;
