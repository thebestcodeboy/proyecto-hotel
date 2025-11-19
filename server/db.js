// server/db.js
import sql from "mssql";
// 'dotenv/config' es cargado por index.js ANTES de que se importe este archivo.

const config = {
  // --- CORRECCIÓN AQUÍ ---
  // Ahora lee las variables de tu archivo .env
  server: process.env.SQL_SERVER,
  database: process.env.SQL_DATABASE,
  user: process.env.SQL_USER,         // <-- Le decimos que use HotelUser
  password: process.env.SQL_PASSWORD,   // <-- Le decimos que use 123456
  
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
    // LA LÍNEA 'trustedConnection: true' FUE ELIMINADA
  }
};

let _pool;
export async function getPool() {
  if (!_pool) {
    try {
      _pool = await sql.connect(config);
      // --- MENSAJE DE ÉXITO NUEVO ---
      console.log(`✅ Conectado a SQL Server (${process.env.SQL_SERVER}) como: ${process.env.SQL_USER}`);
    } catch (error) {
      console.error(`❌ Error de conexión a DB: ${error.message}`);
      throw error;
    }
  }
  return _pool;
}

export { sql };