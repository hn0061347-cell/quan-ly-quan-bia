import BieuTuong from "../../thanhphan/BieuTuong";

function ModalGoiMon({
  activeOrderTable,
  categories,
  handleAddOrder,
  handleAddOrderClick,
  handleOrderInputChange,
  orderCategoryFilter,
  orderInputs,
  orderSearchQuery,
  products,
  setActiveOrderTable,
  setOrderCategoryFilter,
  setOrderSearchQuery,
  updateQuantityInput,
}) {
  const orderedItems = activeOrderTable.items || [];
  const orderedTotal = orderedItems.reduce(
    (sum, it) => sum + it.price * it.quantity,
    0,
  );

  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        setActiveOrderTable(null);
        setOrderSearchQuery("");
        setOrderCategoryFilter("Tất cả");
      }}
    >
      <div
        className="bill-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "680px", padding: "24px" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "15px",
          }}
        >
          <div>
            <span
              style={{
                fontSize: "11px",
                color: "#1264bd",
                fontWeight: "700",
              }}
            >
              GỌI MÓN NHANH
            </span>
            <h2 style={{ margin: "2px 0 0", fontSize: "20px" }}>
              {activeOrderTable.name}
            </h2>
          </div>
          <button
            onClick={() => {
              setActiveOrderTable(null);
              setOrderSearchQuery("");
              setOrderCategoryFilter("Tất cả");
            }}
            style={{
              border: 0,
              background: "var(--bg-hover)",
              color: "var(--text-main)",
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        {/* DANH SÁCH MÓN ĐÃ GỌI TẠI BÀN (TĂNG / GIẢM / XÓA) */}
        {orderedItems.length > 0 && (
          <div
            style={{
              background: "var(--bg-sub)",
              border: "1px solid var(--border-color)",
              borderRadius: "10px",
              padding: "12px",
              marginBottom: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
                fontSize: "12px",
              }}
            >
              <strong style={{ color: "var(--text-main)" }}>
                Món đã gọi ({orderedItems.reduce((s, it) => s + it.quantity, 0)})
              </strong>
              <strong style={{ color: "#0b4f9c" }}>
                Tổng: {orderedTotal.toLocaleString()}đ
              </strong>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                maxHeight: "150px",
                overflowY: "auto",
                paddingRight: "2px",
              }}
            >
              {orderedItems.map((item) => (
                <div
                  key={item.productId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-color)",
                    fontSize: "13px",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: "600",
                        color: "var(--text-main)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.name}
                    </div>
                    <small style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                      {item.price.toLocaleString()}đ / món
                    </small>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      background: "var(--bg-body)",
                      borderRadius: "6px",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <button
                      onClick={() => handleAddOrder(item.productId, -1)}
                      title="Giảm 1 (tự hoàn tồn kho)"
                      style={{
                        width: "28px",
                        height: "28px",
                        background: "transparent",
                        border: "none",
                        color: "var(--text-main)",
                        fontSize: "15px",
                        fontWeight: "bold",
                        cursor: "pointer",
                      }}
                    >
                      -
                    </button>
                    <span
                      style={{
                        minWidth: "26px",
                        textAlign: "center",
                        fontWeight: "700",
                        color: "var(--text-main)",
                      }}
                    >
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => handleAddOrder(item.productId, 1)}
                      title="Tăng 1"
                      style={{
                        width: "28px",
                        height: "28px",
                        background: "transparent",
                        border: "none",
                        color: "var(--text-main)",
                        fontSize: "15px",
                        fontWeight: "bold",
                        cursor: "pointer",
                      }}
                    >
                      +
                    </button>
                  </div>

                  <strong
                    style={{
                      minWidth: "78px",
                      textAlign: "right",
                      color: "#0b4f9c",
                      fontSize: "13px",
                    }}
                  >
                    {(item.price * item.quantity).toLocaleString()}đ
                  </strong>

                  <button
                    onClick={() =>
                      handleAddOrder(item.productId, -item.quantity)
                    }
                    title="Xóa món khỏi bàn (tự hoàn tồn kho)"
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "#dc2626",
                      cursor: "pointer",
                      padding: "4px",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <BieuTuong name="trash" size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* THANH TÌM KIẾM TRONG MODAL */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "10px 14px",
            background: "var(--bg-sub)",
            border: "1px solid var(--border-color)",
            borderRadius: "8px",
            marginBottom: "12px",
          }}
        >
          <BieuTuong name="search" size={16} />
          <input
            type="text"
            placeholder="Tìm tên món trong thực đơn..."
            value={orderSearchQuery}
            onChange={(e) => setOrderSearchQuery(e.target.value)}
            style={{
              width: "100%",
              border: 0,
              background: "transparent",
              outline: 0,
              fontSize: "13px",
              color: "var(--text-main)",
            }}
          />
        </div>

        {/* CÁC NHÁNH CHIA MẶT HÀNG (DANH MỤC) */}
        <div
          style={{
            display: "flex",
            gap: "6px",
            marginBottom: "16px",
            overflowX: "auto",
            paddingBottom: "4px",
          }}
        >
          {["Tất cả", ...categories].map((cat) => (
            <button
              key={cat}
              onClick={() => setOrderCategoryFilter(cat)}
              style={{
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: "600",
                border: "1px solid var(--border-color)",
                background:
                  orderCategoryFilter === cat
                    ? "#1264bd"
                    : "var(--bg-card)",
                color:
                  orderCategoryFilter === cat
                    ? "white"
                    : "var(--text-main)",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* DANH SÁCH MÓN ĂN/ĐỒ UỐNG */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px",
            maxHeight: "340px",
            overflowY: "auto",
            marginBottom: "20px",
            paddingRight: "4px",
          }}
        >
          {products
            .filter((p) => {
              const matchesSearch = p.name
                .toLowerCase()
                .includes(orderSearchQuery.toLowerCase());
              const matchesCategory =
                orderCategoryFilter === "Tất cả" ||
                p.category === orderCategoryFilter;
              return matchesSearch && matchesCategory;
            })
            .map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  padding: "12px",
                  borderRadius: "10px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-sub)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontWeight: "700",
                        color: "var(--text-main)",
                        fontSize: "14px",
                      }}
                    >
                      {p.name}
                    </div>
                    <small
                      style={{
                        color: "var(--text-muted)",
                        fontSize: "12px",
                      }}
                    >
                      {p.trackStock === false
                        ? "Kho: Không giới hạn"
                        : `Kho: ${p.stock}`}
                    </small>
                  </div>
                  <b style={{ color: "#0b4f9c", fontSize: "14px" }}>
                    {p.price.toLocaleString()}đ
                  </b>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: "auto",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      background: "var(--bg-body)",
                      borderRadius: "6px",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <button
                      onClick={() => updateQuantityInput(p.id, -1)}
                      style={{
                        width: "32px",
                        height: "32px",
                        background: "transparent",
                        border: "none",
                        color: "var(--text-main)",
                        fontSize: "16px",
                        fontWeight: "bold",
                        cursor: "pointer",
                      }}
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      placeholder="1"
                      value={orderInputs[p.id] || ""}
                      onChange={(e) =>
                        handleOrderInputChange(p.id, e.target.value)
                      }
                      style={{
                        width: "40px",
                        height: "32px",
                        background: "transparent",
                        border: "none",
                        color: "var(--text-main)",
                        textAlign: "center",
                        fontSize: "14px",
                        fontWeight: "600",
                        outline: "none",
                      }}
                    />
                    <button
                      onClick={() => updateQuantityInput(p.id, 1)}
                      style={{
                        width: "32px",
                        height: "32px",
                        background: "transparent",
                        border: "none",
                        color: "var(--text-main)",
                        fontSize: "16px",
                        fontWeight: "bold",
                        cursor: "pointer",
                      }}
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={() => handleAddOrderClick(p.id)}
                    style={{
                      padding: "8px 16px",
                      background: "#0b4f9c",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontWeight: "bold",
                      fontSize: "13px",
                    }}
                  >
                    Thêm
                  </button>
                </div>
              </div>
            ))}
        </div>

        <div style={{ marginTop: "24px", textAlign: "right" }}>
          <button
            className="primary"
            style={{ padding: "10px 24px", fontSize: "14px" }}
            onClick={() => {
              setActiveOrderTable(null);
              setOrderSearchQuery("");
              setOrderCategoryFilter("Tất cả");
            }}
          >
            Hoàn tất
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalGoiMon;
