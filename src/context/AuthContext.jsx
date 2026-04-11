import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("cognivive_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem("cognivive_token") || null;
  });

  function login(userData, jwt) {
    setUser(userData);
    setToken(jwt);
    localStorage.setItem("cognivive_user", JSON.stringify(userData));
    localStorage.setItem("cognivive_token", jwt);
  }

  function logout() {
    setUser(null);
    setToken(null);
    localStorage.removeItem("cognivive_user");
    localStorage.removeItem("cognivive_token");
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
