// src/context/Auth.jsx
import { createContext, useContext, useState, useEffect } from "react";
import { api } from "../lib/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token") || null);
  const [perfil, setPerfil] = useState(() => {
    const p = localStorage.getItem("perfil");
    return p ? JSON.parse(p) : null;
  });

  // ============================
  // LOGIN — GUARDA TODO BIEN
  // ============================
  const login = ({ token, perfil }) => {
    setToken(token);
    setPerfil(perfil);

    localStorage.setItem("token", token);
    localStorage.setItem("perfil", JSON.stringify(perfil));
  };

  // ============================
  // LOGOUT
  // ============================
  const logout = () => {
    setToken(null);
    setPerfil(null);
    localStorage.removeItem("token");
    localStorage.removeItem("perfil");
  };

  // =============================================================
  //   ⚠ SE DESACTIVA LA CARGA AUTOMÁTICA DE PERFIL DESDE /me
  //   (ESTO ERA LO QUE ROMPÍA TU LOGIN Y TUS CONSULTAS)
  // =============================================================

  /*
  useEffect(() => {
    (async () => {
      if (!token) return;

      try {
        const p = await api("/me", { token });
        setPerfil(p);
        localStorage.setItem("perfil", JSON.stringify(p));
      } catch {
        logout();
      }
    })();
  }, []);
  */

  return (
    <AuthContext.Provider
      value={{
        token,
        perfil,
        login,
        logout,
        isLoggedIn: !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
