function ModalSuaGioVao({
  busy = false,
  editTableTime,
  handleUpdateStartTime,
  newStartDateInput,
  newStartTimeInput,
  setEditTableTime,
  setNewStartDateInput,
  setNewStartTimeInput,
}) {
  return (
    <div
      className="modal-backdrop"
      onClick={() => !busy && setEditTableTime(null)}
    >
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "360px", padding: "20px" }}
      >
        <h2 style={{ margin: "0 0 15px", fontSize: "16px" }}>
          Sửa giờ vào: {editTableTime.name}
        </h2>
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
                fontSize: "12px",
                marginBottom: "5px",
                color: "var(--text-sub)",
              }}
            >
              Ngày bắt đầu:
            </label>
            <input
              type="date"
              value={newStartDateInput}
              onChange={(e) => setNewStartDateInput(e.target.value)}
              style={{
                width: "100%",
                padding: "8px",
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
              Giờ bắt đầu:
            </label>
            <input
              type="time"
              value={newStartTimeInput}
              onChange={(e) => setNewStartTimeInput(e.target.value)}
              style={{
                width: "100%",
                padding: "8px",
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
            onClick={() => setEditTableTime(null)}
          >
            Hủy
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={handleUpdateStartTime}
          >
            {busy ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalSuaGioVao;
