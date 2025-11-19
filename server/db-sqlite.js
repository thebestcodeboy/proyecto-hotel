import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

// Para CommonJS si no funciona con ES modules
const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');

let _db;

export async function getDB() {
  if (!_db) {
    _db = await open({
      filename: './hotel.db',
      driver: sqlite3.Database
    });
    console.log('✅ Conectado a SQLite');
  }
  return _db;
}