// src/pages/Rooms.jsx
import { useEffect, useState } from "react";
import RoomModal from "../components/RoomModal";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [open, setOpen] = useState(null);
  const nav = useNavigate();

  useEffect(() => {
    const load = async () => {
      const data = await api("/rooms");
      if (Array.isArray(data)) setRooms(data);
      else console.error("Error cargando habitaciones:", data);
    };
    load();
  }, []);

  return (
    <main className="container">
      <h1>Habitaciones</h1>

      <div
        className="grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
          gap: "24px",
          marginTop: "24px",
        }}
      >
        {rooms.map((r) => (
          <article key={r.id} className="card">
            <img src={r.imagenes[0]} alt={r.titulo} />
            <div className="p">
              <h3>{r.titulo}</h3>
              <p>{r.camas} · {r.capacidad} huéspedes</p>
              <p>
                Desde <b>ARS {r.precio.toLocaleString()}</b> / noche
              </p>

              <div className="row">
                <button className="btn" onClick={() => setOpen(r.id)}>
                  Ver más
                </button>

                <button
                  className="btn btn-primary"
                  onClick={() => nav(`/reserva/${r.slug}`)}
                >
                  Reservar
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {open && (
        <RoomModal
          room={rooms.find((x) => x.id === open)}
          onClose={() => setOpen(null)}
        />
      )}
    </main>
  );
}
