require("dotenv").config();
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const { query, withTx, initSchema, pool } = require("./db");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.length > 0) {
        return callback(null, allowedOrigins.includes(origin));
      }
      // Mặc định trong môi trường dev: chỉ cho phép localhost / 127.0.0.1
      return callback(
        null,
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin),
      );
    },
  }),
);
app.use(express.json());

// ==================================================
// HÀM HỖ TRỢ
// ==================================================

// Chuyển id từ URL/body sang số nguyên, không hợp lệ -> null
const toId = (v) => {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};

const toDate = (v) => {
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
};

const mapItem = (r) => ({
  productId: r.product_id,
  name: r.name,
  price: r.price,
  quantity: r.quantity,
});

const mapTable = (r, items = []) => ({
  id: r.id,
  name: r.name,
  status: r.status,
  hourly_rate: r.hourly_rate,
  startTime: r.start_time,
  items,
});

const mapProduct = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  price: r.price,
  stock: r.stock,
  trackStock: r.track_stock,
});

const mapLog = (r) => ({
  id: r.id,
  date: r.date,
  productId: r.product_id,
  productName: r.product_name,
  type: r.type,
  quantity: r.quantity,
  note: r.note,
});

const mapBill = (r, items = []) => ({
  id: r.id,
  tableName: r.table_name,
  hourlyRate: r.hourly_rate,
  startTime: r.start_time,
  endTime: r.end_time,
  durationHours: r.duration_hours,
  tableFee: r.table_fee,
  items,
  itemsTotal: r.items_total,
  totalAmount: r.total_amount,
  paymentMethod: r.payment_method || "cash",
});

// Lấy 1 bàn kèm danh sách món. db có thể là pool hoặc client trong transaction.
async function loadTable(db, id, lock = false) {
  const t = await db.query(
    `SELECT * FROM tables WHERE id = $1 ${lock ? "FOR UPDATE" : ""}`,
    [id],
  );
  if (t.rowCount === 0) return null;
  const items = await db.query(
    "SELECT product_id, name, price, quantity FROM table_items WHERE table_id = $1 ORDER BY id",
    [id],
  );
  return mapTable(t.rows[0], items.rows.map(mapItem));
}

async function loadBill(db, id) {
  const b = await db.query("SELECT * FROM bills WHERE id = $1", [id]);
  if (b.rowCount === 0) return null;
  const items = await db.query(
    "SELECT product_id, name, price, quantity FROM bill_items WHERE bill_id = $1 ORDER BY id",
    [id],
  );
  return mapBill(b.rows[0], items.rows.map(mapItem));
}

// So sánh hóa đơn trước/sau khi sửa, trả về danh sách thay đổi để lưu lịch sử
const fmtMoney = (n) => `${Number(n || 0).toLocaleString("vi-VN")}đ`;
const fmtTimeVN = (v) =>
  v
    ? new Date(v).toLocaleString("vi-VN", {
        hour12: false,
        timeZone: "Asia/Ho_Chi_Minh",
      })
    : "";
const itemsText = (items) =>
  items.length
    ? items
        .map((i) => `${i.name} x${i.quantity} (${fmtMoney(i.price)})`)
        .join(", ")
    : "(không có món)";

const PAYMENT_LABELS = { cash: "Tiền mặt", transfer: "Chuyển khoản" };
const normalizePaymentMethod = (v) =>
  v === "transfer" ? "transfer" : "cash";

function diffBill(before, after) {
  const changes = [];
  const add = (label, from, to) => {
    if (String(from) !== String(to))
      changes.push({ label, from: String(from), to: String(to) });
  };
  if (
    new Date(before.startTime).getTime() !== new Date(after.startTime).getTime()
  )
    add("Giờ vào", fmtTimeVN(before.startTime), fmtTimeVN(after.startTime));
  if (new Date(before.endTime).getTime() !== new Date(after.endTime).getTime())
    add("Giờ ra", fmtTimeVN(before.endTime), fmtTimeVN(after.endTime));
  add("Số giờ chơi", Number(before.durationHours), Number(after.durationHours));
  add("Tiền giờ", fmtMoney(before.tableFee), fmtMoney(after.tableFee));
  add("Danh sách món", itemsText(before.items), itemsText(after.items));
  add("Tiền món", fmtMoney(before.itemsTotal), fmtMoney(after.itemsTotal));
  add(
    "Tổng thanh toán",
    fmtMoney(before.totalAmount),
    fmtMoney(after.totalAmount),
  );
  add(
    "Phương thức thanh toán",
    PAYMENT_LABELS[before.paymentMethod || "cash"] || "Tiền mặt",
    PAYMENT_LABELS[after.paymentMethod || "cash"] || "Tiền mặt",
  );
  return changes;
}

// Lỗi nghiệp vụ: ném ra trong transaction để ROLLBACK rồi trả về client
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ==================================================
// XÁC THỰC & PHÂN QUYỀN (admin = chủ quán, staff = nhân viên)
// ==================================================

// Khóa ký token. Nên đặt AUTH_SECRET trong .env; nếu thiếu sẽ tạo ngẫu nhiên
// (token cũ mất hiệu lực mỗi lần khởi động lại server).
const AUTH_SECRET =
  process.env.AUTH_SECRET || crypto.randomBytes(32).toString("hex");
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 giờ

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
};

const verifyPassword = (password, stored) => {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const check = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return (
    expected.length === check.length && crypto.timingSafeEqual(check, expected)
  );
};

const signToken = (user) => {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      role: user.role,
      tv: user.token_version ?? 0,
      exp: Date.now() + TOKEN_TTL_MS,
    }),
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
};

const readToken = (token) => {
  const [payload, sig] = String(token || "").split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
};

const publicUser = (u) => ({
  id: u.id,
  username: u.username,
  name: u.name,
  role: u.role,
});

