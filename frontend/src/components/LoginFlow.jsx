import { useEffect, useRef, useState } from "react";
import { AuthLayout, Logo, toast } from "../ui/components.jsx";
import { Field, PasswordField, isEmail } from "./Forms.jsx";
import { api, setAuthToken, formatError } from "../lib/api.js";
import Icon from "../ui/Icon.jsx";

const EMAIL_ROLE_MAP = [
  ["customer", "CUSTOMER"],
  ["restaurant", "RESTAURANT"],
  ["rider", "RIDER"],
  ["admin", "ADMIN"],
];

function detectRoleFromEmail(email = "") {
  const normalized = (email || "").trim().toLowerCase();
  if (!normalized) return "CUSTOMER";
  for (const [token, role] of EMAIL_ROLE_MAP) {
    if (normalized.includes(token)) return role;
  }
  return "CUSTOMER";
}

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" style={{ marginRight: '10px' }}>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
  </svg>
);

export default function LoginFlow({ onSignedIn, onSwitch }) {
  const [step, setStep] = useState("credentials");
  const [loginMethod, setLoginMethod] = useState("password");
  const [form, setForm] = useState({ email: "", password: "", role: "CUSTOMER" });
  
  // Forgotten Password / Reset OTP States
  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStep, setResetStep] = useState(1); // 1 = Request OTP, 2 = Enter OTP & New Password
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleGoogleLogin = () => {
    window.location.href = "http://127.0.0.1:8000/api/auth/google/redirect";
  };

  // --- FORGOT PASSWORD LOGIC (OTP BASED) ---
  const handleRequestResetOtp = async () => {
    if (!resetEmail) return setResetMsg("Please enter your email.");
    setResetLoading(true);
    setResetMsg("");
    try {
      await api.requestOtp({ email: resetEmail });
      setResetStep(2);
      toast("OTP sent to your email.");
    } catch (err) {
      setResetMsg(err.message || "Failed to send OTP.");
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetOtp || !newPassword) return setResetMsg("Enter OTP and new password.");
    if (newPassword.length < 8) return setResetMsg("Password must be at least 8 characters.");
    
    setResetLoading(true);
    setResetMsg("");
    try {
      // Backend expects: email, otp (or token), password, password_confirmation
      // We use the OTP as the token for this flow
      await api.resetPassword({ 
        email: resetEmail, 
        token: resetOtp, 
        password: newPassword, 
        password_confirmation: newPassword 
      });
      
      toast("Password reset successfully! You can now log in.");
      setShowForgot(false);
      setResetStep(1);
      setResetEmail("");
      setResetOtp("");
      setNewPassword("");
    } catch (err) {
      setResetMsg(err.message || "Failed to reset password. Check your OTP.");
    } finally {
      setResetLoading(false);
    }
  };

  // --- LOGIN LOGIC ---
  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isEmail(form.email)) return setError("Enter a valid email address.");

    if (loginMethod === "password") {
      if (!form.password) return setError("Enter your password.");
      setLoading(true);
      try {
        const data = await api.login({ email: form.email.trim(), password: form.password });
        finishLogin(data);
      } catch (err) {
        if (err.code === "INVALID_CREDENTIALS" || err.status === 401) {
          setError("Login failed. Check your email and password.");
        } else {
          setError(formatError(err));
        }
      } finally {
        setLoading(false);
      }
    } else {
      setLoading(true);
      try {
        await api.requestOtp({ email: form.email.trim() });
        toast("Login code sent! Check your email inbox.");
        setStep("otp");
      } catch (err) {
        if (err.code === "OTP_THROTTLED" || err.status === 429) {
          setError("Too many requests. Try again in 60 seconds.");
        } else {
          setError(formatError(err));
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const finishLogin = (data) => {
    if (data?.token) setAuthToken(data.token);
    if (data.status === "PENDING_APPROVAL") {
      toast("Note: Your account is pending admin approval.");
    }
    const actualRole = data?.role?.toUpperCase() || "CUSTOMER";
    onSignedIn({
      role: actualRole,
      email: form.email,
      status: data?.status || "APPROVED",
      user: data?.user || null,
      token: data?.token || null,
    });
  };

  if (step === "otp") {
    return (
      <AuthLayout onSwitch={onSwitch}>
        <Otp email={form.email} onBack={() => setStep("credentials")} onVerified={finishLogin} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout onSwitch={onSwitch}>
      <form className="box login-box" onSubmit={handleCredentialsSubmit} noValidate>
        <div className="login-topline">
          <button type="button" className="ib login-back" onClick={() => onSwitch("home")} aria-label="Back"><Icon name="arrow" size={18} /></button>
          <Logo />
        </div>
        
        <div className="login-heading">
          <span className="login-eyebrow">WELCOME BACK</span>
          <h2>Sign in to DashBite</h2>
          <p>Enter your account details to continue.</p>
        </div>

        <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
          <button type="button" className={`btn sm ${loginMethod === "password" ? "" : "gh"}`} style={{ flex: 1, justifyContent: "center" }} onClick={() => { setLoginMethod("password"); setError(""); }}>
            Use Password
          </button>
          <button type="button" className={`btn sm ${loginMethod === "otp" ? "" : "gh"}`} style={{ flex: 1, justifyContent: "center" }} onClick={() => { setLoginMethod("otp"); setError(""); }}>
            Email Login Code
          </button>
        </div>

        <div className="login-field">
          <span>Email address</span>
          <Field icon="✉️">
            <input type="email" value={form.email} onChange={(event) => {
                const nextEmail = event.target.value;
                setForm((prev) => ({ ...prev, email: nextEmail, role: detectRoleFromEmail(nextEmail) || prev.role }));
              }} placeholder="customer@test.com" autoComplete="email" disabled={loading} />
          </Field>
        </div>

        {loginMethod === "password" && (
          <div className="login-field">
            <PasswordField value={form.password} onChange={set("password")} autoComplete="current-password" disabled={loading} />
            <div style={{ textAlign: "right", marginTop: "6px" }}>
              <button type="button" className="or" style={{ fontSize: "12px", background: "none", border: "none", cursor: "pointer" }} onClick={() => { setShowForgot(true); setResetStep(1); setResetMsg(""); }}>
                Forgot Password?
              </button>
            </div>
          </div>
        )}

        {/* FORGOT PASSWORD MODAL (OTP FIX) */}
        {showForgot && (
          <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setShowForgot(false)}>
            <div className="card" style={{ maxWidth: 400, padding: 24 }}>
              <h3 style={{ marginTop: 0 }}>Reset Password</h3>
              
              {resetStep === 1 ? (
                <>
                  <p style={{ fontSize: "14px", color: "var(--mu)", marginBottom: 16 }}>Enter your email and we'll send you an OTP code to reset your password.</p>
                  <div className="login-field">
                    <span>Email address</span>
                    <Field icon="✉️"><input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="customer@test.com" /></Field>
                  </div>
                  <div className="msg" role="alert">{resetMsg}</div>
                  <div className="row" style={{ marginTop: 16, justifyContent: "flex-end", gap: 10 }}>
                    <button type="button" className="btn gh sm" onClick={() => setShowForgot(false)}>Cancel</button>
                    <button type="button" className="btn sm" onClick={handleRequestResetOtp} disabled={resetLoading}>{resetLoading ? "Sending..." : "Send OTP"}</button>
                  </div>
                </>
              ) : (
                <>
                  <p style={{ fontSize: "14px", color: "var(--mu)", marginBottom: 16 }}>Enter the 6-digit code sent to <b>{resetEmail}</b> and your new password.</p>
                  <div className="login-field">
                    <span>6-Digit Code</span>
                    <Field icon="🔑"><input type="text" value={resetOtp} onChange={(e) => setResetOtp(e.target.value)} placeholder="123456" maxLength={6} /></Field>
                  </div>
                  <div className="login-field" style={{ marginTop: 10 }}>
                    <span>New Password</span>
                    <PasswordField value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimum 8 characters" />
                  </div>
                  <div className="msg" role="alert">{resetMsg}</div>
                  <div className="row" style={{ marginTop: 16, justifyContent: "flex-end", gap: 10 }}>
                    <button type="button" className="btn gh sm" onClick={() => setResetStep(1)}>Back</button>
                    <button type="button" className="btn sm" onClick={handleResetPassword} disabled={resetLoading}>{resetLoading ? "Resetting..." : "Reset Password"}</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div className="msg" role="alert">{error}</div>
        
        <button className="btn login-submit" disabled={loading}>
          {loading ? "Processing..." : loginMethod === "password" ? "Sign In" : "Send Login Code"} <Icon name="arrow" size={18} />
        </button>
        
        <p className="login-signup">New to DashBite? <button type="button" className="or" onClick={() => onSwitch("signup")}>Create an account</button></p>
        
        {/* GOOGLE LOGIN - INILIPAT SA PINAKA IBABA */}
        <div style={{ display: "flex", alignItems: "center", margin: "20px 0" }}>
          <div style={{ flex: 1, height: "1px", backgroundColor: "#e0e0e0" }}></div>
          <span style={{ padding: "0 10px", color: "#888", fontSize: "14px" }}>or</span>
          <div style={{ flex: 1, height: "1px", backgroundColor: "#e0e0e0" }}></div>
        </div>

                <button
          type="button"
          onClick={handleGoogleLogin}
          style={{
            display: "flex", 
            alignItems: "center", 
            justifyContent: "center", 
            gap: "12px", // Distansya ng logo at text
            width: "100%",
            padding: "12px", 
            backgroundColor: "transparent", 
            color: "inherit", 
            border: "1px solid #444", 
            borderRadius: "8px", 
            fontSize: "15px", 
            fontWeight: "500", 
            cursor: "pointer",
            marginBottom: "8px", 
            transition: "background-color 0.2s"
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.1)"}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = "transparent"}
        >
          {/* Gumamit ng flex container para magkatabi sila nang maayos */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <GoogleIcon /> 
            <span>Continue with Google</span>
          </div>
        </button>
        
        <p style={{ fontSize: "11px", color: "#888", textAlign: "center", marginTop: "8px" }}>
          (For Customers only. Riders and Restaurants must use Email/Password.)
        </p>

      </form>
    </AuthLayout>
  );
}

function Otp({ email, onBack, onVerified }) {
  const [digits, setDigits] = useState(Array(6).fill(""));
  const [secs, setSecs] = useState(59);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const refs = useRef([]);

  useEffect(() => { refs.current[0]?.focus(); }, []);

  useEffect(() => {
    if (secs <= 0) return;
    const t = setTimeout(() => setSecs(secs - 1), 1000);
    return () => clearTimeout(t);
  }, [secs]);

  const change = (i, v) => {
    const d = v.replace(/\D/g, "").slice(-1);
    setDigits(digits.map((x, k) => (k === i ? d : x)));
    if (d && refs.current[i + 1]) refs.current[i + 1].focus();
  };

  const handleResend = async () => {
    setResending(true);
    setError("");
    try {
      await api.requestOtp({ email });
      setSecs(59);
      toast("New login code sent to your email.");
    } catch (err) {
      if (err.code === "OTP_THROTTLED" || err.status === 429) setError("Too many requests.");
      else setError(formatError(err));
    } finally {
      setResending(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length < 6) return setError("Enter all 6 digits.");
    
    setLoading(true);
    setError("");
    
    try {
      const data = await api.verifyOtp({ email, otp: code });
      onVerified(data);
    } catch (err) {
      if (err.code === "OTP_THROTTLED" || err.status === 429) setError("Too many attempts.");
      else setError("That code is incorrect or expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="box" onSubmit={submit} noValidate>
      <button type="button" className="ib" onClick={onBack} aria-label="Back"><Icon name="arrow" size={18} /></button>
      <h2>Enter Login Code</h2>
      <p>We’ve sent a 6-digit code to <b>{email}</b>.</p>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 12 }}>
        <div className="otp">
          {digits.map((d, i) => (
            <input key={i} ref={(el) => (refs.current[i] = el)} value={d} type={showOtp ? "text" : "password"} inputMode="numeric" maxLength={1}
              onChange={(e) => change(i, e.target.value)} onKeyDown={(e) => e.key === "Backspace" && !d && refs.current[i - 1]?.focus()} disabled={loading} />
          ))}
        </div>
        <button type="button" className="ib" onClick={() => setShowOtp((prev) => !prev)}>
          <Icon name={showOtp ? "eye-off" : "eye"} size={18} />
        </button>
      </div>
      <div className="msg" role="alert" style={{ textAlign: "center" }}>{error}</div>
      <button className="btn login-submit" type="submit" disabled={loading}>
        {loading ? "Verifying..." : "Verify & Sign In"} <Icon name="arrow" size={18} />
      </button>
      <p style={{ textAlign: "center", marginTop: "15px" }}>
        🕒 <b className="or">00:{String(secs).padStart(2, "0")}</b>{" "}
        <button type="button" className="btn gh sm" disabled={secs > 0 || resending} onClick={handleResend}>{resending ? "Sending..." : "Resend Code"}</button>
      </p>
    </form>
  );
}