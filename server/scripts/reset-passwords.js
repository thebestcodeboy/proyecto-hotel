// server/scripts/reset-passwords.js
import bcrypt from "bcryptjs";
import { sql, getPool } from "../db.js";

async function run() {
  const pool = await getPool();

  const users = [
    { email: "user@demo.com",  pass: "1234" },
    { email: "oper@demo.com",  pass: "1234" },
    { email: "admin@demo.com", pass: "1234" },
  ];

  for (const u of users) {
    const hash = await bcrypt.hash(u.pass, 10);
    await pool.request()
      .input("email", sql.NVarChar(120), u.email)
      .input("hash",  sql.NVarChar(200), hash)
      .query(`
        UPDATE dbo.usuarios
        SET pass_hash = @hash
        WHERE email = @email
      `);
    console.log(`✔ Reset pass_hash -> ${u.email}`);
  }

  console.log("✅ Listo. Todos con pass = 1234.");
  process.exit(0);
}

run().catch(e => { console.error("❌ Error:", e); process.exit(1); });
