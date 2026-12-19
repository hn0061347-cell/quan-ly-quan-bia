-- ==================================================
-- SCHEMA PostgreSQL - Quản lý quán bi-a Phước Lộc
-- Chạy file này trong pgAdmin (Query Tool) hoặc để server tự chạy khi khởi động.
-- An toàn khi chạy nhiều lần (IF NOT EXISTS).
-- ==================================================

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name          VARCHAR(100) NOT NULL,
  role          VARCHAR(10) NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  token_version INTEGER NOT NULL DEFAULT 0
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

-- Chấm công: mỗi lần nhân viên đăng nhập = 1 dòng check-in, đăng xuất = check-out
CREATE TABLE IF NOT EXISTS attendance (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  check_in   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  check_out  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS tables (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  hourly_rate INTEGER NOT NULL DEFAULT 60000 CHECK (hourly_rate >= 0),
  status      VARCHAR(20) NOT NULL DEFAULT 'available'
              CHECK (status IN ('available', 'occupied')),
  start_time  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS products (
  id          BIGSERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  category    VARCHAR(100) NOT NULL DEFAULT 'Khác',
  price       BIGINT NOT NULL CHECK (price >= 0),
  stock       INTEGER CHECK (stock IS NULL OR stock >= 0),
  track_stock BOOLEAN NOT NULL DEFAULT TRUE
);

-- Món đang gọi cho bàn đang mở. Lưu name/price tại thời điểm gọi.
CREATE TABLE IF NOT EXISTS table_items (
  id         BIGSERIAL PRIMARY KEY,
  table_id   INTEGER NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  product_id BIGINT  NOT NULL,
  name       VARCHAR(150) NOT NULL,
  price      BIGINT  NOT NULL,
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  UNIQUE (table_id, product_id)
);

CREATE TABLE IF NOT EXISTS inventory_logs (
  id           BIGSERIAL PRIMARY KEY,
  date         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  product_id   BIGINT NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  type         VARCHAR(10) NOT NULL CHECK (type IN ('import', 'export')),
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  note         TEXT
);

CREATE TABLE IF NOT EXISTS bills (
  id             BIGSERIAL PRIMARY KEY,
  table_name     VARCHAR(100) NOT NULL,
  hourly_rate    INTEGER,
  start_time     TIMESTAMPTZ NOT NULL,
  end_time       TIMESTAMPTZ NOT NULL,
  duration_hours NUMERIC(10, 2) NOT NULL DEFAULT 0,
  table_fee      BIGINT NOT NULL DEFAULT 0,
  items_total    BIGINT NOT NULL DEFAULT 0,
  total_amount   BIGINT NOT NULL DEFAULT 0,
  payment_method VARCHAR(20) NOT NULL DEFAULT 'cash'
);
ALTER TABLE bills ADD COLUMN IF NOT EXISTS hourly_rate INTEGER;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) NOT NULL DEFAULT 'cash';

-- Lịch sử sửa hóa đơn đã thanh toán, gắn với ca làm (attendance) của người sửa
CREATE TABLE IF NOT EXISTS bill_edits (
  id            BIGSERIAL PRIMARY KEY,
  bill_id       BIGINT NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  editor_name   VARCHAR(100) NOT NULL,
  attendance_id INTEGER REFERENCES attendance(id) ON DELETE SET NULL,
  edited_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  changes       JSONB NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS bill_items (
  id         BIGSERIAL PRIMARY KEY,
  bill_id    BIGINT NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  product_id BIGINT,
  name       VARCHAR(150) NOT NULL,
  price      BIGINT  NOT NULL,
  quantity   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS employees (
  id    SERIAL PRIMARY KEY,
  name  VARCHAR(100) NOT NULL,
  role  VARCHAR(100),
  phone VARCHAR(20),
  shift VARCHAR(50)
);

CREATE INDEX IF NOT EXISTS idx_bills_start_time  ON bills (start_time DESC);
CREATE INDEX IF NOT EXISTS idx_bills_end_time    ON bills (end_time DESC);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill   ON bill_items (bill_id);
CREATE INDEX IF NOT EXISTS idx_inv_logs_date     ON inventory_logs (date DESC);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);