import React, { useState, useEffect } from 'react';

const API_BASE = '/api';

// ─── Domain hint helper ─────────────────────────────────────
const getDomainFromEmail = (email) => {
  const match = email.match(/@([^@]+)$/);
  return match ? match[1].toLowerCase() : '';
};

// ─── AUTH CONTEXT (simple module-level store) ───────────────
let _authUser = null;
let _authToken = null;

export const getStoredAuth = () => {
  if (_authToken) return { user: _authUser, token: _authToken };
  const token = localStorage.getItem('skillswap_token');
  const user = localStorage.getItem('skillswap_user');
  if (token && user) {
    _authToken = token;
    _authUser = JSON.parse(user);
    return { user: _authUser, token: _authToken };
  }
  return null;
};

export const storeAuth = (user, token) => {
  _authUser = user;
  _authToken = token;
  localStorage.setItem('skillswap_token', token);
  localStorage.setItem('skillswap_user', JSON.stringify(user));
};

export const clearAuth = () => {
  _authUser = null;
  _authToken = null;
  localStorage.removeItem('skillswap_token');
  localStorage.removeItem('skillswap_user');
};

export const getAuthToken = () => {
  return _authToken || localStorage.getItem('skillswap_token');
};

// ─── FIELD VALIDATION (client-side mirrors) ─────────────────
const validateEmail = (email, allowedDomains) => {
  if (!email) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address.';
  if (allowedDomains.length > 0) {
    const domain = getDomainFromEmail(email);
    if (!allowedDomains.includes(domain)) {
      return `Only ${allowedDomains.map(d => `@${d}`).join(', ')} email addresses are allowed.`;
    }
  }
  return '';
};

const validatePassword = (password) => {
  if (!password) return 'Password is required.';
  if (password.length < 6) return 'Password must be at least 6 characters.';
  return '';
};

const validateName = (name) => {
  if (!name || name.trim().length < 2) return 'Full name must be at least 2 characters.';
  return '';
};

