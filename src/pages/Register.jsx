// src/pages/Register.jsx
import { useState, useRef } from "react"; // 1. Importar useRef
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import ReCAPTCHA from "react-google-recaptcha"; // 2. Importar ReCAPTCHA

// Poné acá la Clave del Sitio (Site Key) que te dio Google
const RECAPTCHA_SITE_KEY = "6Lfq4gYsAAAAADb51N7D0jQ4ew-QGIUG8kqBE2eG";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  // ... (todos tus 'useState' de antes)
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [exito, setExito] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // --- AÑADIDOS PARA RECAPTCHA ---
  const [captchaToken, setCaptchaToken] = useState(null); // 3. Estado para el token
  const recaptchaRef = useRef(null); // 4. Ref para el componente
  // --- FIN AÑADIDOS ---

  const nav = useNavigate();

  const validateForm = () => {
    // ... (la misma función 'validateForm' de antes)
    const newErrors = {};
    if (!/^[a-zA-Z\s]{3,}$/.test(nombre)) { newErrors.nombre = "El nombre solo debe contener letras (mín. 3)."; }
    if (!EMAIL_REGEX.test(email)) { newErrors.email = "Por favor, ingresá un formato de email válido."; }
    if (password.length < 4) { newErrors.password = "La contraseña debe tener al menos 4 caracteres."; }
    if (password !== confirmPassword) { newErrors.confirmPassword = "Las contraseñas no coinciden."; }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAttemptRegister = (e) => {
    e.preventDefault();
    setApiError("");
    setExito("");
    setCaptchaToken(null); // Resetea el token cada vez que abre el modal
    if (recaptchaRef.current) recaptchaRef.current.reset(); // Resetea el widget de reCAPTCHA

    if (validateForm()) {
      setIsModalOpen(true);
    }
  };

  const handleConfirmRegister = async () => {
    // 5. Validar que el CAPTCHA fue completado
    if (!captchaToken) {
      alert("Por favor, confirm_á que no sos un robot.");
      return;
    }
    
    setIsModalOpen(false);
    setLoading(true);
    
    try {
      const res = await api("/auth/register", {
        method: "POST",
        body: { 
          nombre, 
          email, 
          password,
          captchaToken // 6. Enviar el token al backend
        },
      });

      if (res.ok) {
        setExito("¡Cuenta creada con éxito! Serás redirigido al login...");
        setTimeout(() => nav("/login"), 2500);
      } else {
        setApiError(res.error || "No se pudo crear la cuenta.");
        if (recaptchaRef.current) recaptchaRef.current.reset(); // Resetea si hay error
      }
    } catch (err) {
      console.error(err);
      setApiError("Ocurrió un error de red. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* --- POP-UP DE CONFIRMACIÓN (MODAL) --- */}
      {isModalOpen && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <h3>Confirmar Datos</h3>
            <div style={styles.modalData}>
              <strong>Nombre:</strong> {nombre}<br />
              <strong>Email:</strong> {email}
            </div>
            
            {/* 7. WIDGET DE RECAPTCHA DENTRO DEL MODAL */}
            <div style={styles.recaptchaContainer}>
              <ReCAPTCHA
                ref={recaptchaRef}
                sitekey={RECAPTCHA_SITE_KEY}
                onChange={(token) => setCaptchaToken(token)} // Guarda el token
                onExpired={() => setCaptchaToken(null)} // Limpia si expira
              />
            </div>

            <div style={styles.modalActions}>
              <button style={styles.modalButtonCancel} onClick={() => setIsModalOpen(false)}>
                Cancelar
              </button>
              <button 
                style={captchaToken ? styles.modalButtonConfirm : styles.modalButtonDisabled} // 8. Deshabilitar botón si no hay token
                onClick={handleConfirmRegister}
                disabled={!captchaToken} // Deshabilitado hasta que se complete
              >
                Sí, crear cuenta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- FORMULARIO DE REGISTRO (Sin cambios) --- */}
      <main className="container" style={{ maxWidth: 480, paddingTop: '40px', paddingBottom: '40px' }}>
        <h1 style={{ textAlign: 'center', marginBottom: '24px' }}>Crear una Cuenta</h1>
        <form onSubmit={handleAttemptRegister} className="card p" style={{ background: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(5px)'}}>
          
          <div style={styles.formGroup}>
            <label htmlFor="nombre">Nombre completo</label>
            <input id="nombre" type="text" placeholder="Ej: Juan Pérez" value={nombre}
              onChange={(e) => setNombre(e.target.value.replace(/[^a-zA-Z\s]/g, ''))} onBlur={validateForm} required
              disabled={loading || exito} style={errors.nombre ? styles.inputError : {}} />
            {errors.nombre && <p style={styles.errorText}>{errors.nombre}</p>}
          </div>

          <div style={styles.formGroup}>
            <label htmlFor="email">Email</label>
            <input id="email" type="email" placeholder="juan@correo.com" value={email}
              onChange={(e) => setEmail(e.target.value)} onBlur={validateForm} required
              disabled={loading || exito} style={errors.email ? styles.inputError : {}} />
            {errors.email && <p style={styles.errorText}>{errors.email}</p>}
          </div>

          <div style={styles.formGroup}>
            <label htmlFor="password">Contraseña (mín. 4 caracteres)</label>
            <input id="password" type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} onBlur={validateForm} required
              disabled={loading || exito} style={errors.password ? styles.inputError : {}} />
            {errors.password && <p style={styles.errorText}>{errors.password}</p>}
          </div>

          <div style={styles.formGroup}>
            <label htmlFor="confirmPassword">Confirmar Contraseña</label>
            <input id="confirmPassword" type="password" value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)} onBlur={validateForm} required
              disabled={loading || exito} style={errors.confirmPassword ? styles.inputError : {}} />
            {errors.confirmPassword && <p style={styles.errorText}>{errors.confirmPassword}</p>}
          </div>
          
          {exito && <p style={styles.successText}>{exito}</p>}
          {apiError && <p style={styles.apiErrorText}>{apiError}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading || exito}>
            {loading ? "Creando..." : "Crear cuenta"}
          </button>

          <p style={{ textAlign: "center", marginTop: "16px" }}>
            ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
          </p>
        </form>
      </main>
    </>
  );
}

// --- ESTILOS (Añadí estilos para el reCAPTCHA y el botón deshabilitado) ---
const styles = {
  formGroup: { marginBottom: '1rem' },
  errorText: { color: '#d93025', fontSize: '0.8rem', marginTop: '4px' },
  successText: { color: 'green', textAlign: 'center', margin: '10px 0', fontWeight: 'bold' },
  apiErrorText: { color: '#d93025', textAlign: 'center', margin: '10px 0', fontWeight: 'bold' },
  inputError: { borderColor: '#d93025', borderWidth: '2px', outline: 'none' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modalContent: { background: 'white', padding: '24px', borderRadius: '8px', width: '90%', maxWidth: '400px', textAlign: 'center', boxShadow: '0 5px 15px rgba(0,0,0,0.3)' },
  modalData: { textAlign: 'left', background: '#f4f4f4', padding: '12px', borderRadius: '4px', margin: '16px 0', wordBreak: 'break-word' },
  
  // Estilo para centrar el reCAPTCHA
  recaptchaContainer: { display: 'flex', justifyContent: 'center', margin: '20px 0' },

  modalActions: { display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' },
  modalButton: { padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' },
  modalButtonConfirm: { padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', backgroundColor: '#0d6efd', color: 'white' },
  modalButtonCancel: { padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', backgroundColor: '#6c757d', color: 'white' },
  
  // Estilo para el botón deshabilitado
  modalButtonDisabled: { padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'not-allowed', fontWeight: 'bold', backgroundColor: '#ccc', color: '#888' },
};