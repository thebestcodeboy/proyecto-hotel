-- BD: HotelDB  (o la que estés usando)
-- TABLAS BÁSICAS
IF OBJECT_ID('dbo.Usuarios') IS NULL
BEGIN
  CREATE TABLE dbo.Usuarios(
    Id INT IDENTITY PRIMARY KEY,
    Nombre NVARCHAR(60) NOT NULL,
    Email  NVARCHAR(120) NOT NULL UNIQUE,
    PassHash NVARCHAR(200) NOT NULL,
    Rol NVARCHAR(20) NOT NULL,          -- 'usuario' | 'operador' | 'admin'
    Avatar NVARCHAR(255) NULL
  );
END;

IF OBJECT_ID('dbo.Reservas') IS NULL
BEGIN
  CREATE TABLE dbo.Reservas(
    Id INT IDENTITY PRIMARY KEY,
    UsuarioId INT NOT NULL FOREIGN KEY REFERENCES dbo.Usuarios(Id),
    HabitacionId NVARCHAR(50) NOT NULL, -- coincide con tus ids: king-city, queen-city, etc.
    FechaIngreso DATE NOT NULL,
    FechaEgreso DATE NOT NULL,
    Huespedes INT NOT NULL,
    Estado NVARCHAR(20) NOT NULL DEFAULT 'pendiente',
    FechaCreacion DATETIME2 NOT NULL DEFAULT SYSDATETIME()
  );
END;
