function TabQuanLyKho({
  filteredProducts,
  inventoryLogs = [],
  periodBills = [],
}) {
  // Số lượng nhập / xuất / đã bán của từng sản phẩm trong kỳ đang xem
  const sumLogs = (productId, type) =>
    inventoryLogs
      .filter((l) => l.productId === productId && l.type === type)
      .reduce((s, l) => s + l.quantity, 0);
  const sold = (productId) =>
    periodBills.reduce(
      (s, b) =>
        s +
        (b.items || [])
          .filter((i) => i.productId === productId)
          .reduce((x, i) => x + i.quantity, 0),
      0,
    );
  const kyCell = { padding: "12px 16px", textAlign: "center" };

  return (
    <div>
      <div style={{ marginBottom: "15px" }}>
        <p
          style={{
            margin: 0,
            fontSize: "13px",
            color: "var(--text-sub)",
          }}
        >
          Tra cứu danh mục sản phẩm, đơn giá, tồn kho hiện tại và số lượng nhập
          / xuất / đã bán trong kỳ đang chọn
        </p>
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
            padding: "14px 20px",
            background: "var(--bg-sub)",
            borderBottom: "1px solid var(--border-color)",
            fontWeight: "600",
            fontSize: "13px",
            color: "var(--text-main)",
          }}
        >
          Danh sách mặt hàng trong kho ({filteredProducts.length} mặt hàng)
        </div>
        <div className="table-wrap">
          <table
            style={{
              width: "100%",
              minWidth: "620px",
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
                Tồn kho
              </th>
              {["Nhập trong kỳ", "Xuất trong kỳ", "Đã bán trong kỳ"].map(
                (h) => (
                  <th
                    key={h}
                    style={{
                      padding: "12px 16px",
                      borderBottom: "1px solid var(--border-color)",
                      textAlign: "center",
                    }}
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((p) => (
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
                        background: p.stock <= 5 ? "#fee2e2" : "var(--bg-sub)",
                        color: p.stock <= 5 ? "#dc2626" : "var(--accent)",
                        border: "1px solid var(--border-color)",
                      }}
                    >
                      {p.stock}
                    </span>
                  )}
                </td>
                <td style={{ ...kyCell, color: "#0f766e" }}>
                  {sumLogs(p.id, "import") || "—"}
                </td>
                <td style={{ ...kyCell, color: "#c84f5b" }}>
                  {sumLogs(p.id, "export") || "—"}
                </td>
                <td style={kyCell}>{sold(p.id) || "—"}</td>
              </tr>
            ))}
            {filteredProducts.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  style={{
                    padding: "16px",
                    textAlign: "center",
                    color: "var(--text-sub)",
                  }}
                >
                  Không có mặt hàng nào.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default TabQuanLyKho;
