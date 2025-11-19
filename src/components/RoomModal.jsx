import { useState } from "react";

export default function RoomModal({ room, onClose }) {
  const [i, setI] = useState(0);
  const prev = () => setI((i - 1 + room.imagenes.length) % room.imagenes.length);
  const next = () => setI((i + 1) % room.imagenes.length);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <header className="modal-header">
          <h3>{room.titulo}</h3>
          <button onClick={onClose}>✕</button>
        </header>
        <div className="slider">
          <button onClick={prev}>‹</button>
          <img src={room.imagenes[i]} alt={`${room.titulo} ${i+1}`} />
          <button onClick={next}>›</button>
        </div>
        <footer className="modal-footer">
          <a className="btn btn-primary" href={`/reserva/${room.id}`}>Reservar</a>
        </footer>
      </div>
    </div>
  );
}
