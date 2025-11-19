import { getDB } from './db-sqlite.js';
import db from './db-simple.js';

// Tu código de creación de tablas...
async function setup() {
  const db = await getDB();
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT UNIQUE NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      pass_hash TEXT NOT NULL,
      rol_id INTEGER NOT NULL,
      avatar_url TEXT,
      FOREIGN KEY (rol_id) REFERENCES roles(id)
    );
    
    INSERT OR IGNORE INTO roles (id, nombre) VALUES 
      (1, 'usuario'), (2, 'operador'), (3, 'admin');
      
    INSERT OR IGNORE INTO usuarios (nombre, email, pass_hash, rol_id) VALUES
      ('Usuario Demo', 'user@demo.com', '$2a$10$Y.CV.l.b2WW5srrk1d9m5OQ.mAKw.i5j8.3KGeJaB.H5.cNbvj.Wq', 1),
      ('Operador Demo', 'oper@demo.com', '$2a$10$Y.CV.l.b2WW5srrk1d9m5OQ.mAKw.i5j8.3KGeJaB.H5.cNbvj.Wq', 2),
      ('Admin Demo', 'admin@demo.com', '$2a$10$Y.CV.l.b2WW5srrk1d9m5OQ.mAKw.i5j8.3KGeJaB.H5.cNbvj.Wq', 3);
  `);
  
  console.log('✅ Base de datos SQLite creada con datos de demo!');
}

setup();