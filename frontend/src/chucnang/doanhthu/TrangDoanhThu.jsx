import { useState } from "react";
import { API_BASE } from "../../hangSo";
import {
  formatDateInput,
  formatTimeInput,
  parseISODateTimeInput,
} from "../../tienich/ngayGio";
import ModalHoaDon from "../quanlyban/ModalHoaDon";
import ModalSuaHoaDon from "./ModalSuaHoaDon";

function TrangDoanhThu({ bills, canEdit = false, tables, products, onRefresh }) {
  const [editingBill, setEditingBill] = useState(null);
  const [printingBill, setPrintingBill] = useState(null);
  const [busy, setBusy] = useState(false);
  const [editBillStartDate, setEditBillStartDate] = useState("");
  const [editBillStartTime, setEditBillStartTime] = useState("");
  const [editBillEndDate, setEditBillEndDate] = useState("");
  const [editBillEndTime, setEditBillEndTime] = useState("");
  const [editBillItems, setEditBillItems] = useState([]);
  const [editBillPaymentMethod, setEditBillPaymentMethod] = useState("cash");
  const [productToAdd, setProductToAdd] = useState("");

  const updateEditBillItemQuantity = (targetItem, delta) => {
    setEditBillItems((prev) =>
      prev
        .map((item) => {
          const isSame =
            targetItem.productId != null
              ? item.productId === targetItem.productId
              : item.productId == null && item.name === targetItem.name;
          if (isSame) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0),
    );
  };

  const handleAddEditBillItem = () => {
    if (!productToAdd) return;
    const product = products.find((p) => p.id === parseInt(productToAdd, 10));
    if (!product) return;

    setEditBillItems((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
        },
      ];
    });
    setProductToAdd("");
  };

  let computedDuration = 0;
  let computedTableFee = 0;
  let computedItemsTotal = 0;
  let computedTotalAmount = 0;
  let isTimeRangeValid = true;

  if (editingBill) {
    const sDate = parseISODateTimeInput(editBillStartDate, editBillStartTime);
    const eDate = parseISODateTimeInput(editBillEndDate, editBillEndTime);
    isTimeRangeValid = Boolean(sDate && eDate && eDate >= sDate);

    if (isTimeRangeValid) {
      computedDuration = Math.max(0, (eDate - sDate) / (1000 * 60 * 60));
    }

    const currentTable = tables.find((t) => t.name === editingBill.tableName);
    const rate =
      editingBill.hourlyRate != null
        ? editingBill.hourlyRate
        : currentTable
          ? currentTable.hourly_rate
          : Number(editingBill.durationHours) > 0
            ? Math.round(editingBill.tableFee / Number(editingBill.durationHours))
            : editingBill.tableName.includes("VIP")
              ? 100000
              : 60000;
    computedTableFee = Math.round(computedDuration * rate);

    computedItemsTotal = editBillItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    computedTotalAmount = computedTableFee + computedItemsTotal;
  }

  const handleUpdateBill = async () => {
    if (!editingBill || busy) return;

    const sDate = parseISODateTimeInput(editBillStartDate, editBillStartTime);
    const eDate = parseISODateTimeInput(editBillEndDate, editBillEndTime);

    if (!sDate || !eDate) {
      alert("Vui lòng nhập đầy đủ ngày và giờ hợp lệ!");
      return;
    }
    if (eDate < sDate) {
      alert("Thời gian ra không được nhỏ hơn thời gian vào!");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/bills/${editingBill.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startTime: sDate.toISOString(),
          endTime: eDate.toISOString(),
          items: editBillItems,
          paymentMethod: editBillPaymentMethod,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEditingBill(null);
        onRefresh();
      } else {
        alert(data.message || "Lỗi cập nhật hóa đơn");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBill = async (bill) => {
    if (!canEdit || busy) return;
    if (
      !window.confirm(
        `Xóa hóa đơn ${bill.tableName} (${bill.totalAmount.toLocaleString()}đ)? Các món có theo dõi kho trong hóa đơn sẽ được hoàn lại tồn kho.`,
      )
    )
      return;
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/bills/${bill.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (editingBill?.id === bill.id) setEditingBill(null);
        onRefresh();
      } else {
        alert(data.message || "Không thể xóa hóa đơn!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const handlePrintFromEditModal = () => {
    if (!editingBill) return;
    const origStart = new Date(editingBill.startTime);
    const origEnd = new Date(editingBill.endTime);
    const changed =
      editBillStartDate !== formatDateInput(origStart) ||
      editBillStartTime !== formatTimeInput(origStart) ||
      editBillEndDate !== formatDateInput(origEnd) ||
      editBillEndTime !== formatTimeInput(origEnd) ||
      editBillPaymentMethod !== (editingBill.paymentMethod || "cash") ||
      JSON.stringify(editBillItems) !== JSON.stringify(editingBill.items || []);
    if (changed) {
      alert("Bạn có thay đổi chưa lưu. Hãy bấm 'Lưu hóa đơn' trước khi in!");
      return;
    }
    setPrintingBill(editingBill);
  };

  const cashTotal = bills
    .filter((b) => (b.paymentMethod || "cash") !== "transfer")
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const transferTotal = bills
    .filter((b) => b.paymentMethod === "transfer")
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        <h1
          style={{
            margin: 0,
            fontSize: "22px",
            color: "var(--text-main)",
          }}
        >
          Doanh thu & Hóa đơn
        </h1>
        <p
          style={{
            margin: "5px 0 0",
            fontSize: "12px",
            color: "var(--text-sub)",
          }}
        >
          Tổng hợp và phân tách chi tiết nguồn thu nhập
        </p>
      </div>

      <div className="stats-grid-4">
        <div
          style={{
            background: "var(--bg-card)",
            padding: "18px 15px",
            borderRadius: "10px",
            border: "1px solid var(--border-color)",
          }}
        >
          <small
            style={{
              color: "var(--text-sub)",
              fontSize: "11px",
              fontWeight: "600",
            }}
          >
            TỔNG SỐ HÓA ĐƠN
          </small>
          <h2
            style={{
              margin: "8px 0 0",
              fontSize: "22px",
              color: "var(--text-main)",
            }}
          >
            {bills.length} đơn
          </h2>
        </div>
        <div
          style={{
            background: "var(--bg-card)",
            padding: "18px 15px",
            borderRadius: "10px",
            border: "1px solid var(--border-color)",
          }}
        >
          <small
            style={{
              color: "var(--text-sub)",
              fontSize: "11px",
              fontWeight: "600",
            }}
          >
            DOANH THU TIỀN GIỜ
          </small>
          <h2
            style={{
              margin: "8px 0 0",
              fontSize: "22px",
              color: "#0f766e",
            }}
          >
            {bills
              .reduce((sum, b) => sum + (b.tableFee || 0), 0)
              .toLocaleString()}
            đ
          </h2>
        </div>
        <div
          style={{
            background: "var(--bg-card)",
            padding: "18px 15px",
            borderRadius: "10px",
            border: "1px solid var(--border-color)",
          }}
        >
          <small
            style={{
              color: "var(--text-sub)",
              fontSize: "11px",
              fontWeight: "600",
            }}
          >
            DOANH THU ĐỒ ĂN/NƯỚC
          </small>
          <h2
            style={{
              margin: "8px 0 0",
              fontSize: "22px",
              color: "#b45309",
            }}
          >
            {bills
              .reduce((sum, b) => sum + (b.itemsTotal || 0), 0)
              .toLocaleString()}
            đ
          </h2>
        </div>
        <div
          style={{
            background: "var(--bg-card)",
            padding: "18px 15px",
            borderRadius: "10px",
            border: "1px solid var(--border-color)",
            borderBottom: "4px solid #0b4f9c",
          }}
        >
          <small
            style={{
              color: "var(--text-sub)",
              fontSize: "11px",
              fontWeight: "600",
            }}
          >
            TỔNG DOANH THU
          </small>
          <h2
            style={{
              margin: "8px 0 0",
              fontSize: "22px",
              color: "var(--accent)",
            }}
          >
            {bills
              .reduce((sum, b) => sum + (b.totalAmount || 0), 0)
              .toLocaleString()}
            đ
          </h2>
          <div
            style={{
              marginTop: "6px",
              fontSize: "11px",
              color: "var(--text-sub)",
            }}
          >
            TM: {cashTotal.toLocaleString()}đ · CK:{" "}
            {transferTotal.toLocaleString()}đ
          </div>
        </div>
      </div>

      <div
        style={{
          background: "var(--bg-card)",
          borderRadius: "10px",
          border: "1px solid var(--border-color)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "15px 20px",
            background: "var(--bg-sub)",
            borderBottom: "1px solid var(--border-color)",
            fontWeight: "600",
            fontSize: "13px",
            color: "var(--text-main)",
          }}
        >
          Lịch sử hóa đơn gần đây
        </div>
        <div className="bills-list">
          {bills
            .slice()
            .reverse()
            .map((b) => (
              <div key={b.id} className="bill-row">
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flexWrap: "wrap",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "14px",
                        color: "var(--text-main)",
                      }}
                    >
                      {b.tableName}
                    </strong>
                    <span
                      style={{
                        padding: "2px 7px",
                        borderRadius: "999px",
                        fontSize: "10px",
                        fontWeight: 700,
                        background:
                          b.paymentMethod === "transfer"
                            ? "var(--bg-active)"
                            : "var(--bg-hover)",
                        color:
                          b.paymentMethod === "transfer"
                            ? "var(--accent)"
                            : "var(--text-sub)",
                      }}
                    >
                      {b.paymentMethod === "transfer"
                        ? "Chuyển khoản"
                        : "Tiền mặt"}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: "var(--text-muted)",
                      marginTop: "4px",
                    }}
                  >
                    {new Date(b.endTime).toLocaleString("vi-VN")}
                  </div>
                </div>
                <div
                  style={{
                    textAlign: "right",
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ textAlign: "right", marginRight: "6px" }}>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "var(--text-muted)",
                      }}
                    >
                      Giờ: {(b.tableFee || 0).toLocaleString()}đ | Món:{" "}
                      {(b.itemsTotal || 0).toLocaleString()}đ
                    </div>
                    <strong style={{ color: "var(--accent)", fontSize: "15px" }}>
                      {b.totalAmount.toLocaleString()}đ
                    </strong>
                  </div>
                  <button
                    className="secondary"
                    disabled={busy}
                    style={{ padding: "6px 10px", fontSize: "11px" }}
                    onClick={() => setPrintingBill(b)}
                  >
                    In lại
                  </button>
                  <button
                    className="secondary"
                    disabled={busy}
                    style={{ padding: "6px 10px", fontSize: "11px" }}
                    onClick={() => {
                      setEditingBill(b);
                      setEditBillItems([...b.items]);
                      setEditBillPaymentMethod(b.paymentMethod || "cash");
                      const s = new Date(b.startTime);
                      setEditBillStartDate(formatDateInput(s));
                      setEditBillStartTime(formatTimeInput(s));
                      const e = new Date(b.endTime);
                      setEditBillEndDate(formatDateInput(e));
                      setEditBillEndTime(formatTimeInput(e));
                    }}
                  >
                    Chi tiết / Sửa
                  </button>
                  {canEdit && (
                    <button
                      disabled={busy}
                      onClick={() => handleDeleteBill(b)}
                      style={{
                        padding: "6px 10px",
                        fontSize: "11px",
                        fontWeight: 600,
                        borderRadius: "7px",
                        border: "1px solid #fca5a5",
                        background: "transparent",
                        color: "#dc2626",
                      }}
                    >
                      Xóa
                    </button>
                  )}
                </div>
              </div>
            ))}
          {bills.length === 0 && (
            <p
              style={{
                textAlign: "center",
                color: "var(--text-muted)",
                fontSize: "12px",
                padding: "20px 0",
              }}
            >
              Chưa có hóa đơn nào.
            </p>
          )}
        </div>
      </div>

      {/* MODAL CHI TIẾT / SỬA HÓA ĐƠN CỦA TAB DOANH THU */}
      {editingBill && (
        <ModalSuaHoaDon
          busy={busy}
          computedDuration={computedDuration}
          computedItemsTotal={computedItemsTotal}
          computedTableFee={computedTableFee}
          computedTotalAmount={computedTotalAmount}
          editBillEndDate={editBillEndDate}
          editBillEndTime={editBillEndTime}
          editBillItems={editBillItems}
          editBillPaymentMethod={editBillPaymentMethod}
          editBillStartDate={editBillStartDate}
          editBillStartTime={editBillStartTime}
          editingBill={editingBill}
          handleAddEditBillItem={handleAddEditBillItem}
          handleUpdateBill={handleUpdateBill}
          isTimeRangeValid={isTimeRangeValid}
          onPrint={handlePrintFromEditModal}
          productToAdd={productToAdd}
          products={products}
          setEditBillEndDate={setEditBillEndDate}
          setEditBillEndTime={setEditBillEndTime}
          setEditBillPaymentMethod={setEditBillPaymentMethod}
          setEditBillStartDate={setEditBillStartDate}
          setEditBillStartTime={setEditBillStartTime}
          setEditingBill={setEditingBill}
          setProductToAdd={setProductToAdd}
          updateEditBillItemQuantity={updateEditBillItemQuantity}
        />
      )}

      {printingBill && (
        <ModalHoaDon
          billData={printingBill}
          setShowBill={(open) => !open && setPrintingBill(null)}
        />
      )}
    </div>
  );
}

export default TrangDoanhThu;
