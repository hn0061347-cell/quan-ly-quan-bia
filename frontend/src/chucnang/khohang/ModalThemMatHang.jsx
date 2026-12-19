import BieuTuong from "../../thanhphan/BieuTuong";

function ModalThemMatHang({
  busy = false,
  categories,
  displayedCategories,
  editingCatItem,
  editingCatValue,
  editingProduct = null,
  handleAddCategoryToList,
  handleCreateProduct,
  handleDeleteCategory,
  handleRenameCategory,
  prodForm,
  setEditingCatItem,
  setEditingCatValue,
  setEditingProduct,
  setIsFilteringCategory,
  setProdForm,
  setShowAddProductModal,
  setShowCategoryDropdown,
  showCategoryDropdown,
}) {
  const showStockInput =
    prodForm.trackStock && (!editingProduct || editingProduct.trackStock === false);
  const closeModal = () => {
    if (busy) return;
    setShowAddProductModal(false);
    setEditingProduct(null);
    setShowCategoryDropdown(false);
    setEditingCatItem(null);
  };
  return (
    <div className="modal-backdrop" onClick={closeModal}>
      <div
        className="bill-modal"
        onClick={(e) => {
          e.stopPropagation();
          setShowCategoryDropdown(false);
          setEditingCatItem(null);
        }}
        style={{ width: "430px", padding: "22px", overflow: "visible" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "18px" }}>
            {editingProduct ? "Sửa mặt hàng" : "Thêm mặt hàng mới"}
          </h2>
          <button
            onClick={closeModal}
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

        <div style={{ display: "grid", gap: "12px", marginBottom: "20px" }}>
          <div>
            <label
              style={{
                display: "block",
                fontSize: "12px",
                marginBottom: "5px",
                color: "var(--text-sub)",
              }}
            >
              Tên sản phẩm:
            </label>
            <input
              type="text"
              placeholder="VD: Mì tôm, Bò húc..."
              value={prodForm.name}
              onChange={(e) =>
                setProdForm({ ...prodForm, name: e.target.value })
              }
              style={{
                width: "100%",
                padding: "9px",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-body)",
                color: "var(--text-main)",
              }}
            />
          </div>

          <div
            style={{ position: "relative" }}
            onClick={(e) => e.stopPropagation()}
          >
            <label
              style={{
                display: "block",
                fontSize: "12px",
                marginBottom: "5px",
                color: "var(--text-sub)",
              }}
            >
              Danh mục (Bấm để chọn, sửa, xóa hoặc nhập mới):
            </label>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-body)",
              }}
            >
              <input
                type="text"
                placeholder="Chọn hoặc nhập danh mục..."
                value={prodForm.category}
                onFocus={() => {
                  setShowCategoryDropdown(true);
                  setIsFilteringCategory(false);
                }}
                onClick={() => {
                  setShowCategoryDropdown(true);
                  setIsFilteringCategory(false);
                }}
                onChange={(e) => {
                  setProdForm({ ...prodForm, category: e.target.value });
                  setShowCategoryDropdown(true);
                  setIsFilteringCategory(true);
                }}
                style={{
                  width: "100%",
                  padding: "9px",
                  border: "none",
                  background: "transparent",
                  color: "var(--text-main)",
                  outline: "none",
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setShowCategoryDropdown((prev) => !prev);
                  setIsFilteringCategory(false);
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "var(--text-sub)",
                  padding: "0 10px",
                  cursor: "pointer",
                  fontSize: "11px",
                }}
              >
                ▼
              </button>
            </div>

            {showCategoryDropdown && (
              <div
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  right: 0,
                  marginTop: "4px",
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.25)",
                  maxHeight: "200px",
                  overflowY: "auto",
                  zIndex: 50,
                }}
              >
                {displayedCategories.map((cat) => (
                  <div
                    key={cat}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "7px 10px",
                      fontSize: "13px",
                      borderBottom: "1px solid var(--border-color)",
                      background:
                        prodForm.category === cat
                          ? "var(--bg-hover)"
                          : "transparent",
                    }}
                  >
                    {editingCatItem === cat ? (
                      <div
                        style={{
                          display: "flex",
                          gap: "5px",
                          width: "100%",
                        }}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingCatValue}
                          onChange={(e) => setEditingCatValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleRenameCategory(cat, editingCatValue);
                            } else if (e.key === "Escape") {
                              setEditingCatItem(null);
                            }
                          }}
                          style={{
                            flex: 1,
                            padding: "4px 8px",
                            fontSize: "12px",
                            borderRadius: "4px",
                            border: "1px solid #1264bd",
                            background: "var(--bg-body)",
                            color: "var(--text-main)",
                            outline: "none",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleRenameCategory(cat, editingCatValue)
                          }
                          style={{
                            padding: "4px 8px",
                            fontSize: "11px",
                            borderRadius: "4px",
                            border: "none",
                            background: "#1264bd",
                            color: "white",
                            fontWeight: "600",
                          }}
                        >
                          Lưu
                        </button>
                      </div>
                    ) : (
                      <>
                        <span
                          onClick={() => {
                            setProdForm({ ...prodForm, category: cat });
                            setShowCategoryDropdown(false);
                            setIsFilteringCategory(false);
                          }}
                          style={{
                            flex: 1,
                            cursor: "pointer",
                            color:
                              prodForm.category === cat
                                ? "#1264bd"
                                : "var(--text-main)",
                            fontWeight:
                              prodForm.category === cat ? "600" : "400",
                          }}
                        >
                          {cat}
                        </span>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <button
                            type="button"
                            title="Sửa tên danh mục"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingCatItem(cat);
                              setEditingCatValue(cat);
                            }}
                            style={{
                              border: "none",
                              background: "transparent",
                              color: "var(--text-sub)",
                              padding: "3px 5px",
                              borderRadius: "4px",
                              display: "flex",
                              alignItems: "center",
                            }}
                          >
                            <BieuTuong name="edit" size={13} />
                          </button>
                          <button
                            type="button"
                            title="Xóa danh mục"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCategory(cat);
                            }}
                            style={{
                              border: "none",
                              background: "transparent",
                              color: "#dc2626",
                              padding: "3px 5px",
                              borderRadius: "4px",
                              fontWeight: "bold",
                              fontSize: "14px",
                              lineHeight: 1,
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}

                {prodForm.category.trim() !== "" &&
                  !categories.some(
                    (c) =>
                      c.toLowerCase() ===
                      prodForm.category.trim().toLowerCase(),
                  ) && (
                    <div
                      onClick={() =>
                        handleAddCategoryToList(prodForm.category)
                      }
                      style={{
                        padding: "9px 12px",
                        fontSize: "12px",
                        color: "#0f766e",
                        fontWeight: "600",
                        cursor: "pointer",
                        background: "var(--bg-sub)",
                      }}
                    >
                      + Thêm danh mục mới: "{prodForm.category.trim()}"
                    </div>
                  )}
              </div>
            )}
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 12px",
              borderRadius: "6px",
              background: "var(--bg-sub)",
              border: "1px solid var(--border-color)",
              fontSize: "13px",
              cursor: "pointer",
              color: "var(--text-main)",
            }}
          >
            <input
              type="checkbox"
              checked={!prodForm.trackStock}
              onChange={(e) =>
                setProdForm({
                  ...prodForm,
                  trackStock: !e.target.checked,
                })
              }
            />
            <span>
              Món <strong>không tính số lượng tồn kho</strong>
            </span>
          </label>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: showStockInput ? "1fr 1fr" : "1fr",
              gap: "10px",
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
                Giá bán (Đơn vị nghìn):
              </label>
              <input
                type="number"
                min="0"
                placeholder="VD: 15 (15.000đ)"
                value={prodForm.price}
                onChange={(e) =>
                  setProdForm({ ...prodForm, price: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "9px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-body)",
                  color: "var(--text-main)",
                  outline: "none",
                }}
              />
            </div>

            {showStockInput && (
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    marginBottom: "5px",
                    color: "var(--text-sub)",
                  }}
                >
                  Số lượng ban đầu:
                </label>
                <input
                  type="number"
                  min="0"
                  value={prodForm.stock}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, stock: e.target.value })
                  }
                  style={{
                    width: "100%",
                    padding: "9px",
                    borderRadius: "6px",
                    border: "1px solid var(--border-color)",
                    background: "var(--bg-body)",
                    color: "var(--text-main)",
                  }}
                />
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
          }}
        >
          <button className="secondary" disabled={busy} onClick={closeModal}>
            Hủy
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={handleCreateProduct}
          >
            {busy
              ? "Đang lưu..."
              : editingProduct
                ? "Lưu thay đổi"
                : "Thêm mặt hàng"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalThemMatHang;
