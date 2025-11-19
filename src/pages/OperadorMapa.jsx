// src/pages/OperadorMapa.jsx
import { useEffect, useMemo, useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";

// helpers
const fmt = (d) => new Date(d).toLocaleDateString("es-AR");
const ISO = (d) => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);

// retorna true si "date" ∈ [checkin, checkout)
function isInRange(date, aISO, bISO) {
  if (!aISO || !bISO) return false;
  const a = new Date(aISO);
  const b = new Date(bISO);
  const d = new Date(ISO(date)); // normalizamos
  return d >= a && d < b;        // checkout no se pinta
}

export default function OperadorMapa() {
  const { token, perfil } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [resvs, setResvs] = useState([]);
  const [loading, setLoading] = useState(true);

  // trae habitaciones (público) + reservas (protegido)
  useEffect(() => {
    let ok = true;
    (async () => {
      try {
        setLoading(true);
        const habs = await api("/operador/habitaciones", { token });
          if (habs.error) {
            console.error("ERROR /operador/habitaciones:", habs);
            alert("Error cargando habitaciones: " + habs.error);
            return;
          }

        const r = await api("/reservas", { token });
        if (r.error) {
          console.error("ERROR /reservas:", r);
          alert("Error cargando reservas: " + r.error);
          return;
        }

        if (!ok) return;
        setRooms(habs);
        setResvs(r);
      } catch (e) {
        alert("No pude cargar datos del mapa.");
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
    return () => { ok = false; };
  }, [token]);

  // agrupa reservas por habitación
  const resPorHab = useMemo(() => {
    const m = new Map();
    for (const r of resvs) {
      if (!m.has(r.hab_id)) m.set(r.hab_id, []);
      m.get(r.hab_id).push(r);
    }
    return m;
  }, [resvs]);

  // acciones
  async function toggleEstado(h) {
    const nuevo = h.estado === "disponible" ? "cerrada" : "disponible";
    try {
      await api(`/rooms/${h.id}/estado`, {
        method: "PATCH",
        token,
        body: { estado: nuevo }
      });
      setRooms((prev) => prev.map(x => x.id === h.id ? { ...x, estado: nuevo } : x));
    } catch (e) {
      alert("No pude cambiar el estado.");
      console.error(e);
    }
  }

  async function liberarReserva(rid) {
    try {
      await api(`/reservas/${rid}`, {
        method: "PATCH",
        token,
        body: { estado: "cancelada" }
      });
      setResvs((prev) => prev.map(x => x.id === rid ? { ...x, estado: "cancelada" } : x));
      
      // Recargar las reservas para ver los cambios actualizados
      const nuevasReservas = await api("/reservas", { token });
      setResvs(nuevasReservas);
      
    } catch (e) {
      alert("No pude liberar la reserva.");
      console.error(e);
    }
  }

  async function marcarPagado(rid) {
    try {
      await api(`/reservas/${rid}`, {
        method: "PATCH",
        token,
        body: { pagado: true, estado: "pagada" }
      });
      
      // Recargar las reservas para ver los cambios actualizados
      const nuevasReservas = await api("/reservas", { token });
      setResvs(nuevasReservas);
      
    } catch (e) {
      alert("No pude marcar como pagado.");
      console.error(e);
    }
  }

  if (!token || !["operador","admin"].includes(perfil?.rol)) {
    return <main className="container"><p>No tenés permiso para ver el mapa.</p></main>;
  }

  return (
    <main className="container">
      <h1>Mapa de habitaciones</h1>
      <p style={{opacity:.7, marginTop:-8}}>Operador: <b>{perfil?.nombre}</b> · Rol: <b>{perfil?.rol}</b></p>

      <Legend />

      {loading ? <p>Cargando…</p> : (
        <div
          className="grid"
          style={{
            display:"grid",
            gridTemplateColumns:"repeat(auto-fit, minmax(360px, 1fr))",
            gap: 24,
            marginTop: 16
          }}
        >
          {rooms.map(h => {
            const rs = resPorHab.get(h.id) || [];
            // usamos tileClassName para marcar días ocupados
            const tileClassName = ({ date, view }) => {
              if (view !== "month") return null;
              const ocupado = rs.some(r => r.estado !== "cancelada" && isInRange(date, r.checkin, r.checkout));
              return ocupado ? "cal-ocupado" : null;
            };

            return (
              <article key={h.id} className="card p">
                <div className="row" style={{alignItems:"center", marginBottom:8}}>
                  <div>
                    <h3 style={{marginBottom:4}}>{h.titulo}</h3>
                    <div style={{fontSize:14, opacity:.8}}>
                      {h.camas} · Cap: {h.capacidad} · Desde <b>ARS {h.precio.toLocaleString()}</b>
                    </div>
                  </div>
                  <div className="spacer" />
                  <EstadoChip estado={h.estado} />
                </div>

                <Calendar
                  locale="es-AR"
                  tileClassName={tileClassName}
                />

                <div className="row" style={{marginTop:12, gap:8}}>
                  <button className="btn" onClick={() => toggleEstado(h)}>
                    {h.estado === "disponible" ? "Cerrar hab." : "Abrir hab."}
                  </button>
                </div>

                <h4 style={{marginTop:16}}>Reservas</h4>
                {rs.length === 0 ? (
                  <p style={{opacity:.7}}>No hay reservas registradas.</p>
                ) : (
                  <ul className="list" style={{display:"flex", flexDirection:"column", gap:8}}>
                    {rs.map(r => (
                      <li key={r.id} className="card" style={{padding:"8px 12px"}}>
                        <div className="row" style={{alignItems:"center"}}>
                          <div>
                            <div style={{fontWeight:600}}>#{r.id} · {r.user_nombre}</div>
                            <div style={{fontSize:14, opacity:.8}}>
                              {fmt(r.checkin)} → {fmt(r.checkout)} · {r.noches} noche(s) · ARS {r.total?.toLocaleString()}
                            </div>
                            <div style={{fontSize:13, marginTop:2}}>
                              Estado: <b>{r.estado}</b> · Pagado: <b>{r.pagado ? "Sí" : "No"}</b>
                            </div>
                          </div>
                          <div className="spacer" />
                          <div className="row" style={{gap:8}}>
                            {!r.pagado && r.estado !== "cancelada" && (
                              <button className="btn btn-primary" onClick={() => marcarPagado(r.id)}>Marcar pagado</button>
                            )}
                            {r.estado !== "cancelada" && (
                              <button className="btn" onClick={() => liberarReserva(r.id)}>Liberar</button>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

function EstadoChip({ estado }) {
  const color = estado === "disponible" ? "#1a7f37" : (estado === "cerrada" ? "#9a3412" : "#a16207");
  const bg = estado === "disponible" ? "#e7f5ec" : (estado === "cerrada" ? "#fff1e6" : "#fffbeb");
  return (
    <span style={{
      background:bg, color, fontWeight:600, fontSize:12,
      padding:"6px 10px", borderRadius:999
    }}>
      {estado}
    </span>
  );
}

function Legend() {
  return (
    <div className="row" style={{gap:16, alignItems:"center", marginTop:12}}>
      <span style={{display:"inline-flex", alignItems:"center", gap:6}}>
        <span style={{width:14, height:14, borderRadius:4, background:"#ffe0e0", border:"1px solid #f5c2c2"}} />
        <small>Día ocupado (calendario)</small>
      </span>
      <span style={{display:"inline-flex", alignItems:"center", gap:6}}>
        <span style={{width:14, height:14, borderRadius:999, background:"#e7f5ec", border:"1px solid #b7e3cd"}} />
        <small>Disponible</small>
      </span>
      <span style={{display:"inline-flex", alignItems:"center", gap:6}}>
        <span style={{width:14, height:14, borderRadius:999, background:"#fff1e6", border:"1px solid #ffd8b5"}} />
        <small>Cerrada</small>
      </span>
    </div>
  );
}
