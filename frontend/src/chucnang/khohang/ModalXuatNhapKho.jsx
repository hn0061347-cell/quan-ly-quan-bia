function ModalXuatNhapKho({
  busy = false,
  handleStockTransaction,
  setStockModal,
  setStockNote,
  setStockQty,
  stockModal,
  stockNote,
  stockQty,
  trackedProducts,
}) {
  return (
    <div className="modal-backdrop" onClick={() => setStockModal(null)}>
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "400px", padding: "22px" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: "18px",
              color: stockModal.type === "import" ? "#0f766e" : "#c84f5b",
            }}
          >
            {stockModal.type === "import"
              ? "Tạo phiếu Nhập kho"
              : "Tạo phiếu Xuất kho"}
          </h2>
          <button
            onClick={() => setStockModal(null)}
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

        <div style={{ display: "grid", gap: "12px", marginBottom: "20px" }}>
          <div>
            <label
              style={{
                display: "block",
                fontSize: "12px",
                marginBottom: "5px",
                color: "var(--text-sub)",
              }}
            >
              Chọn sản phẩm:
            </label>
            <select
              value={stockModal.productId}
              onChange={(e) =>
                setStockModal({ ...stockModal, productId: e.target.value })
              }
              style={{
                width: "100%",
                padding: "9px",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-body)",
                color: "var(--text-main)",
              }}
            >
              <option value="">-- Chọn sản phẩm --</option>
              {trackedProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Tồn hiện tại: {p.stock})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: "12px",
                marginBottom: "5px",
                color: "var(--text-sub)",
              }}
            >
              Số lượng (Mặc định: 1):
            </label>
            <input
              type="number"
              min="1"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              style={{
                width: "100%",
                padding: "9px",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-body)",
                color: "var(--text-main)",
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: "12px",
                marginBottom: "5px",
                color: "var(--text-sub)",
              }}
            >
              Ghi chú:
            </label>
            <input
              type="text"
              placeholder="VD: Nhập hàng từ nhà cung cấp..."
              value={stockNote}
              onChange={(e) => setStockNote(e.target.value)}
              style={{
                width: "100%",
                padding: "9px",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-body)",
                color: "var(--text-main)",
              }}
            />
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
            onClick={() => setStockModal(null)}
          >
            Hủy
          </button>
          <button
            disabled={busy}
            onClick={handleStockTransaction}
            style={{
              padding: "10px 16px",
              borderRadius: "7px",
              border: "none",
              background:
                stockModal.type === "import" ? "#0f766e" : "#c84f5b",
              color: "white",
              fontWeight: "600",
              fontSize: "12px",
            }}
          >
            {busy ? "Đang xử lý..." : "Xác nhận"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalXuatNhapKho;
