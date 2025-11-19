// --- ¡¡¡ESTA ES LA LÍNEA MÁS IMPORTANTE DEL PROYECTO!!! ---
import 'dotenv/config'; 
// --- FIN CORRECCIÓN ---

import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { sql, getPool } from "./db.js";
import { MercadoPagoConfig, Preference } from "mercadopago";

console.log('MP_ACCESS_TOKEN?', !!process.env.MP_ACCESS_TOKEN, 'PUBLIC_KEY?', process.env.VITE_MP_PUBLIC_KEY);

const app = express();

// ======================= MIDDLEWARE =======================
app.use((req, res, next) => {
  console.log("===> REQUEST:", req.method, req.url);
  next();
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const JWT_SECRET = process.env.JWT_SECRET || "super-secreto-cambialo";

// ======================= AUTH MIDDLEWARE =======================
function auth(...roles) {
  return (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(403).json({ error: "Falta token" });

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;

      if (roles.length && !roles.includes(req.user.rol)) {
        return res.status(403).json({ error: "Sin permiso" });
      }

      next();
    } catch (e) {
      return res.status(403).json({ error: "Token inválido" });
    }
  };
}

// ======================= RUTAS PÚBLICAS =======================

// Test de conexión
app.get("/api/test", async (_req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query("SELECT TOP 1 id, email FROM dbo.usuarios");
    res.json({ ok: true, sample: r.recordset[0] ?? null });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Generar hash (temporal)
app.get("/api/gethash", async (req, res) => {
  try {
    const hash = await bcrypt.hash("1234", 10);
    console.log("================================================================");
    console.log("¡HASH GENERADO!");
    console.log(hash);
    console.log("================================================================");
    res.send(`Hash generado. Revisá la consola de nodemon.`);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ======================= AUTH =======================
app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log(`🔐 Login intent: ${email}`);
    const pool = await getPool();

    const r = await pool
      .request()
      .input("email", sql.NVarChar(120), email)
      .query(`
        SELECT u.id, u.nombre, u.email, u.pass_hash, u.avatar AS avatar_url,
               r.nombre AS rol
        FROM dbo.usuarios u
        JOIN dbo.roles r ON r.id = u.rol_id
        WHERE u.email = @email
      `);

    const u = r.recordset[0];
    if (!u) {
      console.log(`❌ Usuario no encontrado: ${email}`);
      return res.status(400).json({ error: "Usuario/clave inválidos" });
    }

    const ok = await bcrypt.compare(password, u.pass_hash);
    if (!ok) {
      console.log(`❌ Contraseña incorrecta para: ${email}`);
      return res.status(400).json({ error: "Usuario/clave inválidos" });
    }

    console.log(`✅ Login exitoso para: ${email}`);

    const token = jwt.sign(
      { id: u.id, rol: u.rol, email: u.email },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      token,
      perfil: { 
        id: u.id,
        nombre: u.nombre,
        email: u.email,
        rol: u.rol,
        avatar_url: u.avatar_url
      },
    });
  } catch (e) {
    console.error(`💥 ERROR en login: ${e.message}`);
    res.status(500).json({ message: `Error interno: ${e.message}` });
  }
});

app.post("/auth/register", async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password) {
      return res.status(400).json({ error: "Nombre, email y clave son requeridos" });
    }
    if (password.length < 4) {
      return res.status(400).json({ error: "La clave debe tener al menos 4 caracteres" });
    }

    const pool = await getPool();

    const check = await pool.request()
      .input("email", sql.NVarChar(120), email)
      .query("SELECT id FROM dbo.usuarios WHERE email = @email");

    if (check.recordset.length > 0) {
      return res.status(400).json({ error: "El email ya está en uso" });
    }

    const pass_hash = await bcrypt.hash(password, 10);

    const rolQuery = await pool.request()
      .query("SELECT id FROM dbo.roles WHERE nombre = 'usuario'");
    
    if (!rolQuery.recordset[0]) {
      return res.status(500).json({ error: "Configuración de roles inválida" });
    }
    const rol_id = rolQuery.recordset[0].id;

    await pool.request()
      .input("nombre", sql.NVarChar(100), nombre)
      .input("email", sql.NVarChar(120), email)
      .input("pass_hash", sql.NVarChar(sql.MAX), pass_hash)
      .input("rol_id", sql.Int, rol_id)
      .query(`
        INSERT INTO dbo.usuarios (nombre, email, pass_hash, rol_id, avatar)
        VALUES (@nombre, @email, @pass_hash, @rol_id, NULL)
      `);

    res.status(201).json({ ok: true, message: "Usuario creado exitosamente" });

  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/me", auth(), async (req, res) => {
  try {
    const pool = await getPool();

    const r = await pool.request()
      .input("id", sql.Int, req.user.id)
      .query(`
        SELECT 
          u.id, u.nombre, u.email, u.avatar AS avatar_url,
          r.nombre AS rol
        FROM dbo.usuarios u
        JOIN dbo.roles r ON r.id = u.rol_id
        WHERE u.id = @id
      `);

    if (!r.recordset[0]) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.json(r.recordset[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ======================= HABITACIONES =======================
app.get("/rooms", async (_req, res) => {
  try {
    const pool = await getPool();
    const rooms = await pool.request()
      .query(`SELECT * FROM dbo.habitaciones WHERE estado <> 'cerrada'`);
    const imgs = await pool.request()
      .query(`SELECT hab_id, url FROM dbo.hab_imagenes`);

    const mapImgs = imgs.recordset.reduce((acc, x) => {
      (acc[x.hab_id] ||= []).push(x.url);
      return acc;
    }, {});
    
    const data = rooms.recordset.map(r => ({ ...r, imagenes: mapImgs[r.id] || [] }));
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/rooms/:slug", async (req, res) => {
  try {
    const pool = await getPool();
    const room = await pool.request()
      .input("slug", sql.VarChar(50), req.params.slug)
      .query(`
        SELECT * FROM dbo.habitaciones 
        WHERE slug=@slug AND estado <> 'cerrada'
      `);
      
    if (!room.recordset[0]) {
      return res.status(404).json({ error: "No existe o no está disponible" });
    }
    
    const id = room.recordset[0].id;
    const imgs = await pool.request()
      .input("id", sql.Int, id)
      .query(`SELECT url FROM dbo.hab_imagenes WHERE hab_id=@id`);
      
    res.json({ ...room.recordset[0], imagenes: imgs.recordset.map(x => x.url) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/rooms/:roomId/disponibilidad", async (req, res) => {
  try {
    const { roomId } = req.params;
    const { mes, anio } = req.query;

    if (!mes || !anio) {
      return res.status(400).json({ error: "Parámetros 'mes' y 'anio' son requeridos." });
    }

    const pool = await getPool();

    const h = await pool.request()
      .input("slug", sql.VarChar(50), roomId)
      .query(`SELECT id FROM dbo.habitaciones WHERE slug=@slug`);
      
    if (!h.recordset[0]) {
      return res.status(404).json({ error: "Habitación no encontrada" });
    }
    
    const hab_id = h.recordset[0].id;
    
    const r = await pool.request()
      .input("hab_id", sql.Int, hab_id)
      .query(`
        SELECT checkin, checkout FROM dbo.reservas
        WHERE hab_id = @hab_id AND estado IN ('reservada', 'pagada')
      `);

    const fechasOcupadas = [];
    r.recordset.forEach(reserva => {
      let diaActual = new Date(reserva.checkin);
      const diaCheckout = new Date(reserva.checkout);
      
      while (diaActual < diaCheckout) {
        fechasOcupadas.push(diaActual.toISOString().split('T')[0]);
        diaActual.setDate(diaActual.getDate() + 1);
      }
    });
    
    res.json(fechasOcupadas);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ======================= CONSULTAS =======================
app.post("/contacto", async (req, res) => {
  try {
    const { nombre, email, asunto, mensaje } = req.body; 
    if (!nombre || !email || !asunto || !mensaje) {
      return res.status(400).json({ error: "Todos los campos son requeridos" });
    }

    const pool = await getPool();

    const consultaResult = await pool.request()
      .input("nombre", sql.NVarChar(100), nombre)
      .input("email", sql.NVarChar(100), email)
      .input("asunto", sql.NVarChar(255), asunto)
      .query(`
        INSERT INTO dbo.consultas (nombre, email, asunto, estado, creado_en, last_update)
        OUTPUT INSERTED.id AS newId
        VALUES (@nombre, @email, @asunto, 'abierta', SYSUTCDATETIME(), SYSUTCDATETIME())
      `);
    
    const consultaId = consultaResult.recordset[0].newId;

    await pool.request()
      .input("consulta_id", sql.Int, consultaId)
      .input("contenido", sql.NVarChar(sql.MAX), mensaje)
      .query(`
        INSERT INTO dbo.mensajes (consulta_id, contenido, fecha)
        VALUES (@consulta_id, @contenido, SYSUTCDATETIME())
      `);

    res.json({ ok: true, message: "Mensaje enviado", consultaId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/consultas/mias", auth("usuario", "admin"), async (req, res) => {
  try {
    const email = req.user.email;
    
    const pool = await getPool();
    const result = await pool.request()
      .input("email", sql.VarChar(100), email)
      .query(`
        SELECT
          c.id,
          c.nombre,
          c.email,
          c.asunto,
          c.estado,
          c.creado_en,
          c.last_update,
          (
            SELECT TOP 1 m.contenido
            FROM dbo.mensajes m
            WHERE m.consulta_id = c.id
            ORDER BY m.fecha DESC
          ) AS ultimo_mensaje
        FROM dbo.consultas c
        WHERE c.email = @email
        ORDER BY c.last_update DESC
      `);

    res.json(result.recordset);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/consultas/:id/mensajes", auth("usuario", "operador", "admin"), async (req, res) => {
  try {
    const consultaId = Number(req.params.id);
    if (!consultaId) return res.status(400).json({ error: "ID inválido" });

    const pool = await getPool();

    const consultaResult = await pool.request()
      .input("id", sql.Int, consultaId)
      .query(`
        SELECT id, nombre, email, asunto, estado, creado_en, last_update
        FROM dbo.consultas
        WHERE id = @id
      `);

    if (consultaResult.recordset.length === 0) {
      return res.status(404).json({ error: "Consulta no encontrada" });
    }

    const consulta = consultaResult.recordset[0];

    // Verificar permisos para usuarios
    if (req.user.rol === "usuario" && consulta.email.toLowerCase() !== req.user.email.toLowerCase()) {
      return res.status(403).json({ error: "No tienes permiso para ver esta consulta" });
    }

    const mensajesResult = await pool.request()
      .input("id", sql.Int, consultaId)
      .query(`
        SELECT 
          id,
          consulta_id,
          user_id,
          operador_id,
          contenido,
          fecha,
          CASE 
            WHEN user_id IS NOT NULL THEN 'usuario'
            WHEN operador_id IS NOT NULL THEN 'operador'
            ELSE 'desconocido'
          END AS remitente_tipo
        FROM dbo.mensajes
        WHERE consulta_id = @id
        ORDER BY fecha ASC
      `);

    res.json({
      consulta,
      mensajes: mensajesResult.recordset
    });
  } catch (e) {
    console.error("ERROR GET mensajes:", e);
    res.status(500).json({ error: "Error interno en mensajes." });
  }
});

app.get("/consultas", auth("operador", "admin"), async (req, res) => {
  try {
    const pool = await getPool();

    const r = await pool.request().query(`
      SELECT
        c.id,
        c.nombre,
        c.email,
        c.asunto,
        c.estado,
        c.creado_en,
        c.last_update,
        (
          SELECT TOP 1 m.contenido
          FROM dbo.mensajes m
          WHERE m.consulta_id = c.id
          ORDER BY m.fecha DESC
        ) AS ultimo_mensaje
      FROM dbo.consultas c
      ORDER BY c.last_update DESC
    `);

    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/consultas/:id/mensajes", auth("usuario", "operador", "admin"), async (req, res) => {
  try {
    const consulta_id = Number(req.params.id);
    const { contenido } = req.body;

    if (!contenido || !contenido.trim()) {
      return res.status(400).json({ error: "Mensaje vacío." });
    }

    const pool = await getPool();

    const rConsulta = await pool.request()
      .input("id", sql.Int, consulta_id)
      .query("SELECT * FROM dbo.consultas WHERE id = @id");

    if (rConsulta.recordset.length === 0) {
      return res.status(404).json({ error: "Consulta no encontrada." });
    }

    const c = rConsulta.recordset[0];

    // Validación de permisos
    if (req.user.rol === "usuario" && c.email.toLowerCase() !== req.user.email.toLowerCase()) {
      return res.status(403).json({ error: "No puedes responder esta consulta." });
    }

    const user_id = req.user.rol === "usuario" ? req.user.id : null;
    const operador_id = req.user.rol !== "usuario" ? req.user.id : null;

    await pool.request()
      .input("consulta_id", sql.Int, consulta_id)
      .input("user_id", sql.Int, user_id)
      .input("operador_id", sql.Int, operador_id)
      .input("contenido", sql.NVarChar(sql.MAX), contenido.trim())
      .query(`
        INSERT INTO dbo.mensajes (consulta_id, user_id, operador_id, contenido, fecha)
        VALUES (@consulta_id, @user_id, @operador_id, @contenido, SYSDATETIME())
      `);

    await pool.request()
      .input("consulta_id", sql.Int, consulta_id)
      .query(`
        UPDATE dbo.consultas
        SET last_update = SYSDATETIME()
        WHERE id = @consulta_id
      `);

    res.json({ ok: true });
  } catch (e) {
    console.error("ERROR POST mensajes:", e);
    res.status(500).json({ error: "Error interno." });
  }
});

app.patch("/consultas/:id/estado", auth("operador", "admin"), async (req, res) => {
  try {
    const consultaId = req.params.id;
    const { estado } = req.body; 

    if (!['abierta', 'respondida', 'cerrada'].includes(estado)) {
      return res.status(400).json({ error: "Estado inválido." });
    }

    const pool = await getPool();
    await pool.request()
      .input("id", sql.Int, consultaId)
      .input("estado", sql.NVarChar(20), estado)
      .query(`
        UPDATE dbo.consultas
        SET estado = @estado, last_update = SYSUTCDATETIME()
        WHERE id = @id
      `);

    res.json({ ok: true, message: `Consulta actualizada a: ${estado}` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ======================= RESERVAS =======================
app.post("/reservas", auth("usuario", "operador", "admin"), async (req, res) => {
  try {
    const { hab_slug, checkin, checkout, huespedes, noches, total } = req.body;
    const pool = await getPool();
    
    const h = await pool.request()
      .input("slug", sql.VarChar(50), hab_slug)
      .query(`SELECT id FROM dbo.habitaciones WHERE slug=@slug`);
      
    if (!h.recordset[0]) {
      return res.status(400).json({ error: "Habitación inválida" });
    }
    
    const hab_id = h.recordset[0].id;

    // Validaciones de fechas
    const checkinDate = new Date(checkin + 'T00:00:00');
    const checkoutDate = new Date(checkout + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(checkinDate.getTime()) || isNaN(checkoutDate.getTime())) {
      return res.status(400).json({ error: "Fechas de checkin/checkout inválidas." });
    }

    if (checkinDate < today) {
      return res.status(400).json({ error: "La fecha de check-in no puede ser anterior a hoy." });
    }

    if (checkoutDate <= checkinDate) {
      return res.status(400).json({ error: "La fecha de check-out debe ser posterior a la fecha de check-in." });
    }
    
    const diffTime = Math.abs(checkoutDate - checkinDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays !== noches) {
      return res.status(400).json({ error: "El número de noches no coincide con las fechas seleccionadas." });
    }

    const overlappingReservations = await pool.request()
      .input("hab_id", sql.Int, hab_id)
      .input("checkin", sql.Date, checkinDate)
      .input("checkout", sql.Date, checkoutDate)
      .query(`
        SELECT id FROM dbo.reservas
        WHERE hab_id = @hab_id
        AND estado IN ('reservada', 'pagada')
        AND (checkin < @checkout AND checkout > @checkin)
      `);

    if (overlappingReservations.recordset.length > 0) {
      return res.status(409).json({ error: "Fechas no disponibles. Ya existe una reserva para este período." });
    }

    const q = await pool.request()
      .input("hab_id", sql.Int, hab_id)
      .input("user_id", sql.Int, req.user.id)
      .input("checkin", sql.Date, checkin)
      .input("checkout", sql.Date, checkout)
      .input("huespedes", sql.Int, huespedes)
      .input("noches", sql.Int, noches)
      .input("total", sql.Int, total)
      .query(`
        INSERT INTO dbo.reservas (hab_id,user_id,checkin,checkout,huespedes,noches,total,estado,pagado,creado_en)
        OUTPUT INSERTED.id AS newId
        VALUES (@hab_id,@user_id,@checkin,@checkout,@huespedes,@noches,@total,'reservada',0,SYSUTCDATETIME())
      `);

    res.json({ ok: true, id: q.recordset[0].newId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/reservas", auth("operador", "admin"), async (_req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT r.*, u.nombre AS user_nombre, h.titulo AS hab_titulo, h.slug AS hab_slug
      FROM dbo.reservas r
      JOIN dbo.usuarios u ON u.id = r.user_id
      JOIN dbo.habitaciones h ON h.id = r.hab_id
      ORDER BY r.creado_en DESC
    `);
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.patch("/reservas/:id", auth("operador", "admin"), async (req, res) => {
  try {
    const { estado, pagado } = req.body;
    const pool = await getPool();
    
    await pool.request()
      .input("id", sql.Int, req.params.id)
      .input("estado", sql.VarChar(20), estado)
      .input("pagado", sql.Bit, pagado)
      .query(`
        UPDATE dbo.reservas
        SET 
          estado = COALESCE(@estado, estado),
          pagado = COALESCE(@pagado, pagado)
        WHERE id=@id
      `);
      
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ======================= ADMIN HABITACIONES =======================
app.get("/admin/habitaciones", auth("admin"), async (_req, res) => {
  try {
    const pool = await getPool();

    const r = await pool.request().query(`
      SELECT 
        h.id, h.slug, h.titulo, h.camas, h.capacidad,
        h.precio, h.estado, h.descripcion,
        img.url AS imagen
      FROM dbo.habitaciones h
      OUTER APPLY (
          SELECT TOP 1 url 
          FROM dbo.hab_imagenes 
          WHERE hab_id = h.id
          ORDER BY id
      ) img
      ORDER BY h.id;
    `);

    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/habitacion/:id", auth("admin"), async (req, res) => {
  try {
    const pool = await getPool();
    const room = await pool.request()
      .input("id", sql.Int, req.params.id)
      .query(`SELECT * FROM dbo.habitaciones WHERE id=@id`);
    
    if (!room.recordset[0]) {
      return res.status(404).json({ error: "No existe" });
    }
    
    res.json(room.recordset[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/habitaciones", auth("admin"), async (req, res) => {
  console.log("RECIBIDA PETICIÓN POST /habitaciones:", req.body);

  try {
    const { titulo, descripcion, precio, capacidad, camas } = req.body;

    const camasVal = String(camas).trim();
    const slug = titulo.toLowerCase().replace(/ /g, '-').replace(/[^a-z0-9-]/g, '');

    const pool = await getPool();
    await pool.request()
      .input("titulo", sql.NVarChar(100), titulo)
      .input("slug", sql.VarChar(50), slug)
      .input("descripcion", sql.NVarChar(sql.MAX), descripcion)
      .input("precio", sql.Int, Number(precio))
      .input("capacidad", sql.Int, Number(capacidad))
      .input("camas", sql.NVarChar(50), camasVal)
      .query(`
        INSERT INTO dbo.habitaciones (titulo, slug, descripcion, precio, capacidad, camas, estado)
        VALUES (@titulo, @slug, @descripcion, @precio, @capacidad, @camas, 'disponible')
      `);

    res.status(201).json({ ok: true, message: "Habitación creada" });

  } catch (e) {
    console.error("ERROR /habitaciones:", e.message);
    res.status(500).json({ error: e.message });
  }
});

app.put("/habitaciones/:id", auth("admin"), async (req, res) => {
  try {
    const { titulo, descripcion, precio, capacidad, camas, estado } = req.body;
    const slug = titulo.toLowerCase().replace(/ /g, '-').replace(/[^a-z0-9-]/g, '');

    const pool = await getPool();
    await pool.request()
      .input("id", sql.Int, req.params.id)
      .input("titulo", sql.NVarChar(100), titulo)
      .input("slug", sql.VarChar(50), slug)
      .input("descripcion", sql.NVarChar(sql.MAX), descripcion)
      .input("precio", sql.Int, precio)
      .input("capacidad", sql.Int, capacidad)
      .input("camas", sql.NVarChar(sql.MAX), camas)

      .input("estado", sql.VarChar(20), estado)
      .query(`
        UPDATE dbo.habitaciones
        SET titulo = @titulo, slug = @slug, descripcion = @descripcion, 
              precio = @precio, capacidad = @capacidad, camas = @camas, estado = @estado
        WHERE id=@id
      `);
      
    res.json({ ok: true, message: "Habitación actualizada" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete("/habitaciones/:id", auth("admin"), async (req, res) => {
  try {
    const pool = await getPool();
    await pool.request()
      .input("id", sql.Int, req.params.id)
      .query("DELETE FROM dbo.habitaciones WHERE id=@id");
    
    res.json({ ok: true, message: "Habitación eliminada" });
  } catch (e) {
    res.status(500).json({ error: "No se pudo eliminar la habitación. Verifique que no tenga reservas activas." });
  }
});

// ======================= ADMIN OPERADORES =======================
app.get("/admin/operadores", auth("admin"), async (_req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT u.id, u.nombre, u.email, u.avatar AS avatar_url,
             r.nombre AS rol
      FROM dbo.usuarios u
      JOIN dbo.roles r ON r.id = u.rol_id
      WHERE r.nombre = 'operador'
      ORDER BY u.id;
    `);
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/admin/operadores", auth("admin"), async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password || password.length < 4) {
      return res.status(400).json({ error: "Datos incompletos o clave muy corta (mín. 4)" });
    }

    const pool = await getPool();
    
    const check = await pool.request()
      .input("email", sql.NVarChar(120), email)
      .query("SELECT id FROM dbo.usuarios WHERE email = @email");
      
    if (check.recordset.length > 0) {
      return res.status(400).json({ error: "El email ya está en uso" });
    }

    const pass_hash = await bcrypt.hash(password, 10);

    const rolQuery = await pool.request()
      .query("SELECT id FROM dbo.roles WHERE nombre = 'operador'");
      
    if (!rolQuery.recordset[0]) {
      return res.status(500).json({ error: "Error: No se encontró el rol 'operador'." });
    }
    
    const rol_id = rolQuery.recordset[0].id;

    await pool.request()
      .input("nombre", sql.NVarChar(100), nombre)
      .input("email", sql.NVarChar(120), email)
      .input("pass_hash", sql.NVarChar(sql.MAX), pass_hash)
      .input("rol_id", sql.Int, rol_id)
      .query(`
        INSERT INTO dbo.usuarios (nombre, email, pass_hash, rol_id, avatar)
        VALUES (@nombre, @email, @pass_hash, @rol_id, NULL)
      `);

    res.status(201).json({ ok: true, message: "Operador creado" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put("/admin/operadores/:id", auth("admin"), async (req, res) => {
  try {
    const { nombre, email } = req.body;
    if (!nombre || !email) {
      return res.status(400).json({ error: "Nombre y email son requeridos" });
    }

    const pool = await getPool();
    await pool.request()
      .input("id", sql.Int, req.params.id)
      .input("nombre", sql.NVarChar(100), nombre)
      .input("email", sql.NVarChar(120), email)
      .query(`
        UPDATE dbo.usuarios
        SET nombre = @nombre, email = @email
        WHERE id = @id
      `);
      
    res.json({ ok: true, message: "Operador actualizado" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete("/admin/operadores/:id", auth("admin"), async (req, res) => {
  try {
    if (req.user.id == req.params.id) {
      return res.status(400).json({ error: "No puedes eliminarte a ti mismo." });
    }

    const pool = await getPool();
    await pool.request()
      .input("id", sql.Int, req.params.id)
      .query("DELETE FROM dbo.usuarios WHERE id = @id");
    
    res.json({ ok: true, message: "Operador eliminado" });
  } catch (e) {
    res.status(500).json({ error: "No se pudo eliminar el operador. Verifique que no tenga reservas asociadas." });
  }
});

// ======================= OPERADOR VISTAS =======================
app.get("/operador/habitaciones", auth("operador", "admin"), async (_req, res) => {
  try {
    const pool = await getPool();

    const rooms = await pool.request().query(`
      SELECT id, slug, titulo, camas, capacidad, precio, estado, descripcion
      FROM dbo.habitaciones
      ORDER BY id
    `);

    const imgs = await pool.request().query(`
      SELECT hab_id, url
      FROM dbo.hab_imagenes
    `);

    const mapImgs = imgs.recordset.reduce((acc, x) => {
      (acc[x.hab_id] ||= []).push(x.url);
      return acc;
    }, {});

    const data = rooms.recordset.map(r => ({
      ...r,
      imagenes: mapImgs[r.id] || []
    }));

    res.json(data);
  } catch (e) {
    console.error("ERROR GET /operador/habitaciones:", e);
    res.status(500).json({ error: e.message });
  }
});

app.get("/operador/consultas", auth("operador", "admin"), async (req, res) => {
  try {
    const pool = await getPool();

    const result = await pool.request().query(`
      SELECT 
        c.id,
        c.nombre,
        c.email,
        c.asunto,
        c.estado,
        c.creado_en,
        c.last_update,
        (
          SELECT TOP 1 m.contenido
          FROM dbo.mensajes m
          WHERE m.consulta_id = c.id
          ORDER BY m.fecha DESC
        ) AS ultimo_mensaje
      FROM dbo.consultas c
      ORDER BY c.last_update DESC
    `);

    res.json(result.recordset);
  } catch (e) {
    console.error("ERROR GET /operador/consultas:", e);
    res.status(500).json({ error: "Error interno del servidor." });
  }
});

// ======================= PAGO MERCADO PAGO =======================
const BASE_URL_API = process.env.BASE_URL_API || "http://localhost:4321";
const BASE_URL_FRONT = process.env.BASE_URL_FRONT || "http://localhost:5173";

const mpClient = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN || "",
});

app.post("/pago/checkout", auth("usuario", "operador", "admin"), async (req, res) => {
  try {
    const { reservaId, simulate, nombre, dni } = req.body;
    const pool = await getPool();

    const q = await pool.request()
      .input("id", sql.Int, reservaId)
      .query(`
        SELECT r.id, r.total, r.noches, r.checkin, r.checkout, u.email, u.nombre as user_nombre,
               h.titulo, h.slug
        FROM dbo.reservas r
        JOIN dbo.usuarios u ON u.id = r.user_id
        JOIN dbo.habitaciones h ON h.id = r.hab_id
        WHERE r.id=@id
      `);

    const R = q.recordset[0];
    if (!R) return res.status(404).json({ error: "Reserva no encontrada" });

    const sinToken = !process.env.MP_ACCESS_TOKEN;
    if (simulate === true || sinToken) {
      const url = `${BASE_URL_API}/pago/simular?rid=${R.id}`;
      return res.json({ init_point: url, simulated: true });
    }

    const pref = {
      items: [{
        title: `Reserva ${R.titulo} (${R.noches} noche/s)`,
        quantity: 1,
        currency_id: "ARS",
        unit_price: Number(R.total),
      }],
      payer: {
        email: R.email,
        name: nombre || R.user_nombre || "Huésped",
        identification: dni ? { type: "DNI", number: String(dni) } : undefined,
      },
      back_urls: {
        success: `${BASE_URL_API}/pago/retorno?rid=${R.id}`,
        pending: `${BASE_URL_API}/pago/retorno?rid=${R.id}`,
        failure: `${BASE_URL_API}/pago/retorno?rid=${R.id}`,
      },
      auto_return: "approved",
    };

    const preference = new Preference(mpClient);
    const mpRes = await preference.create({ body: pref });

    return res.json({
      init_point: mpRes.init_point || mpRes.sandbox_init_point,
      simulated: false
    });
  } catch (e) {
    console.error("MP ERROR:", e?.response?.data || e?.message || e);
    res.status(500).json({ error: e?.response?.data || e?.message || "Error al crear el pago" });
  }
});

app.get("/pago/retorno", async (req, res) => {
  try {
    const { rid, status } = req.query;
    if (rid && status === "approved") {
      const pool = await getPool();
      await pool.request()
        .input("id", sql.Int, rid)
        .query(`
          UPDATE dbo.reservas
          SET pagado = 1, estado = 'pagada'
          WHERE id=@id
        `);
    }
    const url = `${BASE_URL_FRONT}/gracias?rid=${encodeURIComponent(rid||"")}&status=${encodeURIComponent(status||"")}`;
    res.redirect(url);
  } catch (e) {
    res.status(500).send(e.message);
  }
});

app.get("/pago/simular", async (req, res) => {
  const rid = Number(req.query.rid || 0);
  if (!rid) return res.status(400).send("rid requerido");

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(`
    <html>
    <head>
      <title>Pasarela de Pago - Salta</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
          display: grid; place-items: center; 
          min-height: 100vh; 
          padding: 24px; 
          background: linear-gradient(135deg, #8B4513 0%, #D2691E 50%, #F4A460 100%);
          background-attachment: fixed;
        }
        .card { 
          width: 100%; 
          max-width: 420px; 
          padding: 32px; 
          background: rgba(255, 255, 255, 0.95); 
          border-radius: 16px; 
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }
        .header {
          text-align: center;
          margin-bottom: 24px;
          border-bottom: 2px solid #8B4513;
          padding-bottom: 16px;
        }
        .header h2 { 
          color: #8B4513;
          font-size: 24px;
          margin-bottom: 8px;
        }
        .header p {
          color: #666;
          font-size: 14px;
        }
        .salta-badge {
          background: #8B4513;
          color: white;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          display: inline-block;
          margin-top: 8px;
        }
        .form-group {
          margin-bottom: 20px;
        }
        label { 
          display: block; 
          margin-bottom: 8px; 
          font-weight: 600; 
          font-size: 14px; 
          color: #333;
        }
        input { 
          width: 100%; 
          padding: 12px; 
          border: 2px solid #ddd; 
          border-radius: 8px; 
          font-size: 14px;
          transition: all 0.3s ease;
        }
        input:focus {
          outline: none;
          border-color: #8B4513;
          box-shadow: 0 0 0 3px rgba(139, 69, 19, 0.1);
        }
        .input-error {
          border-color: #dc3545;
        }
        .error-message {
          color: #dc3545;
          font-size: 12px;
          margin-top: 4px;
          display: none;
        }
        .row { 
          display: flex; 
          gap: 12px; 
        }
        .row > div { 
          flex: 1; 
        }
        button { 
          width: 100%; 
          padding: 14px 16px; 
          background: linear-gradient(135deg, #8B4513, #A0522D);
          color: white; 
          border: none; 
          border-radius: 8px; 
          font-size: 16px; 
          font-weight: bold; 
          cursor: pointer; 
          margin-top: 24px;
          transition: all 0.3s ease;
          text-transform: uppercase;
          letter-spacing: 0.5px;
         }
         button:hover { 
          background: linear-gradient(135deg, #A0522D, #8B4513);
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(139, 69, 19, 0.3);
         }
         button:disabled {
          background: #ccc;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
         }
         .security-notice {
          text-align: center;
          margin-top: 16px;
          font-size: 12px;
          color: #666;
         }
         .security-notice i {
          color: #28a745;
          margin-right: 4px;
         }
       </style>
     </head>
     <body>
       <div class="card">
         <div class="header">
           <h2>💳 Pasarela de Pago</h2>
           <p>Complete los datos de su tarjeta</p>
           <div class="salta-badge">Salta - Argentina</div>
         </div>
         
         <form id="paymentForm" method="POST" action="/pago/simular/pagar">
           <input type="hidden" name="rid" value="${rid}" />

           <div class="form-group">
             <label for="name">Nombre y Apellido</label>
             <input type="text" id="name" name="name" placeholder="Como figura en la tarjeta" required 
                    pattern="[A-Za-záéíóúÁÉÍÓÚñÑ\s]{3,}" 
                    title="Solo letras y espacios (mínimo 3 caracteres)" />
             <div class="error-message" id="nameError">Solo se permiten letras y espacios (mínimo 3 caracteres)</div>
           </div>
           
           <div class="form-group">
             <label for="dni">DNI</label>
             <input type="text" id="dni" name="dni" placeholder="12.345.678" required 
                    pattern="[0-9]{7,8}" 
                    title="DNI debe tener 7 u 8 dígitos" />
             <div class="error-message" id="dniError">DNI debe tener 7 u 8 dígitos</div>
           </div>

           <div class="form-group">
             <label for="cc">Número de Tarjeta</label>
             <input type="text" id="cc" name="cc" placeholder="0000 0000 0000 0000" required 
                    pattern="[0-9\s]{16,19}" 
                    title="Número de tarjeta inválido" />
             <div class="error-message" id="ccError">Número de tarjeta inválido (16 dígitos)</div>
           </div>

           <div class="row">
             <div class="form-group">
               <label for="exp">Vencimiento (MM/AA)</label>
               <input type="text" id="exp" name="exp" placeholder="MM/AA" required 
                      pattern="(0[1-9]|1[0-2])/[0-9]{2}" 
                      title="Formato: MM/AA (ej: 12/25)" />
               <div class="error-message" id="expError">Formato: MM/AA (ej: 12/25)</div>
             </div>
             <div class="form-group">
               <label for="cvc">CVC</label>
               <input type="text" id="cvc" name="cvc" placeholder="123" required 
                      pattern="[0-9]{3,4}" 
                      title="CVC debe tener 3 o 4 dígitos" />
               <div class="error-message" id="cvcError">CVC debe tener 3 o 4 dígitos</div>
             </div>
           </div>

           <button type="submit" id="submitBtn">Pagar Ahora</button>
            
           <div class="security-notice">
             <i>🔒</i> Pago seguro - Tus datos están protegidos
           </div>
         </form>
       </div>

       <script>
         const form = document.getElementById('paymentForm');
         const submitBtn = document.getElementById('submitBtn');

         function validateField(input, errorId) {
           const errorElement = document.getElementById(errorId);
           const isValid = input.checkValidity();
           
           if (!isValid && input.value) {
             input.classList.add('input-error');
             errorElement.style.display = 'block';
           } else {
             input.classList.remove('input-error');
             errorElement.style.display = 'none';
           }
           
           return isValid;
         }

         // Validación en tiempo real
         document.getElementById('name').addEventListener('input', function() {
           this.value = this.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
           validateField(this, 'nameError');
         });

         document.getElementById('dni').addEventListener('input', function() {
           this.value = this.value.replace(/\D/g, '');
           validateField(this, 'dniError');
         });

         document.getElementById('cc').addEventListener('input', function() {
           this.value = this.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ').trim();
           validateField(this, 'ccError');
         });

         document.getElementById('exp').addEventListener('input', function() {
           this.value = this.value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '$1/$2');
           validateField(this, 'expError');
         });

         document.getElementById('cvc').addEventListener('input', function() {
           this.value = this.value.replace(/\D/g, '');
           validateField(this, 'cvcError');
         });

         // Validación al enviar
         form.addEventListener('submit', function(e) {
           const fields = [
             { input: document.getElementById('name'), error: 'nameError' },
             { input: document.getElementById('dni'), error: 'dniError' },
             { input: document.getElementById('cc'), error: 'ccError' },
             { input: document.getElementById('exp'), error: 'expError' },
             { input: document.getElementById('cvc'), error: 'cvcError' }
           ];

           let allValid = true;
         
           fields.forEach(({ input, error }) => {
             if (!validateField(input, error)) {
               allValid = false;
             }
           });

           if (!allValid) {
             e.preventDefault();
             submitBtn.disabled = false;
             alert('Por favor, complete todos los campos correctamente.');
           } else {
             submitBtn.disabled = true;
             submitBtn.textContent = 'Procesando pago...';
           }
         });
       </script>
     </body>
   </html>
  `);
});

app.post("/pago/simular/pagar", async (req, res) => {
  try {
    const rid = Number(req.body.rid || 0);
    const nombre = req.body.name || 'Huésped';
    const dni = req.body.dni || null;

    if (!rid) return res.status(400).send("rid requerido");

    const pool = await getPool();
    await pool.request()
      .input("id", sql.Int, rid)
      .input("nombre", sql.NVarChar(100), nombre)
      .input("dni", sql.VarChar(20), dni)
      .query(`
        UPDATE dbo.reservas 
        SET 
          pagado = 1, 
          estado = 'pagada',
          huesped_nombre = @nombre,
          huesped_dni = @dni
        WHERE id = @id
      `);

    const url = `${BASE_URL_FRONT}/gracias?rid=${rid}&status=approved&sim=1`;
    res.redirect(url);
  } catch (e) {
    res.status(500).send(e.message);
  }
});

// ======================= DEBUG =======================
app.get("/api/debug/users", async (_req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT TOP 5 id, email, LEN(pass_hash) AS len_hash
      FROM dbo.usuarios ORDER BY id
    `);
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ======================= SERVER START =======================
const PORT = 4321;
app.listen(PORT, () => console.log(`✅ API en http://localhost:${PORT}`));