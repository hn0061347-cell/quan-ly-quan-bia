import { Fragment, useEffect, useState } from "react";
import { API_BASE } from "../../hangSo";
import { khoangKy, nhanKy } from "../../BoLocKy";

const card = {
  background: "var(--bg-card)",
  padding: "15px",
  borderRadius: "8px",
  border: "1px solid var(--border-color)",
  color: "var(--text-main)",
};
const input = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: "6px",
  border: "1px solid var(--border-color)",
  background: "var(--bg-card)",
  color: "var(--text-main)",
  boxSizing: "border-box",
};
const linkBtn = (color) => ({
  background: "none",
  border: "none",
  cursor: "pointer",
  color,
  padding: "2px 6px",
  fontSize: "13px",
});

const EMPTY_USER = { username: "", name: "", password: "", role: "staff" };

async function send(url, method, body) {
  const res = await fetch(`${API_BASE}${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Có lỗi xảy ra!");
  return data;
}

const fmtDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("vi-VN", {
        hour12: false,
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const fmtDuration = (ms) => {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  return `${Math.floor(totalMin / 60)} giờ ${totalMin % 60} phút`;
};

function TrangNhanVien({ currentUser, ky }) {
  // ----- Tài khoản nhân viên -----
  const [users, setUsers] = useState([]);
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [editingUser, setEditingUser] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadUsers = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/users`);
      if (res.ok) setUsers(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const saveUser = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (editingUser) {
        await send(`/api/users/${editingUser}`, "PUT", {
          name: userForm.name,
          role: userForm.role,
          password: userForm.password,
        });
      } else {
        await send("/api/users", "POST", userForm);
      }
      setUserForm(EMPTY_USER);
      setEditingUser(null);
      loadUsers();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  const deleteUser = async (u) => {
    if (busy) return;
    if (
      !window.confirm(
        `Xóa tài khoản "${u.username}"? Lịch sử chấm công của tài khoản này cũng sẽ bị xóa.`,
      )
    )
      return;
    setBusy(true);
    try {
      await send(`/api/users/${u.id}`, "DELETE");
      loadUsers();
      loadAttendance();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ----- Chấm công -----
  const [records, setRecords] = useState([]);
  const [userFilter, setUserFilter] = useState("");

  const loadAttendance = async (uid = userFilter) => {
    try {
      const { from, to } = khoangKy(ky);
      const qs = new URLSearchParams({ from, to });
      if (uid) qs.set("user_id", uid);
      const res = await fetch(`${API_BASE}/api/attendance?${qs}`);
      if (res.ok) setRecords(await res.json());
      setOpenShift(null);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tải lại bảng chấm công mỗi khi đổi kỳ (ngày/tháng) hoặc đổi nhân viên lọc
  useEffect(() => {
    loadAttendance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ky.mode, ky.value, userFilter]);

  // Lịch sử sửa hóa đơn theo từng ca (mở rộng khi bấm vào dòng)
  const [openShift, setOpenShift] = useState(null);
  const [shiftEdits, setShiftEdits] = useState([]);

  const toggleShift = async (r) => {
    if (openShift === r.id) {
      setOpenShift(null);
      return;
    }
    setOpenShift(r.id);
    setShiftEdits([]);
    try {
      const res = await fetch(`${API_BASE}/api/attendance/${r.id}/edits`);
      if (res.ok) setShiftEdits(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const totalMs = records.reduce(
    (sum, r) =>
      r.check_out ? sum + (new Date(r.check_out) - new Date(r.check_in)) : sum,
    0,
  );

  const title = { color: "var(--text-main)", fontSize: "22px", margin: 0 };
  const sub = {
    color: "var(--text-main)",
    fontSize: "17px",
    margin: "30px 0 8px",
  };
  const th = {
    padding: "10px 15px",
    textAlign: "left",
    color: "var(--text-sub)",
  };
  const td = { padding: "10px 15px" };

  return (
    <div>
      <h1 style={title}>Quản lý Nhân viên</h1>

      {/* ===== Tạo tài khoản ===== */}
      <h2 style={sub}>Tài khoản đăng nhập</h2>
      <p
        style={{
          color: "var(--text-sub)",
          fontSize: "13px",
          margin: "0 0 12px",
        }}
      >
        Chủ quán dùng được mọi chức năng. Nhân viên dùng Quản lý bàn, xem Kho
        hàng, Doanh thu &amp; Hóa đơn (có thể sửa hóa đơn kèm lưu lịch sử theo
        ca) và Thống kê mặt hàng; mỗi lần nhân viên đăng nhập sẽ được ghi là
        check-in, đăng xuất là check-out.
      </p>

      <div style={card}>
        <div className="user-form-grid">
          <label style={{ fontSize: "13px" }}>
            Tên đăng nhập *
            <input
              style={{ ...input, opacity: editingUser ? 0.6 : 1 }}
              disabled={!!editingUser}
              value={userForm.username}
              onChange={(e) =>
                setUserForm({ ...userForm, username: e.target.value })
              }
            />
          </label>
          <label style={{ fontSize: "13px" }}>
            Họ tên nhân viên
            <input
              style={input}
              value={userForm.name}
              onChange={(e) =>
                setUserForm({ ...userForm, name: e.target.value })
              }
            />
          </label>
          <label style={{ fontSize: "13px" }}>
            {editingUser
              ? "Mật khẩu mới (bỏ trống nếu giữ nguyên)"
              : "Mật khẩu * (≥ 6 ký tự)"}
            <input
              type="password"
              autoComplete="new-password"
              style={input}
              value={userForm.password}
              onChange={(e) =>
                setUserForm({ ...userForm, password: e.target.value })
              }
            />
          </label>
          <label style={{ fontSize: "13px" }}>
            Quyền
            <select
              style={input}
              value={userForm.role}
              onChange={(e) =>
                setUserForm({ ...userForm, role: e.target.value })
              }
            >
              <option value="staff">Nhân viên</option>
              <option value="admin">Chủ quán</option>
            </select>
          </label>
          <div style={{ display: "flex", gap: "6px" }}>
            <button className="primary" onClick={saveUser} disabled={busy}>
              {busy ? "Đang lưu..." : editingUser ? "Lưu" : "Tạo"}
            </button>
            {editingUser && (
              <button
                disabled={busy}
                onClick={() => {
                  setEditingUser(null);
                  setUserForm(EMPTY_USER);
                }}
              >
                Hủy
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="table-wrap" style={{ ...card, marginTop: "12px", padding: 0 }}>
        <table
          style={{
            width: "100%",
            minWidth: "460px",
            borderCollapse: "collapse",
            fontSize: "14px",
          }}
        >
          <thead>
            <tr>
              <th style={th}>Tên đăng nhập</th>
              <th style={th}>Họ tên</th>
              <th style={th}>Quyền</th>
              <th style={th}></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr
                key={u.id}
                style={{ borderTop: "1px solid var(--border-color)" }}
              >
                <td style={td}>{u.username}</td>
                <td style={td}>{u.name}</td>
                <td style={td}>
                  {u.role === "admin" ? "Chủ quán" : "Nhân viên"}
                </td>
                <td style={{ ...td, textAlign: "right" }}>
                  <button
                    style={linkBtn("var(--accent)")}
                    onClick={() => {
                      setEditingUser(u.id);
                      setUserForm({
                        username: u.username,
                        name: u.name,
                        password: "",
                        role: u.role,
                      });
                    }}
                  >
                    Sửa
                  </button>
                  {u.id !== currentUser?.id && (
                    <button
                      style={linkBtn("#dc2626")}
                      disabled={busy}
                      onClick={() => deleteUser(u)}
                    >
                      Xóa
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ===== Chấm công ===== */}
      <h2 style={sub}>Lịch sử chấm công (check-in / check-out)</h2>

      <div style={card}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto",
            gap: "10px",
            alignItems: "end",
          }}
        >
          <label style={{ fontSize: "13px" }}>
            Nhân viên ({nhanKy(ky)})
            <select
              style={input}
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
            >
              <option value="">Tất cả</option>
              {users
                .filter((u) => u.role === "staff")
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.username})
                  </option>
                ))}
            </select>
          </label>
          <button onClick={() => loadAttendance()}>Làm mới</button>
        </div>
      </div>

      <div className="table-wrap" style={{ ...card, marginTop: "12px", padding: 0 }}>
        <table
          style={{
            width: "100%",
            minWidth: "560px",
            borderCollapse: "collapse",
            fontSize: "14px",
          }}
        >
          <thead>
            <tr>
              <th style={th}>Nhân viên</th>
              <th style={th}>Check-in</th>
              <th style={th}>Check-out</th>
              <th style={th}>Thời gian làm</th>
              <th style={th}>Sửa hóa đơn</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <Fragment key={r.id}>
                <tr style={{ borderTop: "1px solid var(--border-color)" }}>
                  <td style={td}>
                    {r.name}{" "}
                    <span style={{ color: "var(--text-sub)" }}>
                      ({r.username})
                    </span>
                  </td>
                  <td style={td}>{fmtDateTime(r.check_in)}</td>
                  <td style={td}>
                    {r.check_out ? (
                      fmtDateTime(r.check_out)
                    ) : (
                      <span style={{ color: "#16a34a", fontWeight: 600 }}>
                        Đang làm việc
                      </span>
                    )}
                  </td>
                  <td style={td}>
                    {r.check_out
                      ? fmtDuration(
                          new Date(r.check_out) - new Date(r.check_in),
                        )
                      : "—"}
                  </td>
                  <td style={td}>
                    {r.edit_count > 0 ? (
                      <button
                        style={linkBtn("#c2410c")}
                        onClick={() => toggleShift(r)}
                      >
                        {r.edit_count} lần {openShift === r.id ? "▲" : "▼"}
                      </button>
                    ) : (
                      <span style={{ color: "var(--text-sub)" }}>0</span>
                    )}
                  </td>
                </tr>
                {openShift === r.id && (
                  <tr style={{ background: "var(--bg-hover)" }}>
                    <td colSpan={5} style={{ ...td, fontSize: "13px" }}>
                      {shiftEdits.length === 0 && <em>Đang tải…</em>}
                      {shiftEdits.map((e) => (
                        <div
                          key={e.id}
                          style={{
                            padding: "8px 0",
                            borderBottom: "1px dashed var(--border-color)",
                          }}
                        >
                          <strong>Hóa đơn #{e.bill_id}</strong> ·{" "}
                          {fmtDateTime(e.edited_at)} · {e.editor_name}
                          <ul
                            style={{ margin: "4px 0 0", paddingLeft: "20px" }}
                          >
                            {e.changes.map((c, i) => (
                              <li key={i}>
                                {c.label}:{" "}
                                <s style={{ color: "var(--text-sub)" }}>
                                  {c.from}
                                </s>{" "}
                                → {c.to}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {records.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  style={{
                    ...td,
                    textAlign: "center",
                    color: "var(--text-sub)",
                  }}
                >
                  Không có ca làm nào trong kỳ này.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {records.length > 0 && (
        <p
          style={{
            color: "var(--text-sub)",
            fontSize: "13px",
            marginTop: "8px",
          }}
        >
          {records.length} lượt · Tổng thời gian đã làm (các ca đã check-out):{" "}
          {fmtDuration(totalMs)}
        </p>
      )}
    </div>
  );
}

export default TrangNhanVien;
