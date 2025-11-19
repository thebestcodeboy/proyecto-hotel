// src/pages/Reserva.jsx

import { useMemo, useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/Auth";
import { api } from "../lib/api";

import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

function toISODateString(date) {
  if (!date) return null;
  const offset = date.getTimezoneOffset();
  const adjustedDate = new Date(date.getTime() - offset * 60000);
  return adjustedDate.toISOString().split("T")[0];
}

export default function Reserva() {
  const { roomId } = useParams(); // slug de la habitación
  const { token, perfil } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();

  // --- Estado habitación ---
  const [room, setRoom] = useState(null);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [roomError, setRoomError] = useState(null);

  // --- Estado fechas ---
  const [checkin, setIn] = useState(null);
  const [checkout, setOut] = useState(null);
  const [huespedes, setHu] = useState(1);
  const [fechasOcupadas, setFechasOcupadas] = useState([]);
  const [loadingFechas, setLoadingFechas] = useState(true);

  const precio = room?.precio || 0;

  // ----------------------------
  //   CARGAR DATOS DE HABITACIÓN
  // ----------------------------
  // --- EFFECT PARA CARGAR DATOS DE LA HABITACIÓN ---
useEffect(() => {
  const fetchRoomData = async () => {
    try {
      setLoadingRoom(true);
      setRoomError(null);

      // Ruta correcta
      const data = await api(`/rooms/${roomId}`);

      if (data.error) throw new Error(data.error);

      setRoom(data);
    } catch (err) {
      setRoomError(err.message || "Habitación no disponible.");
    } finally {
      setLoadingRoom(false);
    }
  };

  fetchRoomData();
}, [roomId]);


// --- EFFECT PARA CARGAR FECHAS OCUPADAS ---
useEffect(() => {
  const cargarFechas = async (date) => {
    if (!roomId) return;

    setLoadingFechas(true);
    const mes = date.getMonth() + 1;
    const anio = date.getFullYear();

    try {
      // Ruta correcta
      const fechas = await api(`/rooms/${roomId}/disponibilidad?mes=${mes}&anio=${anio}`);

      if (Array.isArray(fechas)) {
        setFechasOcupadas(fechas.map(d => new Date(d + "T00:00:00")));
      } else {
        setFechasOcupadas([]);
      }
    } catch (err) {
      console.error("Error al cargar disponibilidad:", err);
    } finally {
      setLoadingFechas(false);
    }
  };

  cargarFechas(new Date());
}, [roomId]);

  // ----------------------------
  //    REDIRECCIÓN SI NO LOGEADO
  // ----------------------------
  useEffect(() => {
    if (!token) {
      nav("/login", { replace: true, state: { from: loc.pathname } });
    }
  }, [token, nav, loc.pathname]);

  // ----------------------------
  //   CÁLCULO DE NOCHES Y TOTAL
  // ----------------------------
  const noches = useMemo(() => {
    if (!checkin || !checkout) return 0;
    if (checkout <= checkin) return 0;

    return Math.max(0, Math.ceil((checkout - checkin) / 86400000));
  }, [checkin, checkout]);

  const total = precio * noches;

  useEffect(() => {
    if (checkout && checkin && checkout <= checkin) {
      setOut(null);
    }
  }, [checkin, checkout]);

  const minCheckoutDate = useMemo(() => {
    if (!checkin) {
      const hoy = new Date();
      hoy.setDate(hoy.getDate() + 1);
      return hoy;
    }
    const unDiaDespues = new Date(checkin);
    unDiaDespues.setDate(unDiaDespues.getDate() + 1);
    return unDiaDespues;
  }, [checkin]);

  // ----------------------------
  //         RESERVAR
  // ----------------------------
  const reservar = async (e) => {
    e.preventDefault();

    if (!noches) {
      alert("Elegí fechas válidas (mínimo 1 noche).");
      return;
    }

    try {
      const r = await api("/reservas", {
        method: "POST",
        token,
        body: {
          hab_slug: roomId,
          checkin: toISODateString(checkin),
          checkout: toISODateString(checkout),
          huespedes: Number(huespedes),
          noches,
          total,
        },
      });

      if (r.error || !r.id) throw new Error(r.error || "No se pudo crear la reserva.");

      const pay = await api("/pago/checkout", {
        method: "POST",
        token,
        body: {
          reservaId: r.id,
          simulate: true,
          nombre: perfil?.nombre || "",
          dni: "",
        },
      });

      if (!pay.init_point) throw new Error("Error generando pago.");

      window.location.href = pay.init_point;
    } catch (err) {
      console.error(err);
      alert("Error al reservar: " + err.message);
    }
  };

  // ----------------------------
  //       ESTADOS DE CARGA
  // ----------------------------
  if (loadingRoom || loadingFechas) {
    return (
      <main className="container">
        <p>Cargando datos...</p>
      </main>
    );
  }

  if (roomError) {
    return (
      <main className="container">
        <h1>Error</h1>
        <p>Esta habitación no existe o no está disponible.</p>
        <p style={{ color: "red" }}>{roomError}</p>
      </main>
    );
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  return (
    <main className="container" style={{ maxWidth: 640 }}>
      <h1>Reservar: {room.titulo}</h1>

      <form onSubmit={reservar} className="card p">
        <div className="row">
          <label>
            Check-in
            <DatePicker
              selected={checkin}
              onChange={setIn}
              selectsStart
              startDate={checkin}
              endDate={checkout}
              minDate={hoy}
              excludeDates={fechasOcupadas}
              placeholderText="Seleccioná fecha"
              dateFormat="dd/MM/yyyy"
              className="input"
              required
            />
          </label>

          <label>
            Check-out
            <DatePicker
              selected={checkout}
              onChange={setOut}
              selectsEnd
              startDate={checkin}
              endDate={checkout}
              minDate={minCheckoutDate}
              excludeDates={fechasOcupadas}
              placeholderText="Seleccioná fecha"
              dateFormat="dd/MM/yyyy"
              className="input"
              required
            />
          </label>
        </div>

        <label>
          Huéspedes
          <input
            type="number"
            min={1}
            max={room.capacidad}
            value={huespedes}
            onChange={(e) => setHu(e.target.value)}
            required
          />
        </label>

        <p>Noches: <b>{noches}</b></p>
        <p>Precio por noche: <b>ARS {precio.toLocaleString()}</b></p>
        <p>Total estimado: <b>ARS {total.toLocaleString()}</b></p>

        <button className="btn btn-primary" type="submit" disabled={!noches}>
          Confirmar reserva
        </button>
      </form>
    </main>
  );
}
