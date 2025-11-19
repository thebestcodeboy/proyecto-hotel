// src/pages/Contact.jsx
import { useState } from "react";
import { api } from "../lib/api";
import { Link } from "react-router-dom"; // Importar Link
import { useAuth } from "../context/Auth"; // Importar useAuth

export default function Contact() {
  const { perfil } = useAuth(); // Obtener perfil para auto-rellenar
  
  // Auto-rellenar nombre y email si el usuario está logueado
  const [nombre, setNombre] = useState(perfil?.nombre || "");
  const [email, setEmail] = useState(perfil?.email || "");
  
  const [asunto, setAsunto] = useState(""); // --- CAMPO NUEVO ---
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setExito("");
    setLoading(true);

    try {
      const res = await api("/contacto", {
        method: "POST",
        body: { nombre, email, asunto, mensaje }, // --- CAMBIO AQUÍ ---
      });

      if (res.ok) {
        setExito("¡Mensaje enviado con éxito! Podrás ver la respuesta en 'Mis Consultas'.");
        // No limpiamos nombre y email si está logueado
        setAsunto(""); 
        setMensaje("");
      } else {
        setError(res.error || "No se pudo enviar el mensaje.");
      }
    } catch (err) {
      console.error(err);
      setError("Ocurrió un error de red. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container" style={{ maxWidth: 960 }}>
      <h1>Contacto</h1>
      <p>
        ¿Tenés alguna duda? Completá el formulario.
        {perfil && ( // Mostrar solo si está logueado
          <>
            <br/>
            Podrás ver el seguimiento de tu consulta en <Link to="/mis-consultas"><b>Mis Consultas</b></Link>.
          </>
        )}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <form onSubmit={handleSubmit} className="card p">
          <label>
            Nombre
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              disabled={loading || !!perfil} // Deshabilitar si está logueado
            />
          </label>

          <label>
            Email (Dirección de Correo)
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading || !!perfil} // Deshabilitar si está logueado
            />
          </label>

          {/* --- CAMPO NUEVO --- */}
          <label>
            Asunto
            <input
              type="text"
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              placeholder="Ej: Problema con mi reserva"
              required
              disabled={loading}
            />
          </label>
          {/* --- FIN CAMPO NUEVO --- */}

          <label>
            Mensaje
            <textarea
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              required
              rows={6}
              disabled={loading}
            />
          </label>

          {exito && <p style={{ color: "green" }}>{exito}</p>}
          {error && <p style={{ color: "red" }}>{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Enviando..." : "Enviar Consulta"}
          </button>
        </form>

        <div className="card p">
          <h2>Visitanos</h2>
          <p>Coronel Francisco de Uriondo 330, Salta</p>
          {/* RECORDA PEGAR TU IFRAME DE GOOGLE MAPS ACÁ */}
          <iframe 
            title="Mapa del Hotel"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3622.181283623315!2d-65.40243462497648!3d-24.78917837797747!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x941bc3a3c108c5c7%3A0x1d58fe67f7e914e6!2sSheraton%20Salta%20Hotel!5e0!3m2!1ses-419!2sar!4v1699580000000!5m2!1ses-419!2sar" 
            width="100%" 
            height="350" 
            style={{border:0, borderRadius: '8px', marginTop: '1rem'}} 
            allowFullScreen="" 
            loading="lazy" 
            referrerPolicy="no-referrer-when-downgrade">
          </iframe>
        </div>
      </div>
    </main>
  );
}