const fs = require("fs");
const path = require("path");
const { Pool, types } = require("pg");

// BIGINT (oid 20) mặc định trả về string -> chuyển thành number để frontend
// so sánh id bằng === như trước. Giá trị tiền VND nằm trong giới hạn an toàn.
types.setTypeParser(20, (v) => parseInt(v, 10));

function buildPoolConfig() {
  const sslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");

  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    const sslmode = url.searchParams.get("sslmode");
    const isLocal =
      url.hostname === "localhost" || url.hostname === "127.0.0.1";
    const useSsl =
      process.env.DB_SSL === "true" ||
      (sslmode ? sslmode !== "disable" : !isLocal);

    // Xóa sslmode khỏi URL để tránh pg-connection-string ghi đè cấu hình ssl (nhất là Aiven CA)
    url.searchParams.delete("sslmode");

    return {
      connectionString: url.toString(),
      ssl: useSsl
        ? sslCa
          ? { ca: sslCa, rejectUnauthorized: true }
          : { rejectUnauthorized: false }
        : false,
    };
  }

  const useSsl = process.env.DB_SSL === "true";
  return {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "billiards",
    ...(useSsl
      ? {
          ssl: sslCa
            ? { ca: sslCa, rejectUnauthorized: true }
            : { rejectUnauthorized: false },
        }
      : {}),
  };
}

const pool = new Pool(buildPoolConfig());

const query = (text, params) => pool.query(text, params);

// Chạy nhiều câu lệnh trong 1 transaction. Tự ROLLBACK nếu có lỗi.
async function withTx(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function initSchema() {
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await pool.query(sql);
}

module.exports = { pool, query, withTx, initSchema };
