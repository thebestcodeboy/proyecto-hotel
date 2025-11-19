// src/pages/MisConsultas.jsx
import { useState, useEffect } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";
import { Link } from "react-router-dom";

export default function MisConsultas() {
  const [misConsultas, setMisConsultas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { token, perfil } = useAuth();

  const fetchMisConsultas = async () => {
    try {
      setLoading(true);

      const data = await api("/consultas/mias", { token });

      if (data.error) {
        setError(data.error);
        return;
      }

      if (Array.isArray(data)) {
        setMisConsultas(data);
      } else {
        setError("Respuesta inesperada del servidor.");
      }

    } catch {
      setError("No se pudieron cargar tus consultas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && perfil) {
      fetchMisConsultas();
    }
  }, [token, perfil]);

  if (loading)
    return (
      <main className="container">
        <p>Cargando consultas...</p>
      </main>
    );

  if (error)
    return (
      <main className="container">
        <p style={{ color: "red" }}>{error}</p>
      </main>
    );

  return (
    <main className="container" style={{ maxWidth: 960 }}>
      <h1>Mis Consultas</h1>

      {misConsultas.length === 0 ? (
        <p>No tienes consultas.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {misConsultas.map((c) => (
            <Link
              key={c.id}
              to={`/mis-consultas/${c.id}`}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <div className="card p">
                <strong>#{c.id} – {c.asunto}</strong>
                <p>Estado: {c.estado}</p>
                <p>Último mensaje: {c.ultimo_mensaje || "Sin mensajes"}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