// Chức năng chỉ dành cho chủ quán. Nhân viên được: dùng trang Quản lý bàn,
// XEM kho / doanh thu / thống kê mặt hàng và sửa hóa đơn (có ghi lịch sử theo ca).
// Nhân viên KHÔNG được xuất/nhập kho, thêm/xóa sản phẩm, quản lý tài khoản.
const isAdminOnly = (method, path) => {
  if (/^\/tables(\/\d+)?$/.test(path)) return method !== "GET"; // thêm/sửa/xóa bàn
  if (/^\/products/.test(path)) return method !== "GET"; // thêm/xóa/đổi danh mục sản phẩm
  if (/^\/inventory/.test(path)) return method !== "GET"; // nhân viên chỉ XEM kho, không xuất/nhập
  if (/^\/bills/.test(path)) return method !== "GET" && method !== "PUT"; // nhân viên được xem và sửa hóa đơn
  return /^\/(users|attendance)/.test(path);
};

// Chống dò mật khẩu (brute-force): tối đa 10 lần sai / 15 phút theo IP
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILS = 10;
const loginAttempts = new Map();

function getLoginAttemptState(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstAt > LOGIN_WINDOW_MS) {
    return null;
  }
  return entry;
}

function recordLoginFailure(ip) {
  const now = Date.now();
  const entry = getLoginAttemptState(ip);
  if (!entry) {
    loginAttempts.set(ip, { count: 1, firstAt: now });
  } else {
    entry.count += 1;
  }
  if (loginAttempts.size > 5000) {
    for (const [k, v] of loginAttempts) {
      if (now - v.firstAt > LOGIN_WINDOW_MS) loginAttempts.delete(k);
    }
  }
}

app.post("/api/auth/login", async (req, res) => {
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  const attempt = getLoginAttemptState(ip);
  if (attempt && attempt.count >= LOGIN_MAX_FAILS) {
    const retryMin = Math.max(
      1,
      Math.ceil((LOGIN_WINDOW_MS - (Date.now() - attempt.firstAt)) / 60000),
    );
    return res.status(429).json({
      message: `Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${retryMin} phút!`,
    });
  }

  const { username, password } = req.body || {};

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu!",
    });
  }

  const r = await query("SELECT * FROM users WHERE username = $1", [
    username.trim(),
  ]);
  const user = r.rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    recordLoginFailure(ip);
    return res.status(401).json({
      message: "Tên đăng nhập hoặc mật khẩu không chính xác!",
    });
  }
  loginAttempts.delete(ip);

  // Nhân viên đăng nhập = check-in (không tạo trùng nếu ca trước chưa check-out)
  if (user.role === "staff") {
    const open = await query(
      "SELECT 1 FROM attendance WHERE user_id = $1 AND check_out IS NULL",
      [user.id],
    );
    if (open.rowCount === 0) {
      await query("INSERT INTO attendance (user_id) VALUES ($1)", [user.id]);
    }
  }

  return res.json({
    message: "Đăng nhập thành công!",
    token: signToken(user),
    user: publicUser(user),
  });
});

// Mọi API còn lại bắt buộc có token hợp lệ
app.use("/api", async (req, res, next) => {
  const header = req.headers.authorization || "";
  const data = readToken(header.startsWith("Bearer ") ? header.slice(7) : "");
  if (!data) {
    return res
      .status(401)
      .json({ message: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!" });
  }
  const r = await query("SELECT * FROM users WHERE id = $1", [data.id]);
  if (r.rowCount === 0) {
    return res.status(401).json({ message: "Tài khoản không còn tồn tại!" });
  }
  if ((data.tv ?? 0) !== (r.rows[0].token_version ?? 0)) {
    return res
      .status(401)
      .json({ message: "Phiên đăng nhập đã hết hiệu lực, vui lòng đăng nhập lại!" });
  }
  req.user = publicUser(r.rows[0]);
  if (req.user.role !== "admin" && isAdminOnly(req.method, req.path)) {
    return res
      .status(403)
      .json({ message: "Bạn không có quyền thực hiện chức năng này!" });
  }
  next();
});

// Tạo tài khoản chủ quán lần đầu từ ADMIN_* trong .env
async function seedAdmin() {
  const c = await query("SELECT COUNT(*)::int AS n FROM users");
  if (c.rows[0].n > 0) return;
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 6) {
    throw new Error(
      "Chưa có tài khoản nào. Hãy đặt ADMIN_PASSWORD (từ 6 ký tự) trong backend/.env rồi chạy lại.",
    );
  }
  await query(
    "INSERT INTO users (username, password_hash, name, role) VALUES ($1, $2, $3, 'admin')",
    [
      process.env.ADMIN_USERNAME || "admin",
      hashPassword(process.env.ADMIN_PASSWORD),
      process.env.ADMIN_NAME || "Quản trị viên",
    ],
  );
  console.log("Đã tạo tài khoản chủ quán đầu tiên từ file .env.");
}

// ==================================================
// API QUẢN LÝ BÀN
// ==================================================

// Lấy danh sách bàn
app.get("/api/tables", async (req, res) => {
  const [t, i] = await Promise.all([
    query("SELECT * FROM tables ORDER BY id"),
    query(
      "SELECT table_id, product_id, name, price, quantity FROM table_items ORDER BY id",
    ),
  ]);

  const itemsByTable = new Map();
  for (const r of i.rows) {
    if (!itemsByTable.has(r.table_id)) itemsByTable.set(r.table_id, []);
    itemsByTable.get(r.table_id).push(mapItem(r));
  }

  res.json(t.rows.map((r) => mapTable(r, itemsByTable.get(r.id) || [])));
});

// Thêm bàn
app.post("/api/tables", async (req, res) => {
  const { name, hourly_rate } = req.body || {};

  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: "Vui lòng nhập tên bàn!" });
  }

  const rate =
    hourly_rate === undefined || hourly_rate === null || hourly_rate === ""
      ? 60000
      : Math.round(Number(hourly_rate));
  if (!Number.isFinite(rate) || rate < 0) {
    return res.status(400).json({ message: "Giá giờ không hợp lệ!" });
  }

  const r = await query(
    "INSERT INTO tables (name, hourly_rate) VALUES ($1, $2) RETURNING *",
    [String(name).trim(), rate],
  );

  res.json({ message: "Thêm bàn thành công", table: mapTable(r.rows[0]) });
});

