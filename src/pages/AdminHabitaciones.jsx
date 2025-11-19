// src/pages/AdminHabitaciones.jsx
import { useState, useEffect } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";

// Estado inicial
const emptyRoom = {
  titulo: "",
  descripcion: "",
  precio: 0,
  capacidad: 1,
  camas: "1 King",     // CAMBIO: ahora string válido
  estado: "disponible",
};

export default function AdminHabitaciones() {
  const [habitaciones, setHabitaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { token } = useAuth();

  // modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(emptyRoom);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const isEditing = formData.id != null;

  // cargar habitaciones
  const fetchHabitaciones = async () => {
    try {
      setLoading(true);
      const data = await api("/admin/habitaciones", { token });
      setHabitaciones(data);
    } catch (err) {
      setError("No se pudieron cargar las habitaciones.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHabitaciones();
  }, [token]);

  // CRUD
  const handleCrear = () => {
    setFormData(emptyRoom);
    setFormError("");
    setIsModalOpen(true);
  };

  const handleEditar = async (id) => {
    setFormError("");
    setIsModalOpen(true);
    try {
      setFormLoading(true);
      const data = await api(`/habitacion/${id}`, { token });
      setFormData(data);
    } catch (err) {
      setFormError("No se pudieron cargar los datos de la habitación.");
      setIsModalOpen(false);
    } finally {
      setFormLoading(false);
    }
  };

  const handleBorrar = async (id) => {
    if (!window.confirm("¿Seguro que querés borrar esta habitación?")) return;

    try {
      const res = await api(`/habitaciones/${id}`, {
        method: "DELETE",
        token,
      });

      if (res.ok) {
        alert("Habitación eliminada");
        setHabitaciones(habitaciones.filter((h) => h.id !== id));
      } else {
        alert(res.error || "Error al eliminar.");
      }
    } catch {
      alert("Error de red.");
    }
  };

  // formulario
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "precio" || name === "capacidad"
          ? Number(value)
          : value,
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    const url = isEditing
      ? `/habitaciones/${formData.id}`
      : "/habitaciones";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await api(url, {
        method,
        token,
        body: formData,
      });

      if (res.ok) {
        alert(isEditing ? "Habitación actualizada" : "Habitación creada");
        setIsModalOpen(false);
        fetchHabitaciones();
      } else {
        setFormError(res.error || "Error al guardar.");
      }
    } catch (err) {
      setFormError("Error interno: " + err.message);
    } finally {
      setFormLoading(false);
    }
  };

  // render
  if (loading)
    return (
      <main className="container">
        <p>Cargando habitaciones...</p>
      </main>
    );

  return (
    <>
      {isModalOpen && (
        <div style={styles.modalOverlay}>
          <div className="card p" style={styles.modalContent}>
            <h2>{isEditing ? "Editar Habitación" : "Crear Nueva Habitación"}</h2>

            <form onSubmit={handleFormSubmit}>
              <label>
                Título
                <input
                  name="titulo"
                  value={formData.titulo}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label>
                Descripción
                <textarea
                  name="descripcion"
                  rows={3}
                  value={formData.descripcion}
                  onChange={handleFormChange}
                />
              </label>

              <label>
                Precio (ARS)
                <input
                  name="precio"
                  type="number"
                  min={0}
                  value={formData.precio}
                  onChange={handleFormChange}
                  required
                />
              </label>

              {/* SELECT CORREGIDO DE CAMAS */}
              <label>
                Camas
                <select
                  name="camas"
                  value={formData.camas}
                  onChange={handleFormChange}
                  required
                >
                  <option value="1 King">1 King</option>
                  <option value="2 Queen">2 Queen</option>
                  <option value="2 Twin">2 Twin</option>
                  <option value="3 Singles">3 Singles</option>
                </select>
              </label>

              <label>
                Capacidad
                <input
                  name="capacidad"
                  type="number"
                  min={1}
                  value={formData.capacidad}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label>
                Estado
                <select
                  name="estado"
                  value={formData.estado}
                  onChange={handleFormChange}
                >
                  <option value="disponible">Disponible</option>
                  <option value="ocupada">Ocupada</option>
                  <option value="mantenimiento">Mantenimiento</option>
                  <option value="cerrada">Cerrada</option>
                </select>
              </label>

              {formError && <p style={{ color: "red" }}>{formError}</p>}

              <div style={styles.modalActions}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                  disabled={formLoading}
                >
                  Cancelar
                </button>
                <button className="btn btn-primary" disabled={formLoading}>
                  {formLoading ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="container">
        <h1>Gestionar Habitaciones</h1>

        <div style={{ textAlign: "right", marginBottom: 12 }}>
          <button className="btn btn-primary" onClick={handleCrear}>
            ➕ Crear Nueva Habitación
          </button>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Título</th>
              <th>Precio</th>
              <th>Camas</th>
              <th>Capacidad</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {habitaciones.map((h) => (
              <tr key={h.id}>
                <td>{h.id}</td>
                <td>{h.titulo}</td>
                <td>ARS {h.precio.toLocaleString()}</td>
                <td>{h.camas}</td>
                <td>{h.capacidad}</td>
                <td>{h.estado}</td>
                <td>
                  <button className="btn btn-sm" onClick={() => handleEditar(h.id)}>
                    ✏️ Editar
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => handleBorrar(h.id)}
                  >
                    🗑️ Borrar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    </>
  );
}

const styles = {
  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
  },
  modalContent: {
    width: "90%",
    maxWidth: 600,
    maxHeight: "90vh",
    overflowY: "auto",
  },
  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "1rem",
    marginTop: "1rem",
  },
};
