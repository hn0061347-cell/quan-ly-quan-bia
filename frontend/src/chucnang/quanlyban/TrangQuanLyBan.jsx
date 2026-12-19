import { useState } from "react";
import BieuTuong from "../../thanhphan/BieuTuong";
import { API_BASE } from "../../hangSo";
import {
  formatDateInput,
  formatTimeInput,
  parseISODateTimeInput,
} from "../../tienich/ngayGio";
import ModalChuyenBan from "./ModalChuyenBan";
import ModalGoiMon from "./ModalGoiMon";
import ModalHoaDon from "./ModalHoaDon";
import ModalSuaGioVao from "./ModalSuaGioVao";
import ModalThanhToan from "./ModalThanhToan";
import ModalThemSuaBan from "./ModalThemSuaBan";

function TrangQuanLyBan({
  tables,
  allTables,
  products,
  categories,
  canEdit = false,
  now,
  onRefresh,
  onUpdateTable,
}) {
  const [showTableModal, setShowTableModal] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [tableForm, setTableForm] = useState({ name: "", hourly_rate: 60 });

  const [editTableTime, setEditTableTime] = useState(null);
  const [newStartDateInput, setNewStartDateInput] = useState("");
  const [newStartTimeInput, setNewStartTimeInput] = useState("");

  const [checkoutTable, setCheckoutTable] = useState(null);
  const [checkoutStartDate, setCheckoutStartDate] = useState("");
  const [checkoutStartTime, setCheckoutStartTime] = useState("");
  const [checkoutEndDate, setCheckoutEndDate] = useState("");
  const [checkoutEndTime, setCheckoutEndTime] = useState("");
  const [checkoutTimeEdited, setCheckoutTimeEdited] = useState(false);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState("cash");
  const [transferTable, setTransferTable] = useState(null);
  const [targetTableId, setTargetTableId] = useState(null);
  const [busy, setBusy] = useState(false);

  const [showBill, setShowBill] = useState(false);
  const [billData, setBillData] = useState(null);

  const [activeOrderTableId, setActiveOrderTableId] = useState(null);
  const activeOrderTable =
    allTables.find(
      (t) => t.id === activeOrderTableId && t.status === "occupied",
    ) || null;
  const setActiveOrderTable = (tableOrNull) =>
    setActiveOrderTableId(tableOrNull ? tableOrNull.id : null);

  const [orderInputs, setOrderInputs] = useState({});
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [orderCategoryFilter, setOrderCategoryFilter] = useState("Tất cả");

  const formatElapsedTime = (startTime) => {
    if (!startTime) return "00:00:00";
    const diff = Math.floor((now - new Date(startTime)) / 1000);
    if (diff < 0) return "00:00:00";
    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    const seconds = (diff % 3600) % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0",
    )}:${String(seconds).padStart(2, "0")}`;
  };

  const handleSaveTable = async () => {
    if (busy) return;
    if (!tableForm.name) {
      alert("Vui lòng nhập tên bàn!");
      return;
    }
    const url = editingTable
      ? `${API_BASE}/api/tables/${editingTable.id}`
      : `${API_BASE}/api/tables`;
    const method = editingTable ? "PUT" : "POST";

    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tableForm.name,
          hourly_rate: Number(tableForm.hourly_rate) * 1000,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setShowTableModal(false);
        setEditingTable(null);
        setTableForm({ name: "", hourly_rate: 60 });
        onRefresh();
      } else {
        alert(data.message || "Có lỗi xảy ra!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTable = async (id, name) => {
    if (busy) return;
    if (!window.confirm(`Bạn có chắc chắn muốn xóa bàn "${name}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/tables/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onRefresh();
      } else {
        alert(data.message || "Không thể xóa bàn này!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleOpenTable = async (id, e) => {
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/tables/${id}/open`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onRefresh();
      } else {
        alert(data.message || "Không thể mở bàn!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleCancelTable = async (table, e) => {
    e.stopPropagation();
    if (busy) return;
    const itemCount = (table.items || []).reduce((s, it) => s + it.quantity, 0);
    const msg =
      itemCount > 0
        ? `Hủy mở "${table.name}"? Bàn sẽ về trạng thái trống, ${itemCount} món đã gọi sẽ được hoàn lại tồn kho và KHÔNG tạo hóa đơn.`
        : `Hủy mở "${table.name}"? Bàn sẽ về trạng thái trống và không tạo hóa đơn.`;
    if (!window.confirm(msg)) return;

    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/tables/${table.id}/cancel`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onRefresh();
      } else {
        alert(data.message || "Không thể hủy mở bàn!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmTransfer = async () => {
    if (!transferTable || !targetTableId || busy) return;
    setBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/tables/${transferTable.id}/transfer`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetTableId }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setTransferTable(null);
        setTargetTableId(null);
        onRefresh();
      } else {
        alert(data.message || "Không thể chuyển bàn!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateStartTime = async () => {
    if (!editTableTime || busy) return;
    const updatedDate = parseISODateTimeInput(
      newStartDateInput,
      newStartTimeInput,
    );
    if (!updatedDate) {
      alert("Vui lòng chọn ngày và giờ bắt đầu hợp lệ!");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/tables/${editTableTime.id}/time`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ startTime: updatedDate.toISOString() }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEditTableTime(null);
        onRefresh();
      } else {
        alert(data.message || "Không thể cập nhật giờ vào!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCheckout = async () => {
    if (!checkoutTable || busy) return;
    let payload = { paymentMethod: checkoutPaymentMethod };
    if (checkoutTimeEdited) {
      const sDate = parseISODateTimeInput(checkoutStartDate, checkoutStartTime);
      const eDate = parseISODateTimeInput(checkoutEndDate, checkoutEndTime);
      if (!sDate || !eDate) {
        alert("Vui lòng chọn ngày và giờ vào/ra hợp lệ!");
        return;
      }
      if (eDate < sDate) {
        alert("Thời gian ra không được nhỏ hơn thời gian vào!");
        return;
      }
      payload = {
        paymentMethod: checkoutPaymentMethod,
        customStartTime: sDate.toISOString(),
        customEndTime: eDate.toISOString(),
      };
    }

    setBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/tables/${checkoutTable.id}/close`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCheckoutTable(null);
        setBillData(data.bill);
        setShowBill(true);
        onRefresh();
      } else {
        alert(data.message || "Không thể thanh toán bàn này!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleAddOrder = async (productId, quantity) => {
    if (!activeOrderTable || busy) return;
    setBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/tables/${activeOrderTable.id}/order`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onUpdateTable(data.table);
        onRefresh();
      } else {
        alert(data.message || "Không thể cập nhật món!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleOrderInputChange = (productId, value) => {
    setOrderInputs((prev) => ({ ...prev, [productId]: value }));
  };

  const updateQuantityInput = (productId, delta) => {
    setOrderInputs((prev) => {
      const currentVal =
        prev[productId] !== undefined && prev[productId] !== ""
          ? parseInt(prev[productId], 10)
          : 1;
      const newVal = Math.max(1, currentVal + delta);
      return { ...prev, [productId]: newVal };
    });
  };

  const handleAddOrderClick = (productId) => {
    const val = orderInputs[productId];
    const qty = val && val !== "" ? parseInt(val, 10) : 1;
    if (!Number.isInteger(qty) || qty <= 0) return;
    handleAddOrder(productId, qty);
    setOrderInputs((prev) => ({ ...prev, [productId]: "" }));
  };

  return (
    <>
      <div className="title-row">
        <div>
          <p className="eyebrow">VẬN HÀNH TRỰC TIẾP</p>
          <h1>Quản lý bàn & Gọi món nhanh</h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
          {canEdit && (
            <button
              className="primary"
              onClick={() => {
                setEditingTable(null);
                setTableForm({ name: "", hourly_rate: 60 });
                setShowTableModal(true);
              }}
              style={{ padding: "8px 14px", fontSize: "12px" }}
            >
              <BieuTuong name="plus" size={16} /> Thêm bàn mới
            </button>
          )}
          <div
            style={{
              textAlign: "right",
              color: "var(--text-sub)",
              fontSize: "13px",
              fontWeight: "500",
            }}
          >
            <span>
              {now.toLocaleDateString("vi-VN", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </div>
        </div>
      </div>

      <div className="table-grid">
        {tables.map((table) => {
          const itemsTotal = table.items
            ? table.items.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0,
              )
            : 0;
          return (
            <article className={`table-card ${table.status}`} key={table.id}>
              <div
                className="card-top"
                style={{ justifyContent: "space-between" }}
              >
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span className="table-number">
                    {String(table.id).padStart(2, "0")}
                  </span>
                  <span className={`status-pill ${table.status}`}>
                    <i></i>
                    {table.status === "available" ? "Sẵn sàng" : "Đang chơi"}
                  </span>
                </div>
                {canEdit && table.status === "available" && (
                  <div style={{ display: "flex", gap: "4px" }}>
                    <button
                      onClick={() => {
                        setEditingTable(table);
                        setTableForm({
                          name: table.name,
                          hourly_rate: table.hourly_rate / 1000,
                        });
                        setShowTableModal(true);
                      }}
                      style={{
                        border: 0,
                        background: "transparent",
                        color: "var(--text-sub)",
                        cursor: "pointer",
                        padding: "2px",
                      }}
                      title="Sửa tên / giá bàn"
                    >
                      <BieuTuong name="edit" size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteTable(table.id, table.name)}
                      disabled={busy}
                      style={{
                        border: 0,
                        background: "transparent",
                        color: "#dc2626",
                        cursor: "pointer",
                        padding: "2px",
                      }}
                      title="Xóa bàn"
                    >
                      <BieuTuong name="trash" size={14} />
                    </button>
                  </div>
                )}
                {table.status === "occupied" && (
                  <div style={{ display: "flex", gap: "5px" }}>
                    <button
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        const firstEmpty = allTables.find(
                          (t) => t.status === "available",
                        );
                        setTransferTable(table);
                        setTargetTableId(firstEmpty ? firstEmpty.id : null);
                      }}
                      title="Chuyển bàn đang chơi sang bàn trống khác"
                      style={{
                        border: "1px solid #93c5fd",
                        background: "transparent",
                        color: "#2563eb",
                        borderRadius: "5px",
                        padding: "2px 7px",
                        fontSize: "10px",
                        fontWeight: "600",
                      }}
                    >
                      Chuyển bàn
                    </button>
                    <button
                      disabled={busy}
                      onClick={(e) => handleCancelTable(table, e)}
                      title="Hủy mở bàn (hoàn kho, không tạo hóa đơn)"
                      style={{
                        border: "1px solid #fca5a5",
                        background: "transparent",
                        color: "#dc2626",
                        borderRadius: "5px",
                        padding: "2px 7px",
                        fontSize: "10px",
                        fontWeight: "600",
                      }}
                    >
                      Hủy bàn
                    </button>
                  </div>
                )}
              </div>
              <div className="card-info">
                <div>
                  <small>BÀN</small>
                  <strong>{table.name}</strong>
                </div>
                <div className="card-value">
                  <small>ĐƠN GIÁ</small>
                  <strong>{table.hourly_rate.toLocaleString()}đ/h</strong>
                </div>
              </div>

              {table.status === "occupied" && (
                <div
                  style={{
                    padding: "8px 12px",
                    background: "var(--bg-sub)",
                    borderTop: "1px solid var(--border-color)",
                    fontSize: "11px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "4px",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ color: "var(--text-sub)" }}>Giờ vào:</span>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <strong style={{ color: "var(--text-main)" }}>
                        {table.startTime
                          ? new Date(table.startTime).toLocaleTimeString(
                              "vi-VN",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              },
                            )
                          : ""}
                      </strong>
                      <button
                        className="secondary"
                        style={{ padding: "2px 6px", fontSize: "11px" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditTableTime(table);
                          const d = new Date(table.startTime || new Date());
                          setNewStartDateInput(formatDateInput(d));
                          setNewStartTimeInput(formatTimeInput(d));
                        }}
                      >
                        Sửa giờ
                      </button>
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ color: "var(--text-sub)" }}>
                      Thời gian chơi:
                    </span>
                    <strong
                      style={{
                        color: "#c84f5b",
                        fontFamily: "monospace",
                      }}
                    >
                      {formatElapsedTime(table.startTime)}
                    </strong>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop: "1px dashed var(--border-dashed)",
                      paddingTop: "4px",
                    }}
                  >
                    <span style={{ color: "var(--text-sub)" }}>
                      Đồ ăn/Nước
                      {table.items?.length > 0
                        ? ` (${table.items.reduce((s, it) => s + it.quantity, 0)} món)`
                        : ""}
                      :
                    </span>
                    <strong style={{ color: "var(--accent)" }}>
                      {itemsTotal.toLocaleString()}đ
                    </strong>
                  </div>
                </div>
              )}

              <div className="card-bottom">
                {table.status === "available" ? (
                  <button
                    className="open"
                    disabled={busy}
                    onClick={(e) => handleOpenTable(table.id, e)}
                  >
                    <BieuTuong name="plus" size={17} /> Mở bàn
                  </button>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      gap: "5px",
                      width: "100%",
                    }}
                  >
                    <button
                      className="secondary"
                      disabled={busy}
                      style={{
                        flex: 1,
                        padding: "6px",
                        fontSize: "11px",
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveOrderTable(table);
                      }}
                    >
                      {table.items?.length > 0 ? "Gọi / Sửa món" : "+ Gọi món"}
                    </button>
                    <button
                      className="checkout"
                      disabled={busy}
                      style={{ flex: 1 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCheckoutTable(table);
                        setCheckoutTimeEdited(false);
                        setCheckoutPaymentMethod("cash");
                        const s = new Date(table.startTime || new Date());
                        setCheckoutStartDate(formatDateInput(s));
                        setCheckoutStartTime(formatTimeInput(s));
                        const eDate = new Date();
                        setCheckoutEndDate(formatDateInput(eDate));
                        setCheckoutEndTime(formatTimeInput(eDate));
                      }}
                    >
                      Thanh toán
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* CÁC MODAL CỦA TAB QUẢN LÝ BÀN */}
      {showTableModal && (
        <ModalThemSuaBan
          busy={busy}
          editingTable={editingTable}
          handleSaveTable={handleSaveTable}
          setShowTableModal={setShowTableModal}
          setTableForm={setTableForm}
          tableForm={tableForm}
        />
      )}

      {editTableTime && (
        <ModalSuaGioVao
          busy={busy}
          editTableTime={editTableTime}
          handleUpdateStartTime={handleUpdateStartTime}
          newStartDateInput={newStartDateInput}
          newStartTimeInput={newStartTimeInput}
          setEditTableTime={setEditTableTime}
          setNewStartDateInput={setNewStartDateInput}
          setNewStartTimeInput={setNewStartTimeInput}
        />
      )}

      {checkoutTable && (
        <ModalThanhToan
          busy={busy}
          checkoutEndDate={checkoutEndDate}
          checkoutEndTime={checkoutEndTime}
          checkoutPaymentMethod={checkoutPaymentMethod}
          checkoutStartDate={checkoutStartDate}
          checkoutStartTime={checkoutStartTime}
          checkoutTable={checkoutTable}
          checkoutTimeEdited={checkoutTimeEdited}
          handleConfirmCheckout={handleConfirmCheckout}
          now={now}
          setCheckoutEndDate={setCheckoutEndDate}
          setCheckoutEndTime={setCheckoutEndTime}
          setCheckoutPaymentMethod={setCheckoutPaymentMethod}
          setCheckoutStartDate={setCheckoutStartDate}
          setCheckoutStartTime={setCheckoutStartTime}
          setCheckoutTable={setCheckoutTable}
          setCheckoutTimeEdited={setCheckoutTimeEdited}
        />
      )}

      {showBill && billData && (
        <ModalHoaDon billData={billData} setShowBill={setShowBill} />
      )}

      {transferTable && (
        <ModalChuyenBan
          availableTables={allTables.filter((t) => t.status === "available")}
          busy={busy}
          handleConfirmTransfer={handleConfirmTransfer}
          setTargetTableId={setTargetTableId}
          setTransferTable={setTransferTable}
          targetTableId={targetTableId}
          transferTable={transferTable}
        />
      )}

      {activeOrderTable && (
        <ModalGoiMon
          activeOrderTable={activeOrderTable}
          busy={busy}
          categories={categories}
          handleAddOrder={handleAddOrder}
          handleAddOrderClick={handleAddOrderClick}
          handleOrderInputChange={handleOrderInputChange}
          orderCategoryFilter={orderCategoryFilter}
          orderInputs={orderInputs}
          orderSearchQuery={orderSearchQuery}
          products={products}
          setActiveOrderTable={setActiveOrderTable}
          setOrderCategoryFilter={setOrderCategoryFilter}
          setOrderSearchQuery={setOrderSearchQuery}
          updateQuantityInput={updateQuantityInput}
        />
      )}
    </>
  );
}

export default TrangQuanLyBan;
