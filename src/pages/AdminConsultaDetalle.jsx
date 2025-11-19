// src/pages/AdminConsultaDetalle.jsx
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";

export default function AdminConsultaDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [consulta, setConsulta] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [nuevoMensaje, setNuevoMensaje] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { token } = useAuth();

  const fetchConsultaYMensajes = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api(`/consultas/${id}/mensajes`, { token });
      if (res.consulta) {
        setConsulta(res.consulta);
        setMensajes(res.mensajes);
      } else {
        setError(res.error || "No se pudo cargar la consulta.");
      }
    } catch (err) {
      console.error(err);
      setError("Ocurrió un error de red al cargar la consulta.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConsultaYMensajes();
  }, [id, token]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleEnviarMensaje = async (e) => {
    e.preventDefault();
    if (!nuevoMensaje.trim()) return;
    setSending(true);
    setError("");

    try {
      const res = await api(`/consultas/${id}/mensajes`, {
        method: "POST",
        token,
        body: { mensaje: nuevoMensaje },
      });

      if (res.ok) {
        setNuevoMensaje("");
        fetchConsultaYMensajes(); // Recargar mensajes para ver el nuevo
      } else {
        setError(res.error || "No se pudo enviar el mensaje.");
      }
    } catch (err) {
      setError("Error de red al enviar el mensaje.");
    } finally {
      setSending(false);
    }
  };

  const handleCambiarEstado = async (estado) => {
    if (!window.confirm(`¿Estás seguro de que querés cambiar el estado a "${estado}"?`)) return;
    try {
      setError("");
      const res = await api(`/consultas/${id}/estado`, {
        method: "PATCH",
        token,
        body: { estado },
      });
      if (res.ok) {
        setConsulta(prev => ({ ...prev, estado }));
      } else {
        setError(res.error || "No se pudo cambiar el estado.");
      }
    } catch (err) {
      setError("Error de red al cambiar el estado.");
    }
  };

  if (loading) return <main className="container"><p>Cargando conversación...</p></main>;
  if (error) return <main className="container"><p style={{ color: "red" }}>{error}</p></main>;
  if (!consulta) return <main className="container"><p>Consulta no encontrada.</p></main>;

  const puedeResponder = consulta.estado !== 'cerrada';

  return (
    <main className="container" style={{ maxWidth: 960 }}>
      <button onClick={() => navigate("/admin/consultas")} className="btn btn-sm">← Volver a Bandeja</button>
      
      <h1 style={{ marginTop: '1rem' }}>Consulta #{consulta.id}: {consulta.asunto}</h1>
      <p>De: {consulta.nombre} ({consulta.email})</p>
      <p>Estado actual: <span style={{...styles.estadoBadge, backgroundColor: getEstadoColor(consulta.estado)}}>{consulta.estado.toUpperCase()}</span></p>

      <div style={styles.controles}>
        <button onClick={() => handleCambiarEstado('abierta')} className="btn btn-sm" disabled={consulta.estado === 'abierta'}>
          Re-Abrir
        </button>
        <button onClick={() => handleCambiarEstado('cerrada')} className="btn btn-sm btn-danger" disabled={consulta.estado === 'cerrada'}>
          Cerrar Consulta
        </button>
      </div>

      <div style={styles.chatContainer}>
        {mensajes.length > 0 ? (
          mensajes.map((m) => (
            <div 
              key={m.id} 
              style={m.remitente_tipo === 'operador' ? styles.messageOperador : styles.messageUser}>
              <div style={styles.messageHeader}>
                <strong>{m.remitente_nombre || (m.remitente_tipo === 'operador' ? 'Operador' : consulta.nombre)}</strong>
                <small>{new Date(m.fecha).toLocaleString()}</small>
              </div>
              <p style={styles.messageContent}>{m.contenido}</p>
            </div>
          ))
        ) : (
          <p>No hay mensajes en esta conversación.</p>
        )}
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {puedeResponder ? (
        <form onSubmit={handleEnviarMensaje} style={styles.replyForm}>
          <label>Escribir respuesta:</label>
          <textarea
            value={nuevoMensaje}
            onChange={(e) => setNuevoMensaje(e.target.value)}
            placeholder="Escribe tu respuesta..."
            rows={4}
            disabled={sending}
          />
          <button type="submit" className="btn btn-primary" disabled={sending}>
            {sending ? "Enviando..." : "Enviar Respuesta"}
          </button>
        </form>
      ) : (
        <p style={styles.cerradoMsg}>
          Esta consulta está cerrada. No se pueden añadir más mensajes.
        </p>
      )}
    </main>
  );
}

const getEstadoColor = (estado) => {
  if (estado === 'abierta') return '#dc3545';
  if (estado === 'respondida') return '#0d6efd';
  if (estado === 'cerrada') return '#6c757d';
  return '#6c757d';
};

const styles = {
  chatContainer: { border: '1px solid #ccc', borderRadius: '8px', padding: '1rem', backgroundColor: '#f9f9f9', maxHeight: '500px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1rem' },
  messageUser: { backgroundColor: '#e9ecef', padding: '0.75rem', borderRadius: '8px', maxWidth: '80%', alignSelf: 'flex-start' },
  messageOperador: { backgroundColor: '#d1e7dd', padding: '0.75rem', borderRadius: '8px', maxWidth: '80%', alignSelf: 'flex-end', textAlign: 'right' },
  messageHeader: { display: 'flex', justifyContent: 'space-between', fontSize: '0.8em', color: '#6c757d', marginBottom: '0.5rem' },
  messageContent: { fontSize: '0.95em', wordBreak: 'break-word', whiteSpace: 'pre-wrap', margin: 0, textAlign: 'left' },
  replyForm: { display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' },
  controles: { marginBottom: '1rem', display: 'flex', gap: '0.5rem' },
  cerradoMsg: { textAlign: 'center', marginTop: '1rem', color: '#6c757d', fontWeight: 'bold' },
  estadoBadge: { padding: '0.3em 0.6em', borderRadius: '0.25rem', color: 'white', fontSize: '0.9em', fontWeight: 'bold' }
};