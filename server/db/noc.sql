-- Si no existe la BD
IF DB_ID('HotelDB') IS NULL
  CREATE DATABASE HotelDB;
GO

-- Crear LOGIN a nivel servidor
IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = 'hotelapp')
  CREATE LOGIN hotelapp WITH PASSWORD = 'lucioelputisimoamo', CHECK_POLICY = OFF; 
GO

-- Mapear el login a un usuario en la BD y darle permisos
USE HotelDB;
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = 'hotelapp')
  CREATE USER hotelapp FOR LOGIN hotelapp;
EXEC sp_addrolemember 'db_owner', 'hotelapp';   -- permisos completos en HotelDB
GO

SELECT DB_NAME();
GO

SELECT SUSER_SNAME();
GO

SELECT name FROM sys.tables;
GO




-- Crear tabla Usuarios si no existe (con las columnas requeridas)
IF OBJECT_ID('dbo.Usuarios') IS NULL
BEGIN
  CREATE TABLE dbo.Usuarios(
    Id INT IDENTITY PRIMARY KEY,
    Nombre NVARCHAR(60) NOT NULL,
    Email  NVARCHAR(120) NOT NULL,
    PassHash NVARCHAR(200) NULL, -- se deja NULL para compatibilidad al inicio
    Rol NVARCHAR(20) NULL,       -- 'usuario' | 'operador' | 'admin'
    Avatar NVARCHAR(255) NULL
  );
END
ELSE
BEGIN
  -- Agregar columnas faltantes de forma segura
  IF COL_LENGTH('dbo.Usuarios','PassHash') IS NULL
    ALTER TABLE dbo.Usuarios ADD PassHash NVARCHAR(200) NULL;

  IF COL_LENGTH('dbo.Usuarios','Rol') IS NULL
    ALTER TABLE dbo.Usuarios ADD Rol NVARCHAR(20) NULL;

  IF COL_LENGTH('dbo.Usuarios','Avatar') IS NULL
    ALTER TABLE dbo.Usuarios ADD Avatar NVARCHAR(255) NULL;
END;

-- Índice único por Email (si no existe)
IF NOT EXISTS (
  SELECT 1 FROM sys.indexes 
  WHERE name = 'UX_Usuarios_Email' AND object_id = OBJECT_ID('dbo.Usuarios')
)
BEGIN
  CREATE UNIQUE INDEX UX_Usuarios_Email ON dbo.Usuarios(Email);
END;
GO

-- Crear tabla Reservas si no existe
IF OBJECT_ID('dbo.Reservas') IS NULL
BEGIN
  CREATE TABLE dbo.Reservas(
    Id INT IDENTITY PRIMARY KEY,
    UsuarioId INT NOT NULL FOREIGN KEY REFERENCES dbo.Usuarios(Id),
    HabitacionId NVARCHAR(50) NOT NULL,
    FechaIngreso DATE NOT NULL,
    FechaEgreso DATE NOT NULL,
    Huespedes INT NOT NULL,
    Estado NVARCHAR(20) NOT NULL DEFAULT 'pendiente',
    FechaCreacion DATETIME2 NOT NULL DEFAULT SYSDATETIME()
  );
END;
GO





















-- Tabla roles (si no existe)
IF OBJECT_ID('dbo.roles') IS NULL
BEGIN
  CREATE TABLE dbo.roles(
    id INT IDENTITY PRIMARY KEY,
    nombre NVARCHAR(20) NOT NULL UNIQUE  -- 'usuario' | 'operador' | 'admin'
  );
END;
GO

-- Semilla roles
IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE nombre='usuario')
  INSERT INTO dbo.roles(nombre) VALUES('usuario');
IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE nombre='operador')
  INSERT INTO dbo.roles(nombre) VALUES('operador');
IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE nombre='admin')
  INSERT INTO dbo.roles(nombre) VALUES('admin');
GO

-- Asegurar FK (crearla solo si no existe)
IF NOT EXISTS (
  SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_usuarios_roles'
)
BEGIN
  ALTER TABLE dbo.usuarios
    ADD CONSTRAINT FK_usuarios_roles
    FOREIGN KEY (rol_id) REFERENCES dbo.roles(id);
END;
GO
