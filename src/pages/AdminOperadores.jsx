// src/pages/AdminOperadores.jsx
import { useState, useEffect } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";

// Estado inicial vacío para el formulario
const emptyOperador = {
  nombre: "",
  email: "",
  password: "", // La clave solo es necesaria al crear
};

export default function AdminOperadores() {
  const [operadores, setOperadores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { token, perfil } = useAuth(); // Usamos 'perfil' para evitar que el admin se borre a sí mismo

  // --- Estados para el Modal/Formulario ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(emptyOperador);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  
  // Si formData tiene un 'id', significa que estamos editando
  const isEditing = formData.id != null;

  // Carga inicial de datos
  const fetchOperadores = async () => {
    try {
      setLoading(true);
      const data = await api("/admin/operadores", { token });
      setOperadores(data);
    } catch (err) {
      setError("No se pudieron cargar los operadores.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOperadores();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Funciones del CRUD ---

  const handleCrear = () => {
    setFormData(emptyOperador); // Resetea el form
    setFormError("");
    setIsModalOpen(true); // Abre el modal
  };

  const handleEditar = (operador) => {
    // Pre-llenamos el form con los datos del operador (sin la clave)
    setFormData({
      id: operador.id,
      nombre: operador.nombre,
      email: operador.email,
      password: "" // El campo de clave se deja vacío al editar
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const handleBorrar = async (id) => {
    // Verificación: No te podés borrar a vos mismo
    if (id === perfil.id) {
      alert("No puedes eliminarte a ti mismo.");
      return;
    }
    
    if (!window.confirm("¿Estás seguro de que querés eliminar a este operador?")) {
      return;
    }

    try {
      const res = await api(`/admin/operadores/${id}`, {
        method: "DELETE",
        token,
      });

      if (res.ok) {
        alert("Operador eliminado con éxito");
        // Actualiza la lista en pantalla
        setOperadores(operadores.filter(op => op.id !== id));
      } else {
        alert(res.error || "Error al eliminar el operador.");
      }
    } catch (err) {
      alert("Error de red al eliminar.");
      console.error(err);
    }
  };

  // --- Funciones del Formulario ---

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    const url = isEditing ? `/admin/operadores/${formData.id}` : "/admin/operadores";
    const method = isEditing ? "PUT" : "POST";

    // El backend de 'PUT' (editar) solo espera nombre y email
    // El backend de 'POST' (crear) espera nombre, email y password
    const body = isEditing 
      ? { nombre: formData.nombre, email: formData.email }
      : { nombre: formData.nombre, email: formData.email, password: formData.password };

    try {
      const res = await api(url, {
        method,
        token,
        body,
      });

      if (res.ok) {
        alert(`Operador ${isEditing ? 'actualizado' : 'creado'} con éxito`);
        setIsModalOpen(false); // Cierra el modal
        fetchOperadores(); // Refresca toda la tabla
      } else {
        setFormError(res.error || "Error al guardar. ¿El email ya existe?");
      }
    } catch (err) {
      console.error("FALLÓ EL GUARDADO:", err); 
      setFormError(`Error: ${err.message}.`);
    } finally {
      setFormLoading(false);
    }
  };

  // --- Renderizado ---

  if (loading) return <main className="container"><p>Cargando operadores...</p></main>;
  if (error) return <main className="container"><p style={{ color: "red" }}>{error}</p></main>;

  return (
    <>
      {/* --- MODAL PARA CREAR/EDITAR --- */}
      {isModalOpen && (
        <div style={styles.modalOverlay}>
          <div className="card p" style={styles.modalContent}>
            <h2>{isEditing ? "Editar Operador" : "Crear Nuevo Operador"}</h2>
            
            <form onSubmit={handleFormSubmit}>
              <label>
                Nombre
                <input
                  name="nombre"
                  type="text"
                  value={formData.nombre}
                  onChange={handleFormChange}
                  required
                />
              </label>
              
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleFormChange}
                  required
                />
              </label>

              {/* El campo de clave solo aparece al CREAR (isEditing es falso) */}
              {!isEditing && (
                <label>
                  Contraseña (mín. 4 caracteres)
                  <input
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleFormChange}
                    required
                  />
                </label>
              )}
              
              {isEditing && (
                <p style={{ fontSize: '0.9rem', color: '#555' }}>
                  (Para resetear la contraseña, se debe crear un nuevo operador.)
                </p>
              )}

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
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={formLoading}
                >
                  {formLoading ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- TABLA PRINCIPAL --- */}
      <main className="container">
        <h1>Gestionar Operadores</h1>
        <div style={{ marginBottom: '1rem', textAlign: 'right' }}>
          <button className="btn btn-primary" onClick={handleCrear}>
            ➕ Crear Nuevo Operador
          </button>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Email</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {operadores.map((op) => (
              <tr key={op.id}>
                <td>{op.id}</td>
                <td>{op.nombre}</td>
                <td>{op.email}</td>
                <td style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn btn-sm" onClick={() => handleEditar(op)}>
                    ✏️ Editar
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleBorrar(op.id)}>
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

// --- Estilos para el Modal ---
const styles = {
  modalOverlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    width: '90%',
    maxWidth: '500px', // Más chico que el de habitaciones
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '1rem',
    marginTop: '1.5rem',
  }
};