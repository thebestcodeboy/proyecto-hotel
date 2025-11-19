// src/pages/Operador.jsx
import { useState, useEffect } from "react";

const HABITACIONES = [
  { nro:101, tipo:"King", estado:"libre" },
  { nro:102, tipo:"Queen", estado:"ocupada" },
  { nro:103, tipo:"Queen", estado:"mantenimiento" },
];

export default function Operador(){
  const [mapa, setMapa] = useState(HABITACIONES);
  const [reservas, setReservas] = useState([]);

  useEffect(() => {
    const r = JSON.parse(localStorage.getItem("reservas")||"[]");
    setReservas(r);
  },[]);

  const toggleEstado = (nro) => {
    setMapa(mapa.map(h => h.nro===nro ? {
      ...h, estado: h.estado==="libre" ? "mantenimiento" : "libre"
    } : h));
  };

  const confirmar = (id) => {
    const r = reservas.map(x => x.id===id ? {...x, estado:"confirmada"} : x);
    setReservas(r); localStorage.setItem("reservas", JSON.stringify(r));
  };
  const liberar = (id) => {
    const r = reservas.map(x => x.id===id ? {...x, estado:"liberada"} : x);
    setReservas(r); localStorage.setItem("reservas", JSON.stringify(r));
  };
  const pagar = (id) => {
    const r = reservas.map(x => x.id===id ? {...x, pagado:true} : x);
    setReservas(r); localStorage.setItem("reservas", JSON.stringify(r));
  };

  return (
    <main className="container">
      <h1>Operador</h1>

      <section>
        <h2>Mapa de habitaciones</h2>
        <div className="grid">
          {mapa.map(h=>(
            <div key={h.nro} className={`tile ${h.estado}`}>
              <b>{h.nro}</b> · {h.tipo}<br/>
              Estado: <b>{h.estado}</b><br/>
              <button onClick={()=>toggleEstado(h.nro)}>
                {h.estado==="libre" ? "Cerrar (mantenimiento)" : "Abrir"}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Reservas</h2>
        <table className="table">
          <thead>
            <tr><th>Cliente</th><th>Habitación</th><th>Ingreso</th><th>Egreso</th><th>Estado</th><th>Pago</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {reservas.map(r=>(
              <tr key={r.id}>
                <td>{r.nombre}<br/><small>{r.email}</small></td>
                <td>{r.roomId}</td>
                <td>{r.ingreso}</td>
                <td>{r.egreso}</td>
                <td>{r.estado}</td>
                <td>{r.pagado ? "OK" : "Pendiente"}</td>
                <td className="row">
                  <button onClick={()=>confirmar(r.id)}>Confirmar</button>
                  <button onClick={()=>liberar(r.id)}>Liberar</button>
                  <button onClick={()=>pagar(r.id)}>Marcar pago</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
