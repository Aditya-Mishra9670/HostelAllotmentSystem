import React, { useState } from "react";
/**
 * Auth component
 * - Toggle between Login and Register
 * - Calls backend endpoints:
 *    POST /api/auth/register  { name, email, rollNumber, course, year, password }
 *    POST /api/auth/login     { rollNumber, password }
 * - On success stores token in localStorage: { token, user }
 * - Accepts optional prop: onAuthSuccess({ token, user })
 *
 * Usage:
 * <Auth onAuthSuccess={(data) => console.log(data)} />
 */

const initialRegister = {
  name: "",
  email: "",
  rollNumber: "",
  course: "",
  year: "",
  password: "",
  confirmPassword: "",
};

const initialLogin = {
  rollNumber: "",
  password: "",
};

export default function Auth({ onAuthSuccess }) {
  const [mode, setMode] = useState("login"); // 'login' or 'register'
  const [registerData, setRegisterData] = useState(initialRegister);
  const [loginData, setLoginData] = useState(initialLogin);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const switchMode = (m) => {
    setError("");
    setSuccess("");
    setMode(m);
  };

  const handleRegisterChange = (e) => {
    const { name, value } = e.target;
    setRegisterData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLoginChange = (e) => {
    const { name, value } = e.target;
    setLoginData((prev) => ({ ...prev, [name]: value }));
  };

  const saveAuth = (token, user) => {
    try {
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
    } catch (e) {
      // ignore storage errors
    }
  };

  const submitRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // minimal client-side validation
    const { name, email, rollNumber, course, year, password, confirmPassword } = registerData;
    if (!name || !email || !rollNumber || !course || !year || !password) {
      setError("Please fill all fields");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
        const BASE_URL = process.env.REACT_APP_API_BASE_URL;
      const res = await fetch(`${BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, rollNumber, course, year, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || data.error || "Registration failed");
        setLoading(false);
        return;
      }

      // backend returns { token, student }
      const token = data.token;
      const user = data.student || null;
      if (token) saveAuth(token, user);
      setSuccess("Registration successful");

      if (onAuthSuccess) onAuthSuccess({ token, user });
    } catch (err) {
      console.error(err);
      setError("Network error during registration");
    } finally {
      setLoading(false);
    }
  };

  const submitLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const { rollNumber, password } = loginData;
    if (!rollNumber || !password) {
      setError("Please enter roll number and password");
      return;
    }

    setLoading(true);

    try {
        const BASE_URL = process.env.REACT_APP_API_BASE_URL;
        const res = await fetch(`${BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rollNumber, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || data.error || "Login failed");
        setLoading(false);
        return;
      }

      const token = data.token;
      const user = data.student || null;
      if (token) saveAuth(token, user);
      setSuccess("Login successful");

      if (onAuthSuccess) onAuthSuccess({ token, user });
    } catch (err) {
      console.error(err);
      setError("Network error during login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 style={{ marginBottom: 8 }}>{mode === "login" ? "Student Login" : "Student Registration"}</h2>

      <div style={{display:'flex',gap:8,marginBottom:12}}>
        <button onClick={() => switchMode("login")} className={mode === 'login' ? 'hs-btn' : 'hs-btn secondary'}>Login</button>
        <button onClick={() => switchMode("register")} className={mode === 'register' ? 'hs-btn' : 'hs-btn secondary'}>Register</button>
      </div>

      {error && <div className="hs-error">{error}</div>}
      {success && <div className="hs-success">{success}</div>}

      {mode === "register" ? (
        <form onSubmit={submitRegister} style={{display:'flex',flexDirection:'column',gap:8,marginTop:6}}>
          <input name="name" placeholder="Full name" value={registerData.name} onChange={handleRegisterChange} className="hs-input" />
          <input name="email" placeholder="Email" value={registerData.email} onChange={handleRegisterChange} className="hs-input" />
          <input name="rollNumber" placeholder="Roll number" value={registerData.rollNumber} onChange={handleRegisterChange} className="hs-input" />
          <input name="course" placeholder="Course (e.g., B.Tech)" value={registerData.course} onChange={handleRegisterChange} className="hs-input" />
          <input name="year" placeholder="Year (number)" value={registerData.year} onChange={handleRegisterChange} className="hs-input" />
          <input name="password" type="password" placeholder="Password" value={registerData.password} onChange={handleRegisterChange} className="hs-input" />
          <input name="confirmPassword" type="password" placeholder="Confirm password" value={registerData.confirmPassword} onChange={handleRegisterChange} className="hs-input" />

          <button type="submit" disabled={loading} className="hs-btn">{loading ? "Registering..." : "Register"}</button>
        </form>
      ) : (
        <form onSubmit={submitLogin} style={{display:'flex',flexDirection:'column',gap:8,marginTop:6}}>
          <input name="rollNumber" placeholder="Roll number" value={loginData.rollNumber} onChange={handleLoginChange} className="hs-input" />
          <input name="password" type="password" placeholder="Password" value={loginData.password} onChange={handleLoginChange} className="hs-input" />

          <button type="submit" disabled={loading} className="hs-btn">{loading ? "Logging in..." : "Login"}</button>
        </form>
      )}

      <div style={{ marginTop: 12, fontSize: 13 }}>
        {mode === "login" ? (
          <span>
            Don't have an account? <button onClick={() => switchMode("register")} className="hs-btn secondary" style={{padding:'4px 8px'}}>Register</button>
          </span>
        ) : (
          <span>
            Already have an account? <button onClick={() => switchMode("login")} className="hs-btn secondary" style={{padding:'4px 8px'}}>Login</button>
          </span>
        )}
      </div>
    </div>
  );
}

// styles moved to global.css
