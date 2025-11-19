import sqlite3 from 'sqlite3';

const db = new sqlite3.Database('./hotel.db', (err) => {
  if (err) {
    console.error('Error conectando a SQLite:', err);
  } else {
    console.log('✅ Conectado a SQLite');
  }
});

export default db;