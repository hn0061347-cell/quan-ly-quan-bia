function ModalHoaDon({ billData, setShowBill }) {
  return (
    <div className="modal-backdrop" onClick={() => setShowBill(false)}>
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ padding: "20px" }}
      >
        <div className="receipt">
          <div className="receipt-brand">
            <strong>PHƯỚC LỘC</strong>
            <small>Billiards Club</small>
          </div>
          <div className="receipt-table">
            <span>
              <strong>Hóa đơn:</strong> {billData.tableName}
            </span>
            <span>
              <strong>Giờ vào:</strong>{" "}
              {new Date(billData.startTime).toLocaleString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </span>
            <span>
              <strong>Giờ ra:</strong>{" "}
              {new Date(billData.endTime).toLocaleString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </span>
            <span>
              <strong>Thời lượng:</strong> {billData.durationHours} giờ
            </span>
            <span>
              <strong>Thanh toán:</strong>{" "}
              {billData.paymentMethod === "transfer"
                ? "Chuyển khoản"
                : "Tiền mặt"}
            </span>
          </div>
          <div className="line">
            <span>Tiền giờ ({billData.durationHours}h):</span>
            <span>{billData.tableFee.toLocaleString()}đ</span>
          </div>
          {billData.items &&
            billData.items.map((item, idx) => (
              <div key={item.productId ?? `${item.name}-${idx}`} className="line">
                <span>
                  {item.name} (x{item.quantity})
                </span>
                <span>{(item.price * item.quantity).toLocaleString()}đ</span>
              </div>
            ))}
          <div className="totals">
            <span>
              Tổng đồ ăn/nước:{" "}
              <strong>{(billData.itemsTotal || 0).toLocaleString()}đ</strong>
            </span>
            <strong>
              <span>TỔNG THANH TOÁN:</span>
              <span>{billData.totalAmount.toLocaleString()}đ</span>
            </strong>
          </div>
          <p className="thanks">Cảm ơn quý khách và hẹn gặp lại!</p>
        </div>
        <div
          className="no-print"
          style={{ display: "flex", gap: "10px", marginTop: "15px" }}
        >
          <button onClick={() => window.print()} style={{ flex: 1 }}>
            In hóa đơn
          </button>
          <button
            className="primary"
            onClick={() => setShowBill(false)}
            style={{ flex: 1 }}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalHoaDon;