// Cập nhật bàn
app.put("/api/tables/:id", async (req, res) => {
  const id = toId(req.params.id);
  const { name, hourly_rate } = req.body || {};

  const table = id && (await loadTable({ query }, id));
  if (!table) {
    return res.status(404).json({ message: "Không tìm thấy bàn!" });
  }

  const newName = name ? String(name).trim() : table.name;
  const newRate =
    hourly_rate !== undefined
      ? Math.round(Number(hourly_rate))
      : table.hourly_rate;

  if (!Number.isFinite(newRate) || newRate < 0) {
    return res.status(400).json({ message: "Giá giờ không hợp lệ!" });
  }

  await query("UPDATE tables SET name = $1, hourly_rate = $2 WHERE id = $3", [
    newName,
    newRate,
    id,
  ]);

  res.json({
    message: "Cập nhật bàn thành công",
    table: { ...table, name: newName, hourly_rate: newRate },
  });
});

// Xóa bàn
app.delete("/api/tables/:id", async (req, res) => {
  const id = toId(req.params.id);
  const t =
    id && (await query("SELECT status FROM tables WHERE id = $1", [id]));

  if (!t || t.rowCount === 0) {
    return res.status(404).json({ message: "Không tìm thấy bàn!" });
  }

  if (t.rows[0].status === "occupied") {
    return res
      .status(400)
      .json({ message: "Không thể xóa bàn đang có khách chơi!" });
  }

  await query("DELETE FROM tables WHERE id = $1", [id]);
  res.json({ message: "Xóa bàn thành công" });
});

// Mở bàn
app.post("/api/tables/:id/open", async (req, res) => {
  const id = toId(req.params.id);

  const table = await withTx(async (db) => {
    const t = id && (await loadTable(db, id, true));
    if (!t) throw new HttpError(404, "Không tìm thấy bàn!");
    if (t.status === "occupied") {
      throw new HttpError(400, "Bàn này đang có khách chơi!");
    }

    await db.query("DELETE FROM table_items WHERE table_id = $1", [id]);
    await db.query(
      "UPDATE tables SET status = 'occupied', start_time = NOW() WHERE id = $1",
      [id],
    );
    return loadTable(db, id);
  });

  res.json({ message: `Đã mở ${table.name}`, table });
});

// Hủy mở bàn (hoàn lại tồn kho các món đã gọi, không tạo hóa đơn 0đ)
app.post("/api/tables/:id/cancel", async (req, res) => {
  const id = toId(req.params.id);

  const table = await withTx(async (db) => {
    const t = id && (await loadTable(db, id, true));
    if (!t) throw new HttpError(404, "Không tìm thấy bàn!");
    if (t.status !== "occupied") {
      throw new HttpError(400, "Bàn đang trống!");
    }

    const sortedItems = [...t.items].sort((a, b) => a.productId - b.productId);
    for (const it of sortedItems) {
      const p = await db.query(
        "SELECT id, track_stock FROM products WHERE id = $1 FOR UPDATE",
        [it.productId],
      );
      if (p.rowCount > 0 && p.rows[0].track_stock !== false) {
        await db.query("UPDATE products SET stock = stock + $1 WHERE id = $2", [
          it.quantity,
          it.productId,
        ]);
      }
    }

    await db.query("DELETE FROM table_items WHERE table_id = $1", [id]);
    await db.query(
      "UPDATE tables SET status = 'available', start_time = NULL WHERE id = $1",
      [id],
    );
    return loadTable(db, id);
  });

  res.json({ message: `Đã hủy mở ${table.name}`, table });
});

// Chuyển bàn (chuyển giờ vào và toàn bộ món đã gọi sang một bàn đang trống)
app.post("/api/tables/:id/transfer", async (req, res) => {
  const sourceId = toId(req.params.id);
  const targetId = toId(req.body?.targetTableId);

  if (!sourceId || !targetId) {
    return res
      .status(400)
      .json({ message: "Vui lòng chọn bàn đích hợp lệ!" });
  }
  if (sourceId === targetId) {
    return res
      .status(400)
      .json({ message: "Bàn chuyển đến phải khác bàn hiện tại!" });
  }

  const result = await withTx(async (db) => {
    // Khóa 2 bàn theo thứ tự id tăng dần để tránh deadlock
    await db.query(
      "SELECT id FROM tables WHERE id IN ($1, $2) ORDER BY id FOR UPDATE",
      [sourceId, targetId],
    );

    const source = await loadTable(db, sourceId);
    const target = await loadTable(db, targetId);

    if (!source) throw new HttpError(404, "Không tìm thấy bàn nguồn!");
    if (!target) throw new HttpError(404, "Không tìm thấy bàn đích!");
    if (source.status !== "occupied") {
      throw new HttpError(400, "Bàn nguồn đang trống, không thể chuyển!");
    }
    if (target.status !== "available") {
      throw new HttpError(
        400,
        `Bàn "${target.name}" đang có khách, vui lòng chọn bàn trống!`,
      );
    }

    await db.query("DELETE FROM table_items WHERE table_id = $1", [targetId]);
    await db.query("UPDATE table_items SET table_id = $1 WHERE table_id = $2", [
      targetId,
      sourceId,
    ]);
    await db.query(
      "UPDATE tables SET status = 'occupied', start_time = $1 WHERE id = $2",
      [source.startTime, targetId],
    );
    await db.query(
      "UPDATE tables SET status = 'available', start_time = NULL WHERE id = $1",
      [sourceId],
    );

    return {
      fromTable: await loadTable(db, sourceId),
      toTable: await loadTable(db, targetId),
    };
  });

  res.json({
    message: `Đã chuyển từ ${result.fromTable.name} sang ${result.toTable.name}`,
    ...result,
  });
});

