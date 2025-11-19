import sql from "mssql";

const config = {
  server: "localhost",
  database: "HotelDB_Nueva",
  options: {
    trustedConnection: true,
    trustServerCertificate: true,
    encrypt: false
  }
};

async function test() {
  try {
    console.log("🔌 Probando conexión...");
    const pool = await sql.connect(config);
    console.log("✅ CONEXIÓN EXITOSA!");
    
    const result = await pool.request().query("SELECT email, nombre FROM usuarios");
    console.log("📊 Usuarios:", result.recordset);
    
    await pool.close();
  } catch (error) {
    console.error("❌ ERROR:", error.message);
  }
}

test();