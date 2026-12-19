import BieuTuong from "../../thanhphan/BieuTuong";

function TabXuatNhapKho({
  busy = false,
  categories,
  filteredActionProducts,
  handleDeleteProduct,
  handleEditProductClick,
  inventoryActionSearch,
  inventoryLogs,
  setEditingCatItem,
  setEditingProduct,
  setInventoryActionSearch,
  setIsFilteringCategory,
  setProdForm,
  setShowAddProductModal,
  setShowCategoryDropdown,
  setStockModal,
  setStockNote,
  setStockQty,
  trackedProducts,
}) {
  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "15px",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: "13px",
            color: "var(--text-sub)",
          }}
        >
          Tạo phiếu nhập/xuất kho hoặc thêm mặt hàng mới
        </p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            onClick={() => {
              setStockModal({
                type: "import",
                productId: trackedProducts[0]?.id || "",
              });
              setStockQty(1);
              setStockNote("");
            }}
            style={{
              padding: "10px 16px",
              borderRadius: "7px",
              border: "none",
              background: "#0f766e",
              color: "white",
              fontWeight: "600",
              fontSize: "12px",
            }}
          >
            + Tạo phiếu Nhập kho
          </button>
          <button
            onClick={() => {
              setStockModal({
                type: "export",
                productId: trackedProducts[0]?.id || "",
              });
              setStockQty(1);
              setStockNote("");
            }}
            style={{
              padding: "10px 16px",
              borderRadius: "7px",
              border: "none",
              background: "#c84f5b",
              color: "white",
              fontWeight: "600",
              fontSize: "12px",
            }}
          >
            - Tạo phiếu Xuất kho
          </button>
          <button
            className="primary"
            onClick={() => {
              setEditingProduct(null);
              setProdForm({
                name: "",
                category: categories[0] || "Nước ngọt",
                price: "",
                stock: 1,
                trackStock: true,
              });
              setShowCategoryDropdown(false);
              setIsFilteringCategory(false);
              setEditingCatItem(null);
              setShowAddProductModal(true);
            }}
          >
            <BieuTuong name="plus" size={16} /> Thêm mặt hàng mới
          </button>
        </div>
      </div>

      {/* Thống kê nhanh */}
      <div className="stats-grid-3">
        <div
          style={{
            background: "var(--bg-card)",
            padding: "16px",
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
            TỔNG SỐ PHIẾU KHO
          </small>
          <h2
            style={{
              margin: "6px 0 0",
              fontSize: "20px",
              color: "var(--text-main)",
            }}
          >
            {inventoryLogs.length} phiếu
          </h2>
        </div>
        <div
          style={{
            background: "var(--bg-card)",
            padding: "16px",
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
            TỔNG LƯỢNG ĐÃ NHẬP
          </small>
          <h2
            style={{
              margin: "6px 0 0",
              fontSize: "20px",
              color: "#0f766e",
            }}
          >
            +
            {inventoryLogs
              .filter((l) => l.type === "import")
              .reduce((s, l) => s + l.quantity, 0)}{" "}
            sp
          </h2>
        </div>
        <div
          style={{
            background: "var(--bg-card)",
            padding: "16px",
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
            TỔNG LƯỢNG ĐÃ XUẤT
          </small>
          <h2
            style={{
              margin: "6px 0 0",
              fontSize: "20px",
              color: "#c84f5b",
            }}
          >
            -
            {inventoryLogs
              .filter((l) => l.type === "export")
              .reduce((s, l) => s + l.quantity, 0)}{" "}
            sp
          </h2>
        </div>
      </div>

      {/* THANH TÌM KIẾM MẶT HÀNG TRONG MỤC THAO TÁC KHO */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "10px 14px",
          background: "var(--bg-card)",
          border: "1px solid var(--border-color)",
          borderRadius: "8px",
          marginBottom: "14px",
        }}
      >
        <BieuTuong name="search" size={16} />
        <input
          type="text"
          placeholder="Tìm kiếm mặt hàng để thao tác (nhập xuất/xóa)..."
          value={inventoryActionSearch}
          onChange={(e) => setInventoryActionSearch(e.target.value)}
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

      {/* Bảng thao tác mặt hàng */}
      <div
        style={{
          background: "var(--bg-card)",
          borderRadius: "10px",
          border: "1px solid var(--border-color)",
          overflow: "hidden",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            padding: "14px 20px",
            background: "var(--bg-sub)",
            borderBottom: "1px solid var(--border-color)",
            fontWeight: "600",
            fontSize: "13px",
            color: "var(--text-main)",
          }}
        >
          Thao tác mặt hàng ({filteredActionProducts.length} mặt hàng)
        </div>
        <div className="table-wrap">
          <table
            style={{
              width: "100%",
              minWidth: "600px",
              borderCollapse: "collapse",
              fontSize: "13px",
            }}
          >
          <thead>
            <tr
              style={{
                background: "var(--bg-hover)",
                textAlign: "left",
                color: "var(--text-sub)",
              }}
            >
              <th
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                Tên sản phẩm
              </th>
              <th
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                Danh mục
              </th>
              <th
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                Giá bán
              </th>
              <th
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--border-color)",
                  textAlign: "center",
                }}
              >
                Tồn hiện tại
              </th>
              <th
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--border-color)",
                  textAlign: "right",
                }}
              >
                Nhập / Xuất / Sửa / Xóa
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredActionProducts.map((p) => (
              <tr
                key={p.id}
                style={{
                  borderBottom: "1px solid var(--border-color)",
                  color: "var(--text-main)",
                }}
              >
                <td
                  style={{
                    padding: "12px 16px",
                    fontWeight: "600",
                  }}
                >
                  {p.name}
                </td>
                <td
                  style={{
                    padding: "12px 16px",
                    color: "var(--text-sub)",
                  }}
                >
                  {p.category}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  {p.price.toLocaleString()}đ
                </td>
                <td
                  style={{
                    padding: "12px 16px",
                    textAlign: "center",
                  }}
                >
                  {p.trackStock === false ? (
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "12px",
                        fontWeight: "600",
                        fontSize: "11px",
                        background: "var(--bg-hover)",
                        color: "var(--text-sub)",
                        border: "1px solid var(--border-color)",
                      }}
                    >
                      Không tính tồn
                    </span>
                  ) : (
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "12px",
                        fontWeight: "700",
                        fontSize: "12px",
                        background:
                          p.stock <= 5 ? "#fee2e2" : "var(--bg-sub)",
                        color: p.stock <= 5 ? "#dc2626" : "var(--accent)",
                        border: "1px solid var(--border-color)",
                      }}
                    >
                      {p.stock}
                    </span>
                  )}
                </td>
                <td
                  style={{
                    padding: "12px 16px",
                    textAlign: "right",
                  }}
                >
                  <div
                    style={{
                      display: "inline-flex",
                      gap: "6px",
                      alignItems: "center",
                    }}
                  >
                    {p.trackStock !== false && (
                      <>
                        <button
                          onClick={() => {
                            setStockModal({
                              type: "import",
                              productId: p.id,
                            });
                            setStockQty(1);
                            setStockNote("");
                          }}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "5px",
                            border: "1px solid #0f766e",
                            background: "transparent",
                            color: "#0f766e",
                            fontSize: "11px",
                            fontWeight: "600",
                          }}
                        >
                          + Nhập
                        </button>
                        <button
                          onClick={() => {
                            setStockModal({
                              type: "export",
                              productId: p.id,
                            });
                            setStockQty(1);
                            setStockNote("");
                          }}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "5px",
                            border: "1px solid #c84f5b",
                            background: "transparent",
                            color: "#c84f5b",
                            fontSize: "11px",
                            fontWeight: "600",
                          }}
                        >
                          - Xuất
                        </button>
                      </>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => handleEditProductClick(p)}
                      style={{
                        padding: "5px 8px",
                        borderRadius: "5px",
                        border: "1px solid var(--border-color)",
                        background: "var(--bg-sub)",
                        color: "var(--text-main)",
                        display: "grid",
                        placeItems: "center",
                      }}
                      title="Sửa tên / giá / danh mục mặt hàng"
                    >
                      <BieuTuong name="edit" size={14} />
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      style={{
                        padding: "5px 8px",
                        borderRadius: "5px",
                        border: "1px solid #fca5a5",
                        background: "#fee2e2",
                        color: "#dc2626",
                        display: "grid",
                        placeItems: "center",
                      }}
                      title="Xóa mặt hàng"
                    >
                      <BieuTuong name="trash" size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          </table>
        </div>
      </div>

      {/* Lịch sử kho */}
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
            padding: "14px 20px",
            background: "var(--bg-sub)",
            borderBottom: "1px solid var(--border-color)",
            fontWeight: "600",
            fontSize: "13px",
            color: "var(--text-main)",
          }}
        >
          Lịch sử phiếu Xuất / Nhập kho
        </div>
        <div className="table-wrap" style={{ maxHeight: "360px", overflowY: "auto" }}>
          <table
            style={{
              width: "100%",
              minWidth: "560px",
              borderCollapse: "collapse",
              fontSize: "13px",
            }}
          >
            <thead>
              <tr
                style={{
                  background: "var(--bg-hover)",
                  textAlign: "left",
                  color: "var(--text-sub)",
                }}
              >
                <th
                  style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--border-color)",
                  }}
                >
                  Thời gian
                </th>
                <th
                  style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--border-color)",
                  }}
                >
                  Loại phiếu
                </th>
                <th
                  style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--border-color)",
                  }}
                >
                  Sản phẩm
                </th>
                <th
                  style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--border-color)",
                    textAlign: "center",
                  }}
                >
                  Số lượng
                </th>
                <th
                  style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--border-color)",
                  }}
                >
                  Ghi chú / Lý do
                </th>
              </tr>
            </thead>
            <tbody>
              {inventoryLogs
                .slice()
                .reverse()
                .map((log) => (
                  <tr
                    key={log.id}
                    style={{
                      borderBottom: "1px solid var(--border-color)",
                      color: "var(--text-main)",
                    }}
                  >
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: "12px",
                        color: "var(--text-sub)",
                      }}
                    >
                      {new Date(log.date).toLocaleString("vi-VN")}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: "700",
                          background:
                            log.type === "import" ? "#ccfbf1" : "#fee2e2",
                          color:
                            log.type === "import" ? "#0f766e" : "#dc2626",
                        }}
                      >
                        {log.type === "import" ? "NHẬP KHO" : "XUẤT KHO"}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontWeight: "600",
                      }}
                    >
                      {log.productName}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        textAlign: "center",
                        fontWeight: "700",
                        color:
                          log.type === "import" ? "#0f766e" : "#c84f5b",
                      }}
                    >
                      {log.type === "import"
                        ? `+${log.quantity}`
                        : `-${log.quantity}`}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        color: "var(--text-sub)",
                      }}
                    >
                      {log.note}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default TabXuatNhapKho;