// Cập nhật giờ vào
app.put("/api/tables/:id/time", async (req, res) => {
  const id = toId(req.params.id);
  const { startTime } = req.body || {};

  const table = id && (await loadTable({ query }, id));
  if (!table || table.status !== "occupied") {
    return res
      .status(400)
      .json({ message: "Bàn không tồn tại hoặc đang trống!" });
  }

  const d = startTime && toDate(startTime);
  if (!d) {
    return res
      .status(400)
      .json({ message: "Vui lòng cung cấp thời gian hợp lệ!" });
  }

  await query("UPDATE tables SET start_time = $1 WHERE id = $2", [d, id]);

  res.json({
    message: "Cập nhật giờ vào thành công",
    table: { ...table, startTime: d },
  });
});

// Gọi món cho bàn
app.post("/api/tables/:id/order", async (req, res) => {
  const tableId = toId(req.params.id);
  const productId = toId(req.body?.productId);
  const quantity = Number(req.body?.quantity);

  if (!Number.isInteger(quantity) || quantity === 0) {
    return res.status(400).json({ message: "Số lượng không hợp lệ!" });
  }

  const table = await withTx(async (db) => {
    const t = tableId && (await loadTable(db, tableId, true));
    if (!t || t.status !== "occupied") {
      throw new HttpError(400, "Bàn chưa mở!");
    }

    const p = productId
      ? await db.query("SELECT * FROM products WHERE id = $1 FOR UPDATE", [
          productId,
        ])
      : { rowCount: 0 };
    if (p.rowCount === 0) {
      throw new HttpError(400, "Sản phẩm không tồn tại!");
    }
    const product = mapProduct(p.rows[0]);
    const isTracked = product.trackStock !== false;

    const existing = t.items.find((it) => it.productId === productId);

    if (existing) {
      const newQty = existing.quantity + quantity;

      if (newQty <= 0) {
        // Xóa món khỏi bàn, hoàn lại toàn bộ tồn kho
        if (isTracked) {
          await db.query(
            "UPDATE products SET stock = stock + $1 WHERE id = $2",
            [existing.quantity, productId],
          );
        }
        await db.query(
          "DELETE FROM table_items WHERE table_id = $1 AND product_id = $2",
          [tableId, productId],
        );
      } else {
        if (isTracked && quantity > 0 && product.stock < quantity) {
          throw new HttpError(400, "Sản phẩm không đủ trong kho!");
        }
        if (isTracked) {
          await db.query(
            "UPDATE products SET stock = stock - $1 WHERE id = $2",
            [quantity, productId],
          );
        }
        await db.query(
          "UPDATE table_items SET quantity = $1 WHERE table_id = $2 AND product_id = $3",
          [newQty, tableId, productId],
        );
      }
    } else {
      if (quantity <= 0) {
        throw new HttpError(400, "Số lượng thêm mới phải > 0");
      }
      if (isTracked && product.stock < quantity) {
        throw new HttpError(400, "Sản phẩm không đủ trong kho!");
      }
      if (isTracked) {
        await db.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [
          quantity,
          productId,
        ]);
      }
      await db.query(
        `INSERT INTO table_items (table_id, product_id, name, price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [tableId, product.id, product.name, product.price, quantity],
      );
    }

    return loadTable(db, tableId);
  });

  res.json({ message: "Cập nhật món thành công", table });
});

// Đóng bàn và thanh toán
app.post("/api/tables/:id/close", async (req, res) => {
  const tableId = toId(req.params.id);
  const { customStartTime, customEndTime, paymentMethod } = req.body || {};
  const payMethod = normalizePaymentMethod(paymentMethod);

  const bill = await withTx(async (db) => {
    const table = tableId && (await loadTable(db, tableId, true));
    if (!table || table.status !== "occupied") {
      throw new HttpError(400, "Bàn đang trống!");
    }

    const startTime = customStartTime
      ? toDate(customStartTime)
      : toDate(table.startTime);
    const endTime = customEndTime ? toDate(customEndTime) : new Date();

    if (!startTime || !endTime) {
      throw new HttpError(400, "Thời gian không hợp lệ!");
    }

    if (endTime < startTime) {
      throw new HttpError(
        400,
        "Thời gian ra không được nhỏ hơn thời gian vào!",
      );
    }

    const durationInHours = Math.max(
      0,
      (endTime - startTime) / (1000 * 60 * 60),
    );
    const tableFee = Math.round(durationInHours * table.hourly_rate);
    const itemsTotal = table.items.reduce(
      (sum, it) => sum + it.price * it.quantity,
      0,
    );
    const totalAmount = tableFee + itemsTotal;

    const b = await db.query(
      `INSERT INTO bills
         (table_name, hourly_rate, start_time, end_time, duration_hours, table_fee, items_total, total_amount, payment_method)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [
        table.name,
        table.hourly_rate,
        startTime,
        endTime,
        durationInHours.toFixed(2),
        tableFee,
        itemsTotal,
        totalAmount,
        payMethod,
      ],
    );
    const billId = b.rows[0].id;

    for (const it of table.items) {
      await db.query(
        `INSERT INTO bill_items (bill_id, product_id, name, price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [billId, it.productId, it.name, it.price, it.quantity],
      );
    }

    await db.query("DELETE FROM table_items WHERE table_id = $1", [tableId]);
    await db.query(
      "UPDATE tables SET status = 'available', start_time = NULL WHERE id = $1",
      [tableId],
    );

    return loadBill(db, billId);
  });

  res.json({ message: "Thanh toán thành công", bill });
});

// ==================================================
// API QUẢN LÝ KHO HÀNG
// ==================================================

// Lấy danh sách sản phẩm
app.get("/api/products", async (req, res) => {
  const r = await query("SELECT * FROM products ORDER BY id");
  res.json(r.rows.map(mapProduct));
});

const isDateParam = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");

// Lấy lịch sử nhập xuất kho (hỗ trợ lọc ?from=YYYY-MM-DD&to=YYYY-MM-DD)
app.get("/api/inventory/logs", async (req, res) => {
  const where = [];
  const params = [];
  if (isDateParam(req.query.from)) {
    params.push(req.query.from);
    where.push(
      `(date AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= $${params.length}::date`,
    );
  }
  if (isDateParam(req.query.to)) {
    params.push(req.query.to);
    where.push(
      `(date AT TIME ZONE 'Asia/Ho_Chi_Minh')::date <= $${params.length}::date`,
    );
  }
  const r = await query(
    `SELECT * FROM inventory_logs ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id`,
    params,
  );
  res.json(r.rows.map(mapLog));
});

// Nhập kho và xuất kho
app.post("/api/inventory/transaction", async (req, res) => {
  const { productId, type, quantity, note } = req.body || {};
  const qty = Number(quantity);
  const id = toId(productId);

  const result = await withTx(async (db) => {
    const p = id
      ? await db.query("SELECT * FROM products WHERE id = $1 FOR UPDATE", [id])
      : { rowCount: 0 };
    if (p.rowCount === 0) {
      throw new HttpError(404, "Không tìm thấy sản phẩm!");
    }
    const product = mapProduct(p.rows[0]);

    if (product.trackStock === false) {
      throw new HttpError(
        400,
        "Mặt hàng này không tính tồn kho, không cần tạo phiếu xuất/nhập!",
      );
    }

    if (!Number.isInteger(qty) || qty <= 0) {
      throw new HttpError(
        400,
        "Số lượng giao dịch phải là số nguyên lớn hơn 0!",
      );
    }

    if (type === "import") {
      product.stock += qty;
    } else if (type === "export") {
      if (product.stock < qty) {
        throw new HttpError(
          400,
          `Không đủ tồn kho để xuất (Hiện còn: ${product.stock})!`,
        );
      }
      product.stock -= qty;
    } else {
      throw new HttpError(400, "Loại giao dịch không hợp lệ!");
    }

    await db.query("UPDATE products SET stock = $1 WHERE id = $2", [
      product.stock,
      id,
    ]);

    const l = await db.query(
      `INSERT INTO inventory_logs (product_id, product_name, type, quantity, note)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        product.id,
        product.name,
        type,
        qty,
        note ||
          (type === "import" ? "Nhập hàng vào kho" : "Xuất hàng khỏi kho"),
      ],
    );

    return { product, log: mapLog(l.rows[0]) };
  });

  res.json({
    message:
      type === "import" ? "Nhập kho thành công!" : "Xuất kho thành công!",
    ...result,
  });
});

// Thêm sản phẩm
app.post("/api/products", async (req, res) => {
  const { name, category, price, stock, trackStock } = req.body || {};

  if (!name || price === undefined || price === "") {
    return res
      .status(400)
      .json({ message: "Vui lòng nhập tên và giá sản phẩm!" });
  }

  const priceNum = Math.round(Number(price));
  if (!Number.isFinite(priceNum) || priceNum < 0) {
    return res.status(400).json({ message: "Giá sản phẩm không hợp lệ!" });
  }

  const isTracked = trackStock !== false;
  const initialStock = isTracked
    ? Math.max(0, Math.floor(Number(stock)) || 0)
    : null;

  const product = await withTx(async (db) => {
    const r = await db.query(
      `INSERT INTO products (name, category, price, stock, track_stock)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        String(name).trim(),
        category || "Khác",
        priceNum,
        initialStock,
        isTracked,
      ],
    );
    const p = mapProduct(r.rows[0]);

    if (isTracked && initialStock > 0) {
      await db.query(
        `INSERT INTO inventory_logs (product_id, product_name, type, quantity, note)
         VALUES ($1, $2, 'import', $3, 'Khởi tạo sản phẩm mới')`,
        [p.id, p.name, initialStock],
      );
    }
    return p;
  });

  res.json({ message: "Thêm sản phẩm thành công", product });
});

// Cập nhật thông tin sản phẩm (tên, danh mục, giá bán, theo dõi tồn kho)
app.put("/api/products/:id", async (req, res) => {
  const id = toId(req.params.id);
  const { name, category, price, trackStock, stock } = req.body || {};

  if (!id) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm!" });
  }
  if (!name || !String(name).trim() || price === undefined || price === "") {
    return res
      .status(400)
      .json({ message: "Vui lòng nhập đầy đủ tên và giá sản phẩm!" });
  }

  const priceNum = Math.round(Number(price));
  if (!Number.isFinite(priceNum) || priceNum < 0) {
    return res.status(400).json({ message: "Giá sản phẩm không hợp lệ!" });
  }

  const product = await withTx(async (db) => {
    const cur = await db.query(
      "SELECT * FROM products WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (cur.rowCount === 0) {
      throw new HttpError(404, "Không tìm thấy sản phẩm!");
    }
    const existing = cur.rows[0];
    const isTracked =
      trackStock === undefined ? existing.track_stock : trackStock !== false;
    let nextStock = existing.stock;
    let enabledTrackingWithStock = false;
    if (!isTracked) {
      nextStock = null;
    } else if (existing.stock === null) {
      nextStock = Math.max(0, Math.floor(Number(stock)) || 0);
      enabledTrackingWithStock = nextStock > 0;
    }

    const r = await db.query(
      `UPDATE products
          SET name = $1,
              category = $2,
              price = $3,
              track_stock = $4,
              stock = $5
        WHERE id = $6
        RETURNING *`,
      [
        String(name).trim(),
        (typeof category === "string" && category.trim()) || existing.category,
        priceNum,
        isTracked,
        nextStock,
        id,
      ],
    );
    const updated = mapProduct(r.rows[0]);
    if (enabledTrackingWithStock) {
      await db.query(
        `INSERT INTO inventory_logs (product_id, product_name, type, quantity, note)
         VALUES ($1, $2, 'import', $3, 'Bật theo dõi tồn kho')`,
        [updated.id, updated.name, nextStock],
      );
    }
    return updated;
  });

  res.json({ message: "Cập nhật sản phẩm thành công", product });
});

// Đổi tên danh mục
app.put("/api/products/category/rename", async (req, res) => {
  const oldCategory =
    typeof req.body?.oldCategory === "string"
      ? req.body.oldCategory.trim()
      : "";
  const newCategory =
    typeof req.body?.newCategory === "string"
      ? req.body.newCategory.trim()
      : "";

  if (!oldCategory || !newCategory) {
    return res.status(400).json({ message: "Thiếu thông tin danh mục!" });
  }

  await query("UPDATE products SET category = $1 WHERE category = $2", [
    newCategory,
    oldCategory,
  ]);

  const r = await query("SELECT * FROM products ORDER BY id");
  res.json({
    message: "Cập nhật danh mục thành công",
    products: r.rows.map(mapProduct),
  });
});

// Xóa sản phẩm
app.delete("/api/products/:id", async (req, res) => {
  const id = toId(req.params.id);
  if (!id) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }

  const inUse = await query(
    `SELECT t.name
       FROM table_items ti
       JOIN tables t ON t.id = ti.table_id
      WHERE ti.product_id = $1 AND t.status = 'occupied'
      LIMIT 1`,
    [id],
  );
  if (inUse.rowCount > 0) {
    return res.status(400).json({
      message: `Không thể xóa sản phẩm đang được gọi ở ${inUse.rows[0].name}!`,
    });
  }

  const r = await query("DELETE FROM products WHERE id = $1", [id]);
  if (r.rowCount === 0) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }

  res.json({ message: "Xóa sản phẩm thành công" });
});

// ==================================================
// API HÓA ĐƠN VÀ DOANH THU
// ==================================================

// Lấy danh sách hóa đơn (hỗ trợ lọc ?from=YYYY-MM-DD&to=YYYY-MM-DD theo end_time)
app.get("/api/bills", async (req, res) => {
  const where = [];
  const params = [];
  if (isDateParam(req.query.from)) {
    params.push(req.query.from);
    where.push(
      `(end_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= $${params.length}::date`,
    );
  }
  if (isDateParam(req.query.to)) {
    params.push(req.query.to);
    where.push(
      `(end_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date <= $${params.length}::date`,
    );
  }

  const b = await query(
    `SELECT * FROM bills ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id`,
    params,
  );
  if (b.rowCount === 0) return res.json([]);

  const billIds = b.rows.map((r) => r.id);
  const i = await query(
    "SELECT bill_id, product_id, name, price, quantity FROM bill_items WHERE bill_id = ANY($1::bigint[]) ORDER BY id",
    [billIds],
  );

  const itemsByBill = new Map();
  for (const r of i.rows) {
    if (!itemsByBill.has(r.bill_id)) itemsByBill.set(r.bill_id, []);
    itemsByBill.get(r.bill_id).push(mapItem(r));
  }

  res.json(b.rows.map((r) => mapBill(r, itemsByBill.get(r.id) || [])));
});

// Cập nhật hóa đơn (tính lại tiền giờ, tiền món, tổng tiền & đối chiếu tồn kho phía server)
app.put("/api/bills/:id", async (req, res) => {
  const billId = toId(req.params.id);
  const { startTime, endTime, items, paymentMethod } = req.body || {};

  const bill = await withTx(async (db) => {
    const cur = billId
      ? await db.query("SELECT id FROM bills WHERE id = $1 FOR UPDATE", [
          billId,
        ])
      : { rowCount: 0 };
    if (cur.rowCount === 0) {
      throw new HttpError(404, "Không tìm thấy hóa đơn");
    }
    const before = await loadBill(db, billId);

    const newStart = startTime ? toDate(startTime) : toDate(before.startTime);
    const newEnd = endTime ? toDate(endTime) : toDate(before.endTime);
    if (!newStart) throw new HttpError(400, "Giờ vào không hợp lệ!");
    if (!newEnd) throw new HttpError(400, "Giờ ra không hợp lệ!");
    if (newEnd < newStart) {
      throw new HttpError(
        400,
        "Thời gian ra không được nhỏ hơn thời gian vào!",
      );
    }

    // Xác định đơn giá giờ của hóa đơn: ưu tiên hourly_rate đã lưu -> bàn hiện tại -> suy từ hóa đơn cũ
    let hourlyRate = before.hourlyRate;
    if (hourlyRate == null) {
      const tbl = await db.query(
        "SELECT hourly_rate FROM tables WHERE name = $1 LIMIT 1",
        [before.tableName],
      );
      if (tbl.rowCount > 0) {
        hourlyRate = tbl.rows[0].hourly_rate;
      } else if (Number(before.durationHours) > 0) {
        hourlyRate = Math.round(
          before.tableFee / Number(before.durationHours),
        );
      } else {
        hourlyRate = before.tableName.includes("VIP") ? 100000 : 60000;
      }
    }

    const durationHours = Math.max(
      0,
      (newEnd - newStart) / (1000 * 60 * 60),
    );
    const tableFee = Math.round(durationHours * hourlyRate);

    let verifiedItems = before.items;

    if (Array.isArray(items)) {
      // Bản đồ các món trước khi sửa theo productId (hoặc tên nếu productId null)
      const oldByKey = new Map();
      const oldQtyByPid = new Map();
      for (const it of before.items) {
        const key = it.productId != null ? `id:${it.productId}` : `name:${it.name}`;
        oldByKey.set(key, it);
        if (it.productId != null) {
          oldQtyByPid.set(
            it.productId,
            (oldQtyByPid.get(it.productId) || 0) + it.quantity,
          );
        }
      }

      // Gộp & xác thực danh sách món mới từ client (không tin đơn giá client gửi)
      const mergedNew = new Map();
      for (const raw of items) {
        const qty = Number(raw?.quantity);
        if (!Number.isInteger(qty) || qty <= 0) {
          throw new HttpError(400, "Số lượng món phải là số nguyên lớn hơn 0!");
        }
        const pid = toId(raw?.productId);
        const key = pid != null ? `id:${pid}` : `name:${String(raw?.name || "").trim()}`;
        if (!key || key === "name:") {
          throw new HttpError(400, "Thông tin món không hợp lệ!");
        }

        const prev = mergedNew.get(key);
        if (prev) {
          prev.quantity += qty;
          continue;
        }

        const oldItem = oldByKey.get(key);
        if (oldItem) {
          mergedNew.set(key, {
            productId: oldItem.productId,
            name: oldItem.name,
            price: oldItem.price,
            quantity: qty,
          });
        } else if (pid != null) {
          const p = await db.query(
            "SELECT id, name, price FROM products WHERE id = $1",
            [pid],
          );
          if (p.rowCount === 0) {
            throw new HttpError(400, "Sản phẩm thêm vào hóa đơn không tồn tại!");
          }
          mergedNew.set(key, {
            productId: p.rows[0].id,
            name: p.rows[0].name,
            price: p.rows[0].price,
            quantity: qty,
          });
        } else {
          throw new HttpError(400, "Không thể thêm món không có mã sản phẩm!");
        }
      }

      verifiedItems = Array.from(mergedNew.values());

      // Đối chiếu chênh lệch tồn kho với các sản phẩm có productId
      const newQtyByPid = new Map();
      for (const it of verifiedItems) {
        if (it.productId != null) {
          newQtyByPid.set(
            it.productId,
            (newQtyByPid.get(it.productId) || 0) + it.quantity,
          );
        }
      }
      const allPids = Array.from(
        new Set([...oldQtyByPid.keys(), ...newQtyByPid.keys()]),
      ).sort((a, b) => a - b);

      for (const pid of allPids) {
        const delta = (newQtyByPid.get(pid) || 0) - (oldQtyByPid.get(pid) || 0);
        if (delta === 0) continue;
        const p = await db.query(
          "SELECT id, name, stock, track_stock FROM products WHERE id = $1 FOR UPDATE",
          [pid],
        );
        if (p.rowCount === 0 || p.rows[0].track_stock === false) continue;
        if (delta > 0 && p.rows[0].stock < delta) {
          throw new HttpError(
            400,
            `Sản phẩm "${p.rows[0].name}" không đủ tồn kho (còn ${p.rows[0].stock})!`,
          );
        }
        await db.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [
          delta,
          pid,
        ]);
      }

      await db.query("DELETE FROM bill_items WHERE bill_id = $1", [billId]);
      for (const it of verifiedItems) {
        await db.query(
          `INSERT INTO bill_items (bill_id, product_id, name, price, quantity)
           VALUES ($1, $2, $3, $4, $5)`,
          [billId, it.productId, it.name, it.price, it.quantity],
        );
      }
    }

    const itemsTotal = verifiedItems.reduce(
      (sum, it) => sum + it.price * it.quantity,
      0,
    );
    const totalAmount = tableFee + itemsTotal;
    const nextPaymentMethod =
      paymentMethod !== undefined
        ? normalizePaymentMethod(paymentMethod)
        : before.paymentMethod || "cash";

    await db.query(
      `UPDATE bills
          SET hourly_rate = $1,
              start_time = $2,
              end_time = $3,
              duration_hours = $4,
              table_fee = $5,
              items_total = $6,
              total_amount = $7,
              payment_method = $8
        WHERE id = $9`,
      [
        hourlyRate,
        newStart,
        newEnd,
        durationHours.toFixed(2),
        tableFee,
        itemsTotal,
        totalAmount,
        nextPaymentMethod,
        billId,
      ],
    );

    const after = await loadBill(db, billId);

    // Ghi lịch sử sửa vào ca làm hiện tại của người sửa
    const changes = diffBill(before, after);
    if (changes.length > 0) {
      const shift = await db.query(
        `SELECT id FROM attendance WHERE user_id = $1
          ORDER BY (check_out IS NULL) DESC, check_in DESC LIMIT 1`,
        [req.user.id],
      );
      await db.query(
        `INSERT INTO bill_edits (bill_id, user_id, editor_name, attendance_id, changes)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          billId,
          req.user.id,
          req.user.name,
          shift.rows[0]?.id ?? null,
          JSON.stringify(changes),
        ],
      );
    }
    return after;
  });

  res.json({ message: "Cập nhật hóa đơn thành công", bill });
});

// Xóa hóa đơn (chỉ chủ quán, hoàn lại tồn kho các món đã tính trong hóa đơn)
app.delete("/api/bills/:id", async (req, res) => {
  const billId = toId(req.params.id);
  if (!billId) {
    return res.status(404).json({ message: "Không tìm thấy hóa đơn!" });
  }

  await withTx(async (db) => {
    const cur = await db.query("SELECT id FROM bills WHERE id = $1 FOR UPDATE", [
      billId,
    ]);
    if (cur.rowCount === 0) {
      throw new HttpError(404, "Không tìm thấy hóa đơn!");
    }

    const bill = await loadBill(db, billId);
    const qtyByPid = new Map();
    for (const it of bill.items || []) {
      if (it.productId != null && it.quantity > 0) {
        qtyByPid.set(it.productId, (qtyByPid.get(it.productId) || 0) + it.quantity);
      }
    }
    const sortedPids = Array.from(qtyByPid.keys()).sort((a, b) => a - b);
    for (const pid of sortedPids) {
      const p = await db.query(
        "SELECT id, track_stock FROM products WHERE id = $1 FOR UPDATE",
        [pid],
      );
      if (p.rowCount > 0 && p.rows[0].track_stock !== false) {
        await db.query("UPDATE products SET stock = stock + $1 WHERE id = $2", [
          qtyByPid.get(pid),
          pid,
        ]);
      }
    }

    await db.query("DELETE FROM bills WHERE id = $1", [billId]);
  });

  res.json({ message: "Đã xóa hóa đơn và hoàn lại tồn kho!" });
});

// ==================================================
// API TÀI KHOẢN ĐĂNG NHẬP & CHẤM CÔNG (chỉ chủ quán)
// ==================================================

const cleanText = (v, max) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

// Đăng xuất = check-out (đóng các ca đang mở và thu hồi token hiện tại)
app.post("/api/auth/logout", async (req, res) => {
  await withTx(async (db) => {
    await db.query(
      "UPDATE attendance SET check_out = NOW() WHERE user_id = $1 AND check_out IS NULL",
      [req.user.id],
    );
    await db.query(
      "UPDATE users SET token_version = token_version + 1 WHERE id = $1",
      [req.user.id],
    );
  });
  res.json({ message: "Đã đăng xuất" });
});

// Bảng chấm công (chỉ chủ quán). Lọc theo ?from=YYYY-MM-DD&to=YYYY-MM-DD&user_id=
app.get("/api/attendance", async (req, res) => {
  const where = [];
  const params = [];
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
  if (isDate(req.query.from)) {
    params.push(req.query.from);
    where.push(
      `(a.check_in AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= $${params.length}::date`,
    );
  }
  if (isDate(req.query.to)) {
    params.push(req.query.to);
    where.push(
      `(a.check_in AT TIME ZONE 'Asia/Ho_Chi_Minh')::date <= $${params.length}::date`,
    );
  }
  const uid = toId(req.query.user_id);
  if (uid) {
    params.push(uid);
    where.push(`a.user_id = $${params.length}`);
  }
  const r = await query(
    `SELECT a.id, a.user_id, u.username, u.name, a.check_in, a.check_out,
            (SELECT COUNT(*)::int FROM bill_edits e WHERE e.attendance_id = a.id) AS edit_count
       FROM attendance a JOIN users u ON u.id = a.user_id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY a.check_in DESC
      LIMIT 500`,
    params,
  );
  res.json(r.rows);
});

// Lịch sử sửa hóa đơn trong một ca làm (chỉ chủ quán)
app.get("/api/attendance/:id/edits", async (req, res) => {
  const id = toId(req.params.id);
  if (!id) throw new HttpError(400, "Mã ca làm không hợp lệ!");
  const r = await query(
    `SELECT id, bill_id, editor_name, edited_at, changes
       FROM bill_edits WHERE attendance_id = $1 ORDER BY edited_at`,
    [id],
  );
  res.json(r.rows);
});

const ROLES = ["admin", "staff"];

app.get("/api/users", async (req, res) => {
  const r = await query(
    "SELECT id, username, name, role FROM users ORDER BY id",
  );
  res.json(r.rows);
});

app.post("/api/users", async (req, res) => {
  const username = cleanText(req.body?.username, 50);
  const name = cleanText(req.body?.name, 100) || username;
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";
  const role = req.body?.role;
  if (!username) throw new HttpError(400, "Vui lòng nhập tên đăng nhập!");
  if (password.length < 6)
    throw new HttpError(400, "Mật khẩu phải có ít nhất 6 ký tự!");
  if (!ROLES.includes(role)) throw new HttpError(400, "Quyền không hợp lệ!");
  const dup = await query("SELECT 1 FROM users WHERE username = $1", [
    username,
  ]);
  if (dup.rowCount > 0) throw new HttpError(400, "Tên đăng nhập đã tồn tại!");
  const r = await query(
    "INSERT INTO users (username, password_hash, name, role) VALUES ($1,$2,$3,$4) RETURNING id, username, name, role",
    [username, hashPassword(password), name, role],
  );
  res.status(201).json(r.rows[0]);
});

app.put("/api/users/:id", async (req, res) => {
  const id = toId(req.params.id);
  const name = cleanText(req.body?.name, 100);
  const role = req.body?.role;
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";
  if (!id) throw new HttpError(400, "Mã tài khoản không hợp lệ!");
  if (!name) throw new HttpError(400, "Vui lòng nhập tên hiển thị!");
  if (!ROLES.includes(role)) throw new HttpError(400, "Quyền không hợp lệ!");
  if (password && password.length < 6)
    throw new HttpError(400, "Mật khẩu phải có ít nhất 6 ký tự!");

  await withTx(async (db) => {
    const cur = await db.query("SELECT * FROM users WHERE id = $1 FOR UPDATE", [
      id,
    ]);
    if (cur.rowCount === 0)
      throw new HttpError(404, "Không tìm thấy tài khoản!");
    if (cur.rows[0].role === "admin" && role !== "admin") {
      const n = await db.query(
        "SELECT COUNT(*)::int AS n FROM users WHERE role='admin'",
      );
      if (n.rows[0].n <= 1)
        throw new HttpError(400, "Phải còn ít nhất một chủ quán!");
    }
    const shouldRevoke =
      Boolean(password) || cur.rows[0].role !== role;
    await db.query(
      `UPDATE users
          SET name = $1,
              role = $2,
              token_version = token_version + $3
        WHERE id = $4`,
      [name, role, shouldRevoke ? 1 : 0, id],
    );
    if (password) {
      await db.query("UPDATE users SET password_hash=$1 WHERE id=$2", [
        hashPassword(password),
        id,
      ]);
    }
  });
  res.json({ message: "Đã cập nhật tài khoản" });
});

app.delete("/api/users/:id", async (req, res) => {
  const id = toId(req.params.id);
  if (!id) throw new HttpError(400, "Mã tài khoản không hợp lệ!");
  if (id === req.user.id)
    throw new HttpError(400, "Không thể xóa tài khoản đang đăng nhập!");
  const r = await query("DELETE FROM users WHERE id = $1", [id]);
  if (r.rowCount === 0) throw new HttpError(404, "Không tìm thấy tài khoản!");
  res.json({ message: "Đã xóa tài khoản" });
});

// ==================================================
// XỬ LÝ LỖI CHUNG
// ==================================================

// Express 5 tự chuyển lỗi của handler async vào đây
app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: "Lỗi máy chủ hoặc cơ sở dữ liệu!" });
});

// ==================================================
// KHỞI ĐỘNG SERVER
// ==================================================

(async () => {
  try {
    await initSchema();
    await seedAdmin();
    console.log("Đã kết nối PostgreSQL và khởi tạo bảng.");
  } catch (err) {
    console.error("Không kết nối được PostgreSQL:", err.message);
    console.error("Kiểm tra lại thông tin DB_* trong file backend/.env");
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Backend server đang chạy tại: http://localhost:${PORT}`);
  });
})();

process.on("SIGINT", async () => {
  await pool.end();
  process.exit(0);
});
