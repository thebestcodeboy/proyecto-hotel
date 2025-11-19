// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Rooms from "./pages/Rooms";
import Contact from "./pages/Contact";
import Services from "./pages/Services";
import Login from "./pages/Login";
import Reserva from "./pages/Reserva";
import Gracias from "./pages/Gracias";
import OperadorMapa from "./pages/OperadorMapa";
import { useAuth } from "./context/Auth";
import Register from "./pages/Register";

// Imports de Admin
import AdminDashboard from "./pages/AdminDashboard";
import AdminHabitaciones from "./pages/AdminHabitaciones";
import AdminOperadores from "./pages/AdminOperadores";
import AdminConsultas from "./pages/AdminConsultas";

// --- NUEVOS IMPORTS ---
// (Te darán error hasta que creemos los archivos en el Paso 3)
import AdminConsultaDetalle from "./pages/AdminConsultaDetalle";
import MisConsultas from "./pages/MisConsultas";
import MiConsultaDetalle from "./pages/MiConsultaDetalle";


function RequireRole({ roles, children }) {
  const { token, perfil } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (!roles.includes(perfil?.rol)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Navbar />
      <Routes>
        {/* --- Rutas Públicas --- */}
        <Route path="/" element={<Home />} />
        <Route path="/habitaciones" element={<Rooms />} />
        <Route path="/servicios" element={<Services />} />
        <Route path="/contacto" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reserva/:roomId" element={<Reserva />} />
        <Route path="/gracias" element={<Gracias />} />

        {/* --- RUTAS NUEVAS DE USUARIO LOGUEADO --- */}
        <Route
          path="/mis-consultas"
          element={
            <RequireRole roles={["usuario", "admin", "operador"]}>
              <MisConsultas />
            </RequireRole>
          }
        />
        <Route
          path="/mis-consultas/:id"
          element={
            <RequireRole roles={["usuario", "admin", "operador"]}>
              <MiConsultaDetalle />
            </RequireRole>
          }
        />

        {/* --- Rutas de Operador (y Admin) --- */}
        <Route
          path="/operador/mapa"
          element={
            <RequireRole roles={["operador", "admin"]}>
              <OperadorMapa />
            </RequireRole>
          }
        />
        <Route
          path="/admin/consultas"
          element={
            <RequireRole roles={["operador", "admin"]}>
              <AdminConsultas />
            </RequireRole>
          }
        />
        {/* --- RUTA NUEVA DE DETALLE (ADMIN) --- */}
        <Route
          path="/admin/consultas/:id"
          element={
            <RequireRole roles={["operador", "admin"]}>
              <AdminConsultaDetalle />
            </RequireRole>
          }
        />

        {/* --- Rutas SOLO de Admin --- */}
        <Route
          path="/admin/dashboard"
          element={
            <RequireRole roles={["admin"]}>
              <AdminDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/admin/habitaciones"
          element={
            <RequireRole roles={["admin"]}>
              <AdminHabitaciones />
            </RequireRole>
          }
        />
        <Route
          path="/admin/operadores"
          element={
            <RequireRole roles={["admin"]}>
              <AdminOperadores />
            </RequireRole>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}