function ModalThemSuaBan({
  busy = false,
  editingTable,
  handleSaveTable,
  setShowTableModal,
  setTableForm,
  tableForm,
}) {
  return (
    <div
      className="modal-backdrop"
      onClick={() => !busy && setShowTableModal(false)}
    >
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "360px", padding: "20px" }}
      >
        <h2 style={{ margin: "0 0 15px", fontSize: "18px" }}>
          {editingTable ? "Sửa thông tin bàn" : "Thêm bàn mới"}
        </h2>
        <div style={{ display: "grid", gap: "12px", marginBottom: "20px" }}>
          <div>
            <label
              style={{
                display: "block",
                fontSize: "12px",
                marginBottom: "4px",
                color: "var(--text-sub)",
              }}
            >
              Tên bàn:
            </label>
            <input
              type="text"
              placeholder="VD: Bàn 05, Bàn VIP 3..."
              value={tableForm.name}
              onChange={(e) =>
                setTableForm({ ...tableForm, name: e.target.value })
              }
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
                marginBottom: "4px",
                color: "var(--text-sub)",
              }}
            >
              Đơn giá giờ (Đơn vị nghìn/h):
            </label>
            <input
              type="number"
              min="0"
              placeholder="VD: 60 (tương ứng 60.000đ/h)"
              value={tableForm.hourly_rate}
              onChange={(e) =>
                setTableForm({ ...tableForm, hourly_rate: e.target.value })
              }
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
            onClick={() => setShowTableModal(false)}
          >
            Hủy
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={handleSaveTable}
          >
            {busy ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalThemSuaBan;
