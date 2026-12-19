function TrangThongKe({ bills, searchQuery = "" }) {
  const q = searchQuery.trim().toLowerCase();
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
          Thống kê mặt hàng bán
        </h1>
        <p
          style={{
            margin: "5px 0 0",
            fontSize: "12px",
            color: "var(--text-sub)",
          }}
        >
          Theo dõi số lượng và doanh thu của từng sản phẩm
        </p>
      </div>

      {(() => {
        const itemStats = {};

        bills.forEach((bill) => {
          if (bill.items) {
            bill.items.forEach((item) => {
              const statKey =
                item.productId != null
                  ? `id:${item.productId}:p:${item.price}`
                  : `name:${item.name}:p:${item.price}`;
              if (!itemStats[statKey]) {
                itemStats[statKey] = {
                  key: statKey,
                  name: item.name,
                  quantity: 0,
                  revenue: 0,
                  price: item.price,
                };
              }
              itemStats[statKey].quantity += item.quantity;
              itemStats[statKey].revenue += item.price * item.quantity;
            });
          }
        });

        const sortedItems = Object.values(itemStats)
          .filter((it) => !q || it.name.toLowerCase().includes(q))
          .sort((a, b) => b.quantity - a.quantity);

        return (
          <div
            className="table-wrap"
            style={{
              background: "var(--bg-card)",
              borderRadius: "10px",
              border: "1px solid var(--border-color)",
            }}
          >
            <table
              style={{
                width: "100%",
                minWidth: "460px",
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
                  <th style={{ padding: "12px 20px" }}>Tên sản phẩm</th>
                  <th style={{ padding: "12px 20px" }}>Đơn giá</th>
                  <th
                    style={{
                      padding: "12px 20px",
                      textAlign: "center",
                    }}
                  >
                    Số lượng đã bán
                  </th>
                  <th
                    style={{
                      padding: "12px 20px",
                      textAlign: "right",
                    }}
                  >
                    Doanh thu
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedItems.map((item) => (
                  <tr
                    key={item.key}
                    style={{
                      borderBottom: "1px solid var(--border-color)",
                      color: "var(--text-main)",
                    }}
                  >
                    <td
                      style={{
                        padding: "12px 20px",
                        fontWeight: "500",
                      }}
                    >
                      {item.name}
                    </td>
                    <td style={{ padding: "12px 20px" }}>
                      {item.price.toLocaleString()}đ
                    </td>
                    <td
                      style={{
                        padding: "12px 20px",
                        textAlign: "center",
                        fontWeight: "bold",
                        color: "#c84f5b",
                      }}
                    >
                      {item.quantity}
                    </td>
                    <td
                      style={{
                        padding: "12px 20px",
                        textAlign: "right",
                        fontWeight: "bold",
                        color: "var(--accent)",
                      }}
                    >
                      {item.revenue.toLocaleString()}đ
                    </td>
                  </tr>
                ))}
                {sortedItems.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      style={{
                        padding: "20px",
                        textAlign: "center",
                        color: "var(--text-muted)",
                        fontSize: "12px",
                      }}
                    >
                      Chưa có mặt hàng nào được bán trong kỳ này.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        );
      })()}
    </div>
  );
}

export default TrangThongKe;
