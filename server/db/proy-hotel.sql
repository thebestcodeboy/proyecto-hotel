-- 1) Base de datos
IF DB_ID('HotelDB') IS NULL
    CREATE DATABASE HotelDB;
GO
USE HotelDB;
GO

-- 2) Tablas
IF OBJECT_ID('roles') IS NULL
CREATE TABLE roles (
  id        INT IDENTITY(1,1) PRIMARY KEY,
  nombre    VARCHAR(20) NOT NULL UNIQUE   -- 'usuario' | 'operador' | 'admin'
);

IF OBJECT_ID('usuarios') IS NULL
CREATE TABLE usuarios (
  id         INT IDENTITY(1,1) PRIMARY KEY,
  nombre     NVARCHAR(80)  NOT NULL,
  email      NVARCHAR(120) NOT NULL UNIQUE,
  pass_hash  NVARCHAR(200) NOT NULL,      -- bcrypt
  rol_id     INT NOT NULL FOREIGN KEY REFERENCES roles(id),
  avatar_url NVARCHAR(300),
  creado_en  DATETIME2 DEFAULT SYSDATETIME()
);

IF OBJECT_ID('habitaciones') IS NULL
CREATE TABLE habitaciones (
  id        INT IDENTITY(1,1) PRIMARY KEY,
  slug      VARCHAR(50)  NOT NULL UNIQUE, -- 'king-city', etc.
  titulo    NVARCHAR(120) NOT NULL,
  camas     NVARCHAR(40)  NOT NULL,
  capacidad INT NOT NULL,
  precio    INT NOT NULL,                 -- o DECIMAL(12,2) si querés
  estado    VARCHAR(20) NOT NULL DEFAULT 'abierta'  -- abierta|cerrada
);

IF OBJECT_ID('hab_imagenes') IS NULL
CREATE TABLE hab_imagenes (
  id     INT IDENTITY(1,1) PRIMARY KEY,
  hab_id INT NOT NULL FOREIGN KEY REFERENCES habitaciones(id),
  url    NVARCHAR(300) NOT NULL
);

IF OBJECT_ID('reservas') IS NULL
CREATE TABLE reservas (
  id        INT IDENTITY(1,1) PRIMARY KEY,
  hab_id    INT NOT NULL FOREIGN KEY REFERENCES habitaciones(id),
  user_id   INT NOT NULL FOREIGN KEY REFERENCES usuarios(id),
  checkin   DATE NOT NULL,
  checkout  DATE NOT NULL,
  huespedes INT  NOT NULL,
  noches    INT  NOT NULL,
  total     INT  NOT NULL,
  estado    VARCHAR(20) NOT NULL DEFAULT 'reservada', -- reservada|ocupada|liberada|cancelada
  pagado    BIT NOT NULL DEFAULT 0,
  creado_en DATETIME2 DEFAULT SYSDATETIME()
);
GO

-- 3) Datos iniciales (roles + ejemplo usuarios)
IF NOT EXISTS (SELECT 1 FROM roles) 
INSERT INTO roles (nombre) VALUES ('usuario'),('operador'),('admin');
GO

DECLARE @HASH NVARCHAR(200) = N'$2b$10$oUOLJKOTzB/852rfc1yRiOhQhEJG97Lcvp6teeoubDjLoVDrMs1..';

IF NOT EXISTS (SELECT 1 FROM usuarios WHERE email='user@demo.com')
INSERT INTO usuarios (nombre,email,pass_hash,rol_id,avatar_url)
VALUES (N'Usuario Demo',N'user@demo.com', @HASH, 1, N'/img/avatars/user.png');

IF NOT EXISTS (SELECT 1 FROM usuarios WHERE email='op@demo.com')
INSERT INTO usuarios (nombre,email,pass_hash,rol_id,avatar_url)
VALUES (N'Operador Demo',N'op@demo.com', @HASH, 2, N'/img/avatars/op.png');

IF NOT EXISTS (SELECT 1 FROM usuarios WHERE email='admin@demo.com')
INSERT INTO usuarios (nombre,email,pass_hash,rol_id,avatar_url)
VALUES (N'Admin Demo',N'admin@demo.com', @HASH, 3, N'/img/avatars/admin.png');
GO
