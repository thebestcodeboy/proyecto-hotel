// src/pages/AdminDashboard.jsx
import { useEffect, useState } from "react";
import { useAuth } from "../context/Auth";
import { api } from "../lib/api";

// gráficos
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
} from "chart.js";

import { Bar, Line } from "react-chartjs-2";

ChartJS.register(
  BarElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement
);

export default function AdminDashboard() {
  const { perfil, token } = useAuth();

  // datos recibidos del backend
  const [reservas, setReservas] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [habitaciones, setHabitaciones] = useState([]);

  useEffect(() => {
    (async () => {
      const r = await api("/reservas", { token });
      const c = await api("/admin/consultas", { token });
      const h = await api("/rooms", {});

      if (!r.error) setReservas(r);
      if (!c.error) setConsultas(c);
      if (!h.error) setHabitaciones(h);
    })();
  }, [token]);

  // === GRÁFICO 1: INGRESOS POR MES ===
  const meses = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  const ingresosPorMes = new Array(12).fill(0);

  reservas.forEach(r => {
    const mes = new Date(r.creado_en).getMonth();
    ingresosPorMes[mes] += r.total;
  });

  const dataIngresos = {
    labels: meses,
    datasets: [
      {
        label: "Ingresos",
        data: ingresosPorMes,
        backgroundColor: "#0d6efd",
      }
    ]
  };

  // === GRÁFICO 2: OCUPACIÓN POR HABITACIÓN ===
  const labelsHab = habitaciones.map(h => h.titulo);
  const ocupacion = habitaciones.map(h => {
    const reservadas = reservas.filter(r => r.hab_id === h.id);
    return reservadas.length;
  });

  const dataOcupacion = {
    labels: labelsHab,
    datasets: [
      {
        label: "Reservas por habitación",
        data: ocupacion,
        backgroundColor: "#ffc107",
      }
    ]
  };

  // === GRÁFICO 3: CONSULTAS POR DÍA ===
  const dias = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];
  const consultasPorDia = new Array(7).fill(0);

  consultas.forEach(c => {
    const d = new Date(c.creado_en).getDay(); // 0 domingo
    const idx = d === 0 ? 6 : d - 1; // convertir domingo a final
    consultasPorDia[idx]++;
  });

  const dataConsultas = {
    labels: dias,
    datasets: [
      {
        label: "Consultas recibidas",
        data: consultasPorDia,
        backgroundColor: "#198754",
      }
    ]
  };

  return (
    <main className="container">
      <h1>Dashboard de Administración</h1>
      <p>Bienvenido, <strong>{perfil?.nombre}</strong>.</p>

      {/* TARJETAS */}
      <div style={styles.grid}>
        <div className="card p" style={styles.card}>
          <h2>Reservas Hoy</h2>
          <p style={styles.num}>
            {
              reservas.filter(r => 
                new Date(r.creado_en).toDateString() === new Date().toDateString()
              ).length
            }
          </p>
        </div>

        <div className="card p" style={styles.card}>
          <h2>Ingresos del Mes</h2>
          <p style={styles.num}>
            ARS {
              ingresosPorMes[new Date().getMonth()].toLocaleString()
            }
          </p>
        </div>

        <div className="card p" style={styles.card}>
          <h2>Ocupación Actual</h2>
          <p style={styles.num}>
            {
              Math.round(
                (reservas.filter(r => r.estado !== "cancelada").length / habitaciones.length) * 100
              )
            }%
          </p>
        </div>

        <div className="card p" style={styles.card}>
          <h2>Consultas sin Leer</h2>
          <p style={styles.num}>
            {
              consultas.filter(c => c.leido === 0).length
            }
          </p>
        </div>
      </div>

      {/* GRÁFICOS */}
      <div className="card p" style={{ marginTop: "2rem" }}>
        <h2>Ingresos por Mes</h2>
        <Bar data={dataIngresos} />
      </div>

      <div className="card p" style={{ marginTop: "2rem" }}>
        <h2>Ocupación por Habitación</h2>
        <Bar data={dataOcupacion} />
      </div>

      <div className="card p" style={{ marginTop: "2rem" }}>
        <h2>Consultas por Día</h2>
        <Line data={dataConsultas} />
      </div>
    </main>
  );
}

const styles = {
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "1.5rem",
    marginTop: "2rem",
  },
  card: { textAlign: "center" },
  num: {
    fontSize: "2.5rem",
    fontWeight: "bold",
    color: "#0d6efd",
  },
};