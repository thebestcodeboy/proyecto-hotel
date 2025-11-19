// src/pages/Login.jsx
import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";

export default function Login() {
  const [email, setEmail] = useState("user@demo.com");
  const [password, setPassword] = useState("1234");
  const [error, setError] = useState(null); // Para mostrar el error
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const from = loc.state?.from || "/";

  const submit = async (e) => {
    e.preventDefault();
    setError(null); // Limpiar error anterior
    try {
      // --- RUTA CORREGIDA ---
      const r = await api("/auth/login", { 
        method: "POST",
        body: { email, password },
      });

      if (r.error || !r.token) {
        throw new Error(r.error || "Respuesta inválida del servidor");
      }

      login({ token: r.token, perfil: r.perfil });
      nav(from, { replace: true });
    } catch (err) {
      // Mostramos el error real
      const errorMsg = err.message.includes('Usuario/clave') 
          ? "Login fallido: Usuario/clave inválidos"
          : `Error: ${err.message}`;
      setError(errorMsg); 
      console.error(err);
    }
  };

  return (
    <main className="container" style={{ maxWidth: 420 }}>
      <h1>Iniciar sesión</h1>
      <form className="card p" onSubmit={submit}>
        <label>Email
          <input value={email} onChange={e=>setEmail(e.target.value)} type="email" required />
        </label>
        <label>Contraseña 
          <input value={password} onChange={e=>setPassword(e.target.value)} type="password" required />
        </label>
        
        {/* Mostrar error si existe */}
        {error && <p style={{color: 'red', textAlign: 'center', marginTop: '10px'}}>{error}</p>}

        <button className="btn btn-primary" type="submit">Entrar</button>
        <p style={{ textAlign: "center", marginTop: "16px" }}>
          ¿Aún no tienes cuenta? <Link to="/register">Crear una</Link>
        </p>
      </form>
      <p style={{marginTop:12, fontSize:14, opacity:.7}}>
        Probá con: <b>user@demo.com</b>, <b>oper@demo.com</b>, <b>admin@demo.com</b> (pass: <b>1234</b>)
      </p>
    </main>
  );
}