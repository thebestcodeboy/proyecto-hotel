export default function Home() {
  return (
    <main className="container">
      <div className="hero card">
        <h1>Diseño boutique. Alma local.</h1>
        <p>
          Un hotel inspirado en el espíritu de Salta. Detalles cálidos, maderas y texturas nobles.
          Servicio contemporáneo con hospitalidad del norte.
        </p>
        <div className="row">
          <a className="btn btn-primary" href="/habitaciones">Ver habitaciones</a>
          <a className="btn" href="/contacto">Contactar</a>
        </div>
      </div>
    </main>
  );
}
