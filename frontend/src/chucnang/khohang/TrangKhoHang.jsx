import { useState } from "react";
import { API_BASE } from "../../hangSo";
import ModalThemMatHang from "./ModalThemMatHang";
import ModalXuatNhapKho from "./ModalXuatNhapKho";
import TabQuanLyKho from "./TabQuanLyKho";
import TabXuatNhapKho from "./TabXuatNhapKho";

function TrangKhoHang({
  canEdit = false,
  periodBills = [],
  categories,
  setCategories,
  filteredProducts,
  allProducts,
  setProducts,
  inventoryLogs,
  onRefresh,
}) {
  const [inventorySubTab, setInventorySubTab] = useState("Quản lý kho hàng");
  const [inventoryActionSearch, setInventoryActionSearch] = useState("");

  const [stockModal, setStockModal] = useState(null);
  const [stockQty, setStockQty] = useState(1);
  const [stockNote, setStockNote] = useState("");

  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [isFilteringCategory, setIsFilteringCategory] = useState(false);
  const [editingCatItem, setEditingCatItem] = useState(null);
  const [editingCatValue, setEditingCatValue] = useState("");

  const [prodForm, setProdForm] = useState({
    name: "",
    category: categories[0] || "Nước ngọt",
    price: "",
    stock: 1,
    trackStock: true,
  });

  const trackedProducts = allProducts.filter((p) => p.trackStock !== false);
  const filteredActionProducts = allProducts.filter((p) =>
    p.name.toLowerCase().includes(inventoryActionSearch.toLowerCase()),
  );
  const displayedCategories = isFilteringCategory
    ? categories.filter((cat) =>
        cat.toLowerCase().includes(prodForm.category.toLowerCase()),
      )
    : categories;

  const handleStockTransaction = async () => {
    if (!stockModal || !stockModal.productId) {
      alert("Vui lòng chọn sản phẩm có quản lý tồn kho!");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/inventory/transaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: stockModal.productId,
          type: stockModal.type,
          quantity: Number(stockQty),
          note: stockNote,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStockModal(null);
        setStockQty(1);
        setStockNote("");
        onRefresh();
      } else {
        alert(data.message || "Không thể tạo phiếu kho!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    }
  };

  const handleCreateProduct = async () => {
    if (!prodForm.name || prodForm.price === "") {
      alert("Vui lòng nhập đầy đủ tên và giá bán!");
      return;
    }
    const cleanCategory = prodForm.category.trim() || "Khác";
    const payload = {
      ...prodForm,
      category: cleanCategory,
      price: Number(prodForm.price) * 1000,
      stock: Number(prodForm.stock),
    };
    try {
      const res = await fetch(`${API_BASE}/api/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (!categories.includes(cleanCategory)) {
          setCategories((prev) => [...prev, cleanCategory]);
        }
        setShowAddProductModal(false);
        setShowCategoryDropdown(false);
        onRefresh();
      } else {
        alert(data.message || "Có lỗi xảy ra!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa mặt hàng "${name}"?`))
      return;
    try {
      const res = await fetch(`${API_BASE}/api/products/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onRefresh();
      } else {
        alert(data.message || "Không thể xóa mặt hàng này!");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    }
  };

  const handleAddCategoryToList = (name) => {
    const clean = name.trim();
    if (!clean) return;
    const existing = categories.find(
      (c) => c.toLowerCase() === clean.toLowerCase(),
    );
    if (!existing) setCategories((prev) => [...prev, clean]);
    setProdForm((prev) => ({ ...prev, category: existing || clean }));
    setShowCategoryDropdown(false);
    setIsFilteringCategory(false);
  };

  const handleRenameCategory = async (oldName, newName) => {
    const clean = newName.trim();
    if (!clean || clean === oldName) {
      setEditingCatItem(null);
      return;
    }
    const duplicated = categories.some(
      (c) => c !== oldName && c.toLowerCase() === clean.toLowerCase(),
    );
    if (duplicated) {
      alert("Danh mục này đã tồn tại!");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/products/category/rename`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldCategory: oldName, newCategory: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Không thể đổi tên danh mục!");
        return;
      }
      setCategories((prev) => prev.map((c) => (c === oldName ? clean : c)));
      setProdForm((prev) =>
        prev.category === oldName ? { ...prev, category: clean } : prev,
      );
      setEditingCatItem(null);
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      } else {
        onRefresh();
      }
    } catch (err) {
      console.error(err);
      alert("Không thể kết nối máy chủ!");
    }
  };

  const handleDeleteCategory = (cat) => {
    if (
      !window.confirm(
        `Xóa danh mục "${cat}"? Các mặt hàng hiện có vẫn giữ nguyên danh mục này.`,
      )
    )
      return;
    setCategories((prev) => prev.filter((c) => c !== cat));
    setProdForm((prev) =>
      prev.category === cat ? { ...prev, category: "" } : prev,
    );
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <p className="eyebrow">QUẢN LÝ VẬT TƯ & HÀNG HÓA</p>
          <h1
            style={{
              margin: 0,
              color: "var(--text-main)",
              fontSize: "22px",
            }}
          >
            Kho hàng
          </h1>
        </div>

        <div className="filters" style={{ padding: "4px" }}>
          {(canEdit
            ? ["Quản lý kho hàng", "Xuất / Nhập kho"]
            : ["Quản lý kho hàng"]
          ).map((tabName) => (
            <button
              key={tabName}
              className={inventorySubTab === tabName ? "active" : ""}
              onClick={() => setInventorySubTab(tabName)}
              style={{
                fontSize: "12px",
                padding: "8px 16px",
              }}
            >
              {tabName}
            </button>
          ))}
        </div>
      </div>

      {(inventorySubTab === "Quản lý kho hàng" || !canEdit) && (
        <TabQuanLyKho
          filteredProducts={filteredProducts}
          inventoryLogs={inventoryLogs}
          periodBills={periodBills}
        />
      )}

      {canEdit && inventorySubTab === "Xuất / Nhập kho" && (
        <TabXuatNhapKho
          categories={categories}
          filteredActionProducts={filteredActionProducts}
          handleDeleteProduct={handleDeleteProduct}
          inventoryActionSearch={inventoryActionSearch}
          inventoryLogs={inventoryLogs}
          setEditingCatItem={setEditingCatItem}
          setInventoryActionSearch={setInventoryActionSearch}
          setIsFilteringCategory={setIsFilteringCategory}
          setProdForm={setProdForm}
          setShowAddProductModal={setShowAddProductModal}
          setShowCategoryDropdown={setShowCategoryDropdown}
          setStockModal={setStockModal}
          setStockNote={setStockNote}
          setStockQty={setStockQty}
          trackedProducts={trackedProducts}
        />
      )}

      {/* CÁC MODAL CỦA TAB KHO HÀNG */}
      {stockModal && (
        <ModalXuatNhapKho
          handleStockTransaction={handleStockTransaction}
          setStockModal={setStockModal}
          setStockNote={setStockNote}
          setStockQty={setStockQty}
          stockModal={stockModal}
          stockNote={stockNote}
          stockQty={stockQty}
          trackedProducts={trackedProducts}
        />
      )}

      {showAddProductModal && (
        <ModalThemMatHang
          categories={categories}
          displayedCategories={displayedCategories}
          editingCatItem={editingCatItem}
          editingCatValue={editingCatValue}
          handleAddCategoryToList={handleAddCategoryToList}
          handleCreateProduct={handleCreateProduct}
          handleDeleteCategory={handleDeleteCategory}
          handleRenameCategory={handleRenameCategory}
          prodForm={prodForm}
          setEditingCatItem={setEditingCatItem}
          setEditingCatValue={setEditingCatValue}
          setIsFilteringCategory={setIsFilteringCategory}
          setProdForm={setProdForm}
          setShowAddProductModal={setShowAddProductModal}
          setShowCategoryDropdown={setShowCategoryDropdown}
          showCategoryDropdown={showCategoryDropdown}
        />
      )}
    </div>
  );
}

export default TrangKhoHang;