// ─── AuthPage Component ─────────────────────────────────────
export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [allowedDomains, setAllowedDomains] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  // Login form state
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginErrors, setLoginErrors] = useState({});
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Signup form state
  const [signupForm, setSignupForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [signupErrors, setSignupErrors] = useState({});
  const [showSignupPwd, setShowSignupPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  // Fetch allowed domains from backend
  useEffect(() => {
    fetch(`${API_BASE}/auth/domains`)
      .then(r => r.json())
      .then(data => setAllowedDomains(data.allowedDomains || []))
      .catch(() => setAllowedDomains(['acropolis.in', 'aitr.edu.in']));
  }, []);

  // ── Live validation as user types
  const handleLoginChange = (field, value) => {
    setLoginForm(prev => ({ ...prev, [field]: value }));
    setServerError('');

    let err = '';
    if (field === 'email') err = validateEmail(value, allowedDomains);
    if (field === 'password') err = validatePassword(value);
    setLoginErrors(prev => ({ ...prev, [field]: err }));
  };

  const handleSignupChange = (field, value) => {
    setSignupForm(prev => ({ ...prev, [field]: value }));
    setServerError('');

    let err = '';
    if (field === 'name') err = validateName(value);
    if (field === 'email') err = validateEmail(value, allowedDomains);
    if (field === 'password') err = validatePassword(value);
    if (field === 'confirmPassword') {
      err = value !== signupForm.password ? 'Passwords do not match.' : '';
    }
    // Re-validate confirm if password itself changes
    if (field === 'password' && signupForm.confirmPassword) {
      setSignupErrors(prev => ({
        ...prev,
        confirmPassword: value !== signupForm.confirmPassword ? 'Passwords do not match.' : '',
      }));
    }
    setSignupErrors(prev => ({ ...prev, [field]: err }));
  };

  // ── Submit Login
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    // Final client-side validation sweep
    const errs = {
      email: validateEmail(loginForm.email, allowedDomains),
      password: validatePassword(loginForm.password),
    };
    setLoginErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginForm.email, password: loginForm.password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setLoginErrors(data.errors);
        else setServerError(data.error || 'Login failed. Please try again.');
        return;
      }
      storeAuth(data.user, data.token);
      onAuthSuccess(data.user);
    } catch {
      setServerError('Network error. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Submit Signup
  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errs = {
      name: validateName(signupForm.name),
      email: validateEmail(signupForm.email, allowedDomains),
      password: validatePassword(signupForm.password),
      confirmPassword: signupForm.confirmPassword !== signupForm.password ? 'Passwords do not match.' : '',
    };
    setSignupErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signupForm),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setSignupErrors(data.errors);
        else setServerError(data.error || 'Signup failed. Please try again.');
        return;
      }
      storeAuth(data.user, data.token);
      onAuthSuccess(data.user);
    } catch {
      setServerError('Network error. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Password strength meter
  const getPasswordStrength = (pwd) => {
    if (!pwd) return null;
    if (pwd.length < 6) return { label: 'Too short', color: '#ff0055', pct: 15 };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 1) return { label: 'Weak', color: '#ff6b35', pct: 30 };
    if (score === 2) return { label: 'Fair', color: '#ffd700', pct: 60 };
    if (score === 3) return { label: 'Strong', color: '#03dac5', pct: 80 };
    return { label: 'Very Strong', color: '#00ff88', pct: 100 };
  };

  const pwdStrength = mode === 'signup' ? getPasswordStrength(signupForm.password) : null;

  return (
    <div style={styles.overlay}>
      {/* Background animated shapes */}
      <div style={styles.bgCircle1}></div>
      <div style={styles.bgCircle2}></div>
      <div style={styles.bgTriangle}></div>

      <div style={styles.card}>
        {/* Logo */}
        <div style={styles.logo}>
          <span style={{ color: '#03dac5', textShadow: '0 0 10px rgba(3,218,197,0.6)' }}>○</span>
          {' '}SkillSwap{' '}
          <span style={{ color: '#ff0055', textShadow: '0 0 10px rgba(255,0,85,0.6)' }}>△</span>
          {' '}
          <span style={{ color: '#ffd700', textShadow: '0 0 10px rgba(255,215,0,0.6)' }}>□</span>
        </div>

        <p style={styles.tagline}>
          {mode === 'login'
            ? 'Sign in to your SkillSwap account'
            : 'Create your peer exchange profile'}
        </p>

        {/* Domain badge */}
        {allowedDomains.length > 0 && (
          <div style={styles.domainBadge}>
            🔒 Restricted to:{' '}
            {allowedDomains.map(d => (
              <span key={d} style={styles.domainChip}>@{d}</span>
            ))}
          </div>
        )}

        {/* Tab Toggle */}
        <div style={styles.tabRow}>
          <button
            style={{ ...styles.tab, ...(mode === 'login' ? styles.tabActive : {}) }}
            onClick={() => { setMode('login'); setServerError(''); setLoginErrors({}); }}
          >
            Log In
          </button>
          <button
            style={{ ...styles.tab, ...(mode === 'signup' ? styles.tabActive : {}) }}
            onClick={() => { setMode('signup'); setServerError(''); setSignupErrors({}); }}
          >
            Sign Up
          </button>
        </div>

        {/* Server error banner */}
        {serverError && (
          <div style={styles.errorBanner}>
            ⚠️ {serverError}
          </div>
        )}

        {/* ── LOGIN FORM */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} noValidate>
            <FieldGroup
              id="login-email"
              label="Institutional Email"
              type="email"
              placeholder="yourname@acropolis.in"
              value={loginForm.email}
              onChange={v => handleLoginChange('email', v)}
              error={loginErrors.email}
              icon="✉️"
            />

            <FieldGroup
              id="login-password"
              label="Password"
              type={showLoginPwd ? 'text' : 'password'}
              placeholder="Enter your password"
              value={loginForm.password}
              onChange={v => handleLoginChange('password', v)}
              error={loginErrors.password}
              icon="🔒"
              suffix={
                <button type="button" style={styles.eyeBtn} onClick={() => setShowLoginPwd(p => !p)}>
                  {showLoginPwd ? '🙈' : '👁️'}
                </button>
              }
            />

            <button type="submit" style={styles.submitBtn} disabled={isLoading}>
              {isLoading ? <Spinner /> : 'Sign In to SkillSwap →'}
            </button>

            <p style={styles.switchText}>
              New here?{' '}
              <span style={styles.switchLink} onClick={() => setMode('signup')}>
                Create an account
              </span>
            </p>
          </form>
        )}

        {/* ── SIGNUP FORM */}
        {mode === 'signup' && (
          <form onSubmit={handleSignupSubmit} noValidate>
            <FieldGroup
              id="signup-name"
              label="Full Name"
              type="text"
              placeholder="e.g., Arjun Sharma"
              value={signupForm.name}
              onChange={v => handleSignupChange('name', v)}
              error={signupErrors.name}
              icon="👤"
            />

            <FieldGroup
              id="signup-email"
              label="Institutional Email"
              type="email"
              placeholder="yourname@acropolis.in"
              value={signupForm.email}
              onChange={v => handleSignupChange('email', v)}
              error={signupErrors.email}
              icon="✉️"
              hint={allowedDomains.length > 0
                ? `Use your college email ending with ${allowedDomains.map(d => `@${d}`).join(' or ')}`
                : undefined}
            />

            <FieldGroup
              id="signup-password"
              label="Password"
              type={showSignupPwd ? 'text' : 'password'}
              placeholder="Min. 6 characters"
              value={signupForm.password}
              onChange={v => handleSignupChange('password', v)}
              error={signupErrors.password}
              icon="🔒"
              suffix={
                <button type="button" style={styles.eyeBtn} onClick={() => setShowSignupPwd(p => !p)}>
                  {showSignupPwd ? '🙈' : '👁️'}
                </button>
              }
            >
              {/* Password strength bar */}
              {pwdStrength && (
                <div style={{ marginTop: '6px' }}>
                  <div style={styles.strengthBar}>
                    <div style={{
                      ...styles.strengthFill,
                      width: `${pwdStrength.pct}%`,
                      background: pwdStrength.color,
                      boxShadow: `0 0 8px ${pwdStrength.color}`,
                    }} />
                  </div>
                  <span style={{ fontSize: '11px', color: pwdStrength.color, fontWeight: 600 }}>
                    {pwdStrength.label}
                  </span>
                </div>
              )}
            </FieldGroup>

            <FieldGroup
              id="signup-confirm"
              label="Confirm Password"
              type={showConfirmPwd ? 'text' : 'password'}
              placeholder="Re-enter your password"
              value={signupForm.confirmPassword}
              onChange={v => handleSignupChange('confirmPassword', v)}
              error={signupErrors.confirmPassword}
              icon="✅"
              suffix={
                <button type="button" style={styles.eyeBtn} onClick={() => setShowConfirmPwd(p => !p)}>
                  {showConfirmPwd ? '🙈' : '👁️'}
                </button>
              }
            />

            <button type="submit" style={styles.submitBtn} disabled={isLoading}>
              {isLoading ? <Spinner /> : 'Create Account →'}
            </button>

            <p style={styles.switchText}>
              Already have an account?{' '}
              <span style={styles.switchLink} onClick={() => setMode('login')}>
                Sign in
              </span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── Reusable Field Component ───────────────────────────────
function FieldGroup({ id, label, type, placeholder, value, onChange, error, icon, suffix, hint, children }) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);

  return (
    <div style={{ marginBottom: '20px' }}>
      <label htmlFor={id} style={styles.label}>{label}</label>
      <div style={{
        ...styles.inputWrapper,
        borderColor: hasError ? '#ff0055' : focused ? '#03dac5' : 'rgba(255,255,255,0.08)',
        boxShadow: hasError ? '0 0 0 2px rgba(255,0,85,0.15)' : focused ? '0 0 0 2px rgba(3,218,197,0.15)' : 'none',
      }}>
        <span style={styles.inputIcon}>{icon}</span>
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
          autoComplete={type === 'password' ? 'current-password' : undefined}
        />
        {suffix}
      </div>
      {hint && !error && <p style={styles.hint}>{hint}</p>}
      {error && (
        <p style={styles.errorMsg}>
          <span style={{ marginRight: '4px' }}>⚠️</span>{error}
        </p>
      )}
      {children}
    </div>
  );
}

