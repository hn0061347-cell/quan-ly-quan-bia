function ModalChuyenBan({
  availableTables,
  busy = false,
  handleConfirmTransfer,
  setTargetTableId,
  setTransferTable,
  targetTableId,
  transferTable,
}) {
  const selectedTarget =
    availableTables.find((t) => t.id === targetTableId) || null;
  const itemCount = (transferTable.items || []).reduce(
    (s, it) => s + it.quantity,
    0,
  );
  const itemsTotal = (transferTable.items || []).reduce(
    (s, it) => s + it.price * it.quantity,
    0,
  );
  const rateChanged =
    selectedTarget && selectedTarget.hourly_rate !== transferTable.hourly_rate;

  return (
    <div
      className="modal-backdrop"
      onClick={() => !busy && setTransferTable(null)}
    >
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "440px", padding: "22px" }}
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
            Chuyển bàn: {transferTable.name}
          </h2>
          <button
            disabled={busy}
            onClick={() => setTransferTable(null)}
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
            background: "var(--bg-sub)",
            border: "1px solid var(--border-color)",
            borderRadius: "8px",
            padding: "10px 12px",
            marginBottom: "14px",
            fontSize: "12px",
            display: "grid",
            gap: "4px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "var(--text-sub)" }}>Bàn hiện tại:</span>
            <strong>
              {transferTable.name} ({transferTable.hourly_rate.toLocaleString()}
              đ/h)
            </strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "var(--text-sub)" }}>Giờ vào:</span>
            <strong>
              {transferTable.startTime
                ? new Date(transferTable.startTime).toLocaleTimeString(
                    "vi-VN",
                    { hour: "2-digit", minute: "2-digit" },
                  )
                : "—"}
            </strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "var(--text-sub)" }}>Món đã gọi:</span>
            <strong>
              {itemCount > 0
                ? `${itemCount} món (${itemsTotal.toLocaleString()}đ)`
                : "Chưa gọi món"}
            </strong>
          </div>
        </div>

        <div style={{ marginBottom: "14px" }}>
          <div
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--text-main)",
              marginBottom: "8px",
            }}
          >
            Chọn bàn trống để chuyển đến:
          </div>

          {availableTables.length === 0 ? (
            <div
              style={{
                padding: "14px",
                textAlign: "center",
                borderRadius: "8px",
                border: "1px dashed var(--border-color)",
                color: "var(--text-sub)",
                fontSize: "12px",
              }}
            >
              Hiện không còn bàn trống nào để chuyển.
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(115px, 1fr))",
                gap: "8px",
                maxHeight: "220px",
                overflowY: "auto",
                padding: "2px",
              }}
            >
              {availableTables.map((t) => {
                const isSelected = t.id === targetTableId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={busy}
                    onClick={() => setTargetTableId(t.id)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: "2px",
                      padding: "9px 10px",
                      borderRadius: "8px",
                      border: isSelected
                        ? "2px solid var(--accent)"
                        : "1px solid var(--border-color)",
                      background: isSelected
                        ? "var(--bg-active)"
                        : "var(--bg-card)",
                      color: "var(--text-main)",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <strong style={{ fontSize: "13px" }}>{t.name}</strong>
                    <span
                      style={{ fontSize: "11px", color: "var(--text-sub)" }}
                    >
                      {t.hourly_rate.toLocaleString()}đ/h
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {rateChanged && (
          <div
            style={{
              background: "#fef3c7",
              color: "#92400e",
              border: "1px solid #f59e0b",
              borderRadius: "8px",
              padding: "8px 10px",
              fontSize: "11px",
              marginBottom: "14px",
              lineHeight: 1.4,
            }}
          >
            Lưu ý: <strong>{selectedTarget.name}</strong> có đơn giá{" "}
            <strong>{selectedTarget.hourly_rate.toLocaleString()}đ/h</strong>{" "}
            (khác giá bàn cũ {transferTable.hourly_rate.toLocaleString()}đ/h).
            Khi thanh toán, hệ thống sẽ tính theo đơn giá bàn mới từ giờ vào ban
            đầu.
          </div>
        )}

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
            onClick={() => setTransferTable(null)}
          >
            Hủy
          </button>
          <button
            className="primary"
            disabled={busy || !selectedTarget}
            onClick={handleConfirmTransfer}
          >
            {busy ? "Đang chuyển..." : "Xác nhận chuyển bàn"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalChuyenBan;
