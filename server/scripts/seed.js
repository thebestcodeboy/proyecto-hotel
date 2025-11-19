import bcrypt from "bcryptjs";
import { sql, getPool } from "../db.js";

async function seed() {
  const pool = await getPool();

  // Roles
  await pool.request().query(`
    IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name='roles')
      CREATE TABLE roles(
        id INT IDENTITY PRIMARY KEY,
        nombre NVARCHAR(20) NOT NULL UNIQUE
      );
    IF NOT EXISTS (SELECT 1 FROM roles WHERE nombre='usuario')  INSERT INTO roles(nombre) VALUES ('usuario');
    IF NOT EXISTS (SELECT 1 FROM roles WHERE nombre='operador') INSERT INTO roles(nombre) VALUES ('operador');
    IF NOT EXISTS (SELECT 1 FROM roles WHERE nombre='admin')    INSERT INTO roles(nombre) VALUES ('admin');
  `);

  // Usuarios
  await pool.request().query(`
    IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name='usuarios')
      CREATE TABLE usuarios(
        id INT IDENTITY PRIMARY KEY,
        nombre NVARCHAR(80) NOT NULL,
        email NVARCHAR(120) NOT NULL UNIQUE,
        pass_hash NVARCHAR(200) NOT NULL,
        rol_id INT NOT NULL FOREIGN KEY REFERENCES roles(id),
        avatar NVARCHAR(255) NULL,
        creado_en DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
      );
  `);

  const findRol = async (nombre) => {
    const q = await pool.request().input("nombre", sql.NVarChar(20), nombre)
      .query("SELECT id FROM roles WHERE nombre=@nombre");
    return q.recordset[0].id;
  };

  const datos = [
    { nombre: "Usuario Demo",  email: "user@demo.com", pass: "1234", rol: "usuario"  },
    { nombre: "Operador Demo", email: "oper@demo.com", pass: "1234", rol: "operador" },
    { nombre: "Admin Demo",    email: "admin@demo.com", pass: "1234", rol: "admin"   },
  ];

  for (const u of datos) {
    const rol_id = await findRol(u.rol);
    const hash = await bcrypt.hash(u.pass, 10);
    await pool.request()
      .input("nombre", sql.NVarChar(80), u.nombre)
      .input("email",  sql.NVarChar(120), u.email)
      .input("hash",   sql.NVarChar(200), hash)
      .input("rol",    sql.Int, rol_id)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM usuarios WHERE email=@email)
          INSERT INTO usuarios(nombre,email,pass_hash,rol_id)
          VALUES (@nombre,@email,@hash,@rol);
      `);
  }

  console.log("✔ Usuarios sembrados (user/oper/admin @demo.com, pass: 1234).");
  process.exit(0);
}

seed().catch(e => { console.error("❌ Error seed:", e); process.exit(1); });
