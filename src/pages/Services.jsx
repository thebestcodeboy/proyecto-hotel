// src/pages/Services.jsx
export default function Services() {
    return (
      <main className="container" style={{ paddingBlock: 32 }}>
        <h1 className="h1" style={{ marginBottom: 16 }}>Servicios</h1>
        <p className="subtitle" style={{ marginBottom: 24 }}>
          Experiencia completa: spa, gastronomía regional, gym y traslados.
        </p>
  
        <div
          style={{
            display: "grid",
            gap: 16,
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          }}
        >
          {[
            { t: "Spa & Wellness", img: "/img/services/spa.jpg", d: "Masajes y circuitos de agua." },
            { t: "Gastronomía",  img: "/img/services/food.jpg", d: "Sabores del norte y cocina de autor." },
            { t: "Gimnasio",     img: "/img/services/gym.jpg", d: "Equipamiento completo 24/7." },
            { t: "Traslados",    img: "/img/services/transfer.jpg", d: "Aeropuerto ↔ hotel." },
          ].map((s, i) => (
            <article key={i} className="card" style={{ overflow: "hidden" }}>
              <img
                src={s.img}
                alt={s.t}
                style={{ width: "100%", height: 180, objectFit: "cover" }}
              />
              <div style={{ padding: 12 }}>
                <h3 style={{ margin: "6px 0" }}>{s.t}</h3>
                <p style={{ margin: 0, color: "var(--muted)" }}>{s.d}</p>
              </div>
            </article>
          ))}
        </div>
      </main>
    );
  }
  