// ─── Spinner ────────────────────────────────────────────────
function Spinner() {
  return (
    <span style={{
      display: 'inline-block',
      width: '16px',
      height: '16px',
      border: '2px solid rgba(255,255,255,0.3)',
      borderTopColor: '#fff',
      borderRadius: '50%',
      animation: 'spin 0.6s linear infinite',
    }} />
  );
}

// ─── Styles ─────────────────────────────────────────────────
const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'radial-gradient(ellipse at 20% 50%, rgba(255,0,85,0.07) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(3,218,197,0.07) 0%, transparent 60%), #08090c',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    fontFamily: "'Outfit', sans-serif",
    overflow: 'hidden',
  },
  bgCircle1: {
    position: 'absolute',
    width: '500px',
    height: '500px',
    borderRadius: '50%',
    border: '1px solid rgba(3,218,197,0.06)',
    top: '-100px',
    left: '-150px',
    pointerEvents: 'none',
  },
  bgCircle2: {
    position: 'absolute',
    width: '400px',
    height: '400px',
    borderRadius: '50%',
    border: '1px solid rgba(255,0,85,0.06)',
    bottom: '-80px',
    right: '-100px',
    pointerEvents: 'none',
  },
  bgTriangle: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderLeft: '120px solid transparent',
    borderRight: '120px solid transparent',
    borderBottom: '200px solid rgba(255,215,0,0.025)',
    top: '60%',
    left: '10%',
    pointerEvents: 'none',
  },
  card: {
    background: 'rgba(18, 19, 24, 0.95)',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: '20px',
    padding: '40px 44px',
    width: '100%',
    maxWidth: '460px',
    boxShadow: '0 25px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)',
    backdropFilter: 'blur(20px)',
    position: 'relative',
  },
  logo: {
    fontFamily: "'Orbitron', sans-serif",
    fontSize: '22px',
    fontWeight: 900,
    letterSpacing: '2px',
    color: '#f5f6f8',
    textAlign: 'center',
    marginBottom: '8px',
  },
  tagline: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: '14px',
    marginBottom: '20px',
  },
  domainBadge: {
    background: 'rgba(3,218,197,0.05)',
    border: '1px solid rgba(3,218,197,0.15)',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '12px',
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: '20px',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    alignItems: 'center',
    justifyContent: 'center',
  },
  domainChip: {
    background: 'rgba(3,218,197,0.1)',
    color: '#03dac5',
    padding: '2px 8px',
    borderRadius: '4px',
    fontWeight: 600,
    fontFamily: "'Orbitron', sans-serif",
    fontSize: '11px',
    letterSpacing: '0.5px',
  },
  tabRow: {
    display: 'flex',
    background: 'rgba(0,0,0,0.3)',
    padding: '4px',
    borderRadius: '10px',
    marginBottom: '28px',
    border: '1px solid rgba(255,255,255,0.04)',
  },
  tab: {
    flex: 1,
    background: 'none',
    border: 'none',
    color: '#6b7280',
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 500,
    fontSize: '14px',
    padding: '9px',
    cursor: 'pointer',
    borderRadius: '7px',
    transition: 'all 0.2s ease',
  },
  tabActive: {
    background: '#ff0055',
    color: '#fff',
    boxShadow: '0 0 12px rgba(255,0,85,0.4)',
  },
  label: {
    display: 'block',
    fontSize: '11px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
    color: '#9ca3af',
    marginBottom: '8px',
  },
  inputWrapper: {
    display: 'flex',
    alignItems: 'center',
    background: 'rgba(255,255,255,0.03)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '10px',
    padding: '0 14px',
    transition: 'all 0.2s ease',
  },
  inputIcon: {
    fontSize: '14px',
    marginRight: '10px',
    userSelect: 'none',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    background: 'none',
    border: 'none',
    outline: 'none',
    color: '#f5f6f8',
    fontFamily: "'Outfit', sans-serif",
    fontSize: '14px',
    padding: '12px 0',
  },
  eyeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '16px',
    padding: '4px',
    flexShrink: 0,
    lineHeight: 1,
  },
  errorMsg: {
    margin: '6px 0 0',
    fontSize: '12px',
    color: '#ff0055',
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
  },
  hint: {
    margin: '6px 0 0',
    fontSize: '12px',
    color: '#6b7280',
    lineHeight: 1.4,
  },
  strengthBar: {
    width: '100%',
    height: '4px',
    background: 'rgba(255,255,255,0.05)',
    borderRadius: '2px',
    overflow: 'hidden',
    marginBottom: '4px',
  },
  strengthFill: {
    height: '100%',
    borderRadius: '2px',
    transition: 'width 0.3s ease, background 0.3s ease',
  },
  submitBtn: {
    width: '100%',
    padding: '13px',
    background: 'linear-gradient(135deg, #ff0055, #cc0044)',
    border: 'none',
    borderRadius: '10px',
    color: '#fff',
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 700,
    fontSize: '15px',
    cursor: 'pointer',
    marginTop: '8px',
    transition: 'all 0.2s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    boxShadow: '0 4px 16px rgba(255,0,85,0.3)',
  },
  errorBanner: {
    background: 'rgba(255,0,85,0.08)',
    border: '1px solid rgba(255,0,85,0.25)',
    borderRadius: '8px',
    padding: '10px 14px',
    color: '#ff6b8a',
    fontSize: '13px',
    marginBottom: '16px',
  },
  switchText: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: '13px',
    marginTop: '20px',
  },
  switchLink: {
    color: '#03dac5',
    cursor: 'pointer',
    fontWeight: 600,
    textDecoration: 'underline',
    textUnderlineOffset: '3px',
  },
};
