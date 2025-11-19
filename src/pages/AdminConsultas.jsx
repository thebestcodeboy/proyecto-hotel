import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";

export default function AdminConsultas() {
  const { token } = useAuth();
  const [consultas, setConsultas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getEstadoColor = (estado) => {
    if (estado === "abierta") return "#dc3545"; // rojo
    if (estado === "respondida") return "#0d6efd"; // azul
    if (estado === "cerrada") return "#6c757d"; // gris
    return "#6c757d";
  };

  const fetchConsultas = async () => {
    try {
      setLoading(true);

      const r = await api("/consultas", { token });

      if (r.error) {
        setError(r.error);
        return;
      }

      setConsultas(r);
    } catch (err) {
      setError("No se pudieron cargar las consultas.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchConsultas();
  }, [token]);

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
      <h1>Bandeja de Entrada de Consultas</h1>
      <p>Aquí se listan todas las conversaciones de soporte con los usuarios.</p>

      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {consultas.map((c) => (
          <Link
            key={c.id}
            to={`/admin/consultas/${c.id}`}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <div
              className="card p"
              style={{ borderLeft: `4px solid ${getEstadoColor(c.estado)}` }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #eee",
                  paddingBottom: "0.5rem",
                }}
              >
                <div>
                  <strong>
                    #{c.id} - {c.asunto}
                  </strong>

                  <small style={{ display: "block" }}>
                    De: {c.nombre}{" "}
                    {/* EMAIL CLICKEABLE SIN <a> */}
                    <button
                      onClick={(e) => {
                        e.preventDefault(); // evita navegar al Link
                        window.location = `mailto:${c.email}`;
                      }}
                      style={{
                        border: "none",
                        background: "none",
                        color: "#0d6efd",
                        cursor: "pointer",
                        padding: 0,
                        margin: 0,
                        textDecoration: "underline",
                        fontSize: "0.9em",
                      }}
                    >
                      ({c.email})
                    </button>
                  </small>
                </div>

                <div style={{ textAlign: "right" }}>
                  <span
                    style={{
                      padding: "0.3em 0.6em",
                      borderRadius: "0.25rem",
                      color: "white",
                      fontSize: "0.75em",
                      fontWeight: "bold",
                      backgroundColor: getEstadoColor(c.estado),
                    }}
                  >
                    {c.estado.toUpperCase()}
                  </span>
                  <small style={{ display: "block" }}>
                    Última actividad: {new Date(c.last_update).toLocaleString()}
                  </small>
                </div>
              </div>

              <p
                style={{
                  marginTop: "0.5rem",
                  fontSize: "0.9em",
                  color: "#555",
                  fontStyle: "italic",
                }}
              >
                {c.ultimo_mensaje
                  ? c.ultimo_mensaje.substring(0, 100) + "..."
                  : "Sin mensajes."}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
