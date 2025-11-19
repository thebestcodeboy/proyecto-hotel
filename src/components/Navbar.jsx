// src/components/Navbar.jsx
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/Auth";

const linkStyle = ({ isActive }) => ({
  padding: "10px 14px",
  borderRadius: 12,
  textDecoration: "none",
  color: "var(--text)",
  background: isActive ? "#F2ECE1" : "transparent",
});

// --- Función Helper para los enlaces (ACTUALIZADA) ---
const RenderNavLinks = ({ perfil }) => {
  
  // 1. Rol de ADMIN
  if (perfil?.rol === "admin") {
    return (
      <>
        <NavLink to="/admin/dashboard" style={linkStyle}>Dashboard</NavLink>
        <NavLink to="/admin/habitaciones" style={linkStyle}>Gestionar Hab.</NavLink>
        <NavLink to="/admin/operadores" style={linkStyle}>Gestionar Op.</NavLink>
        <NavLink to="/admin/consultas" style={linkStyle}>Consultas</NavLink>
        <NavLink to="/operador/mapa" style={linkStyle}>Mapa</NavLink>
      </>
    );
  }

  // 2. Rol de OPERADOR
  if (perfil?.rol === "operador") {
    return (
      <>
        <NavLink to="/operador/mapa" style={linkStyle}>Mapa</NavLink>
        <NavLink to="/admin/consultas" style={linkStyle}>Consultas</NavLink>
      </>
    );
  }

  // 3. Rol de USUARIO
  if (perfil?.rol === "usuario") {
    return (
      <>
        <NavLink to="/" style={linkStyle}>Inicio</NavLink>
        <NavLink to="/habitaciones" style={linkStyle}>Habitaciones</NavLink>
        <NavLink to="/servicios" style={linkStyle}>Servicios</NavLink>
        <NavLink to="/contacto" style={linkStyle}>Contacto</NavLink>
        {/* --- LINK NUEVO PARA USUARIO --- */}
        <NavLink to="/mis-consultas" style={linkStyle}>Mis Consultas</NavLink>
      </>
    );
  }

  // 4. Visitante (sin login)
  return (
    <>
      <NavLink to="/" style={linkStyle}>Inicio</NavLink>
      <NavLink to="/habitaciones" style={linkStyle}>Habitaciones</NavLink>
      <NavLink to="/servicios" style={linkStyle}>Servicios</NavLink>
      <NavLink to="/contacto" style={linkStyle}>Contacto</NavLink>
    </>
  );
};


export default function Navbar() {
  const { perfil, logout } = useAuth();
  const nav = useNavigate();

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link className="brand" to="/">Indigo Salta</Link>
        <div className="spacer" />

        {/* --- ENLACES DINÁMICOS --- */}
        <RenderNavLinks perfil={perfil} />

        <div className="spacer" />

        {!perfil ? (
          <NavLink to="/login" style={linkStyle}>Login</NavLink>
        ) : (
          <div className="userbox">
            <span className="chip">
              {perfil.avatar_url ? <img src={perfil.avatar_url} alt="avatar" /> : null}
              {perfil.nombre} · {perfil.rol}
            </span>
            <button
              className="btn"
              onClick={() => {
                logout();
                nav("/");
              }}
            >
              Salir
            </button>
          </div>
        )}
      </div>
    </header>
  );
}