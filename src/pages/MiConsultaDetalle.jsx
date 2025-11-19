import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";

export default function MiConsultaDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [consulta, setConsulta] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [nuevoMensaje, setNuevoMensaje] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const { token, perfil } = useAuth();

  const fetchConsultaYMensajes = async () => {
    try {
      setLoading(true);

      const r = await api(`/consultas/${id}/mensajes`, { token });

      if (r.error) {
        setError(r.error);
        return;
      }

      // Validar que esta consulta sea del usuario
      if (
        r.consulta.email.toLowerCase() !==
        perfil.email.toLowerCase()
      ) {
        setError("No tienes permiso para ver esta consulta.");
        return;
      }

      setConsulta(r.consulta);
      setMensajes(r.mensajes);

    } catch (err) {
      setError("Error de red.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && perfil) {
      fetchConsultaYMensajes();
    }
  }, [token, perfil, id]);

  // =============================
  //       ENVIAR MENSAJE
  // =============================
  const handleEnviarMensaje = async (e) => {
    e.preventDefault();
    if (!nuevoMensaje.trim()) return;

    try {
      setSending(true);

      const r = await api(`/consultas/${id}/mensajes`, {
        method: "POST",
        token,
        body: { contenido: nuevoMensaje }, // <-- CORREGIDO
      });

      if (r.error) {
        setError(r.error);
        return;
      }

      setNuevoMensaje("");
      fetchConsultaYMensajes();
    } catch {
      setError("Error de red al enviar.");
    } finally {
      setSending(false);
    }
  };

  if (loading)
    return (
      <main className="container">
        <p>Cargando conversación...</p>
      </main>
    );

  if (error)
    return (
      <main className="container">
        <p style={{ color: "red" }}>{error}</p>
      </main>
    );

  if (!consulta)
    return (
      <main className="container">
        <p>No se pudo cargar la consulta.</p>
      </main>
    );

  const puedeResponder = consulta.estado !== "cerrada";

  // =============================
  //   RENDER DE MENSAJES
  // =============================
  const renderMensaje = (m) => {
    const soyYo = m.user_id === perfil.id;
    let remitente = "";

    if (m.user_id) remitente = soyYo ? "Tú" : "Usuario";
    else if (m.operador_id) remitente = "Operador";
    else remitente = "Desconocido";

    return (
      <div
        key={m.id}
        style={{
          marginBottom: "1rem",
          padding: "0.7rem",
          borderRadius: "8px",
          background: m.user_id ? "#d1e7dd" : "#e9ecef",
        }}
      >
        <strong>{remitente}</strong> –{" "}
        {new Date(m.fecha).toLocaleString()}
        <p>{m.contenido}</p>
      </div>
    );
  };

  return (
    <main className="container" style={{ maxWidth: 960 }}>
      <button onClick={() => navigate("/mis-consultas")} className="btn btn-sm">
        ← Volver
      </button>

      <h1>
        Consulta #{consulta.id}: {consulta.asunto}
      </h1>

      <p><strong>Estado:</strong> {consulta.estado}</p>

      <div
        style={{
          border: "1px solid #ccc",
          padding: "1rem",
          borderRadius: "8px",
          background: "#fafafa",
          maxHeight: "500px",
          overflowY: "auto",
        }}
      >
        {mensajes.map(renderMensaje)}
      </div>

      {puedeResponder && (
        <form onSubmit={handleEnviarMensaje} style={{ marginTop: "1rem" }}>
          <textarea
            rows={4}
            value={nuevoMensaje}
            onChange={(e) => setNuevoMensaje(e.target.value)}
            placeholder="Escribe tu mensaje..."
            style={{ width: "100%" }}
          ></textarea>

          <button className="btn btn-primary" disabled={sending}>
            {sending ? "Enviando..." : "Enviar"}
          </button>
        </form>
      )}
    </main>
  );
}
