function ModalSuaHoaDon({
  busy = false,
  computedDuration,
  computedItemsTotal,
  computedTableFee,
  computedTotalAmount,
  editBillEndDate,
  editBillEndTime,
  editBillItems,
  editBillPaymentMethod = "cash",
  editBillStartDate,
  editBillStartTime,
  editingBill,
  handleAddEditBillItem,
  handleUpdateBill,
  isTimeRangeValid = true,
  onPrint,
  productToAdd,
  products,
  setEditBillEndDate,
  setEditBillEndTime,
  setEditBillPaymentMethod,
  setEditBillStartDate,
  setEditBillStartTime,
  setEditingBill,
  setProductToAdd,
  updateEditBillItemQuantity,
}) {
  return (
    <div
      className="modal-backdrop"
      onClick={() => !busy && setEditingBill(null)}
    >
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "480px", padding: "24px" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "15px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "18px" }}>
            Chi tiết / Sửa hóa đơn: {editingBill.tableName}
          </h2>
          <button
            onClick={() => setEditingBill(null)}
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
            marginBottom: "15px",
          }}
        >
          <div>
            <label
              style={{
                display: "block",
                fontSize: "11px",
                color: "var(--text-sub)",
                marginBottom: "4px",
              }}
            >
              Ngày / Giờ vào:
            </label>
            <div style={{ display: "grid", gap: "6px" }}>
              <input
                type="date"
                value={editBillStartDate}
                onChange={(e) => setEditBillStartDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 8px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                }}
              />
              <input
                type="time"
                value={editBillStartTime}
                onChange={(e) => setEditBillStartTime(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 8px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                }}
              />
            </div>
          </div>
          <div>
            <label
              style={{
                display: "block",
                fontSize: "11px",
                color: "var(--text-sub)",
                marginBottom: "4px",
              }}
            >
              Ngày / Giờ ra:
            </label>
            <div style={{ display: "grid", gap: "6px" }}>
              <input
                type="date"
                value={editBillEndDate}
                onChange={(e) => setEditBillEndDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 8px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                }}
              />
              <input
                type="time"
                value={editBillEndTime}
                onChange={(e) => setEditBillEndTime(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 8px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ marginBottom: "15px" }}>
          <label
            style={{
              display: "block",
              fontSize: "11px",
              color: "var(--text-sub)",
              marginBottom: "4px",
            }}
          >
            Thêm món vào hóa đơn cũ:
          </label>
          <div style={{ display: "flex", gap: "8px" }}>
            <select
              value={productToAdd}
              onChange={(e) => setProductToAdd(e.target.value)}
              style={{
                flex: 1,
                padding: "8px",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-body)",
                color: "var(--text-main)",
              }}
            >
              <option value="">-- Chọn món --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.price.toLocaleString()}đ)
                </option>
              ))}
            </select>
            <button className="secondary" onClick={handleAddEditBillItem}>
              Thêm
            </button>
          </div>
        </div>

        <div
          style={{
            maxHeight: "180px",
            overflowY: "auto",
            marginBottom: "15px",
            border: "1px solid var(--border-color)",
            borderRadius: "6px",
            padding: "8px",
          }}
        >
          {editBillItems.map((item) => (
            <div
              key={item.productId ?? `name:${item.name}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 0",
                borderBottom: "1px solid var(--border-color)",
              }}
            >
              <div>
                <strong style={{ fontSize: "13px" }}>{item.name}</strong>
                <div style={{ fontSize: "11px", color: "var(--text-sub)" }}>
                  {item.price.toLocaleString()}đ
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <button
                  className="secondary"
                  style={{ padding: "2px 6px" }}
                  onClick={() => updateEditBillItemQuantity(item, -1)}
                >
                  -
                </button>
                <span style={{ fontSize: "13px", fontWeight: "bold" }}>
                  {item.quantity}
                </span>
                <button
                  className="secondary"
                  style={{ padding: "2px 6px" }}
                  onClick={() => updateEditBillItemQuantity(item, 1)}
                >
                  +
                </button>
              </div>
            </div>
          ))}
          {editBillItems.length === 0 && (
            <p
              style={{
                textAlign: "center",
                color: "var(--text-muted)",
                fontSize: "12px",
                margin: "10px 0",
              }}
            >
              Chưa có món nào trong hóa đơn.
            </p>
          )}
        </div>

        <div
          style={{
            background: "var(--bg-sub)",
            padding: "10px",
            borderRadius: "6px",
            marginBottom: "15px",
            fontSize: "12px",
            display: "grid",
            gap: "4px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Tiền giờ ({computedDuration.toFixed(2)}h):</span>{" "}
            <strong>{computedTableFee.toLocaleString()}đ</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Tiền món:</span>{" "}
            <strong>{computedItemsTotal.toLocaleString()}đ</strong>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderTop: "1px solid var(--border-color)",
              paddingTop: "4px",
              color: "var(--accent)",
              fontSize: "14px",
            }}
          >
            <span>Tổng cộng:</span>{" "}
            <strong>{computedTotalAmount.toLocaleString()}đ</strong>
          </div>
          {!isTimeRangeValid && (
            <div style={{ color: "#dc2626", fontSize: "11px" }}>
              Thời gian ra không được nhỏ hơn thời gian vào!
            </div>
          )}
        </div>

        <div style={{ marginBottom: "15px" }}>
          <label
            style={{
              display: "block",
              fontSize: "11px",
              color: "var(--text-sub)",
              marginBottom: "6px",
            }}
          >
            Phương thức thanh toán:
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {[
              ["cash", "Tiền mặt"],
              ["transfer", "Chuyển khoản"],
            ].map(([val, label]) => {
              const active = editBillPaymentMethod === val;
              return (
                <button
                  key={val}
                  type="button"
                  disabled={busy}
                  onClick={() => setEditBillPaymentMethod(val)}
                  style={{
                    padding: "8px 10px",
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
            flexWrap: "wrap",
          }}
        >
          {onPrint && (
            <button
              className="secondary"
              disabled={busy}
              onClick={onPrint}
              style={{ marginRight: "auto" }}
            >
              In hóa đơn
            </button>
          )}
          <button
            className="secondary"
            disabled={busy}
            onClick={() => setEditingBill(null)}
          >
            Hủy
          </button>
          <button
            className="primary"
            disabled={busy || !isTimeRangeValid}
            onClick={handleUpdateBill}
          >
            {busy ? "Đang lưu..." : "Lưu hóa đơn"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalSuaHoaDon;
