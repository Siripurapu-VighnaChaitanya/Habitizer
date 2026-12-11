import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DEMO_MODE_ENABLED, useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import { GoogleIcon, SparklesIcon } from '../components/Icons';
import '../styles/login.css';

function createParticles() {
  return Array.from({ length: 20 }, (_, i) => ({
    id: i,
    delay: `${(Math.random() * 4).toFixed(2)}s`,
    duration: `${(4 + Math.random() * 5).toFixed(2)}s`,
    x: `${(Math.random() * 100).toFixed(1)}%`,
    y: `${(Math.random() * 100).toFixed(1)}%`,
    size: `${(2 + Math.random() * 4).toFixed(1)}px`,
  }));
}

function OrbitRing({ radius, duration, color }) {
  return (
    <div
      className="login-orbit-ring"
      style={{
        width: radius * 2,
        height: radius * 2,
        marginLeft: -radius,
        marginTop: -radius,
        borderColor: `${color}20`,
        '--o-duration': `${duration}s`,
      }}
    >
      <div
        className="login-orbit-dot"
        style={{
          background: color,
          boxShadow: `0 0 12px ${color}, 0 0 24px ${color}`,
        }}
      />
    </div>
  );
}

export default function LoginPage() {
  const { signIn, signUp, signInWithGoogle, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const particles = useMemo(() => createParticles(), []);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
    const errDesc =
      queryParams.get('error_description') ||
      hashParams.get('error_description') ||
      queryParams.get('error') ||
      hashParams.get('error');
    const infoMsg = queryParams.get('message');
    if (errDesc) {
      setMessage({ type: 'error', text: errDesc });
    } else if (infoMsg) {
      setMessage({ type: 'info', text: infoMsg });
    }
  }, [location.search, location.hash]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);

    const cleanEmail = email.trim();
    try {
      if (activeTab === 'signin') {
        const { error } = await signIn(cleanEmail, password);
        if (error) {
          setMessage({ type: 'error', text: error.message });
        } else {
          navigate('/dashboard', { replace: true });
        }
      } else {
        const { data, error } = await signUp(cleanEmail, password);
        if (error) {
          setMessage({ type: 'error', text: error.message });
        } else if (data?.session) {
          navigate('/dashboard', { replace: true });
        } else if (data?.user?.identities && data.user.identities.length === 0) {
          setMessage({
            type: 'error',
            text: 'An account with this email already exists. Please sign in.',
          });
        } else {
          setMessage({
            type: 'info',
            text: 'Check your email to confirm your account, then sign in.',
          });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setMessage(null);
    setSubmitting(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setMessage({ type: 'error', text: error.message });
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      {/* Animated background mesh */}
      <div className="login-mesh-layer">
        <div className="login-orb login-orb-1" />
        <div className="login-orb login-orb-2" />
        <div className="login-orb login-orb-3" />
      </div>

      {/* Floating particles */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="login-particle"
          style={{
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            '--p-duration': p.duration,
            '--p-delay': p.delay,
          }}
        />
      ))}

      {/* Grid lines overlay */}
      <div className="login-grid-overlay" />

      {/* Orbit rings */}
      <div className="login-orbit-layer">
        <OrbitRing radius={380} duration={30} color="#00f0ff" />
        <OrbitRing radius={500} duration={45} color="#b026ff" />
        <OrbitRing radius={280} duration={20} color="#39ff14" />
      </div>

      {/* Main Card */}
      <div className="login-card-wrap">
        <div className="login-card-glow" />

        <div className="login-card">
          <div className="login-shimmer-top" />
          <div className="login-corner-glow-tl" />
          <div className="login-corner-glow-br" />

          <div className="login-card-inner">
            {/* Logo / Brand */}
            <div className="login-brand">
              <div className="login-logo-wrap">
                <div className="login-logo-tilt">
                  <div className="login-logo-box">
                    <BrandLogo size={38} />
                  </div>
                  <div className="login-logo-dot" />
                </div>
              </div>

              <h1 className="login-title">Habitizer</h1>
              <p className="login-subtitle">Master your habits. Elevate every day.</p>
            </div>

            {/* Message Banner */}
            {message && (
              <div className={`login-message ${message.type}`}>{message.text}</div>
            )}

            {/* Tab Switcher */}
            <div className="login-tabs">
              <div className={`login-tab-pill ${activeTab === 'signup' ? 'signup' : ''}`} />
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signin');
                  setMessage(null);
                }}
                className={`login-tab-btn ${activeTab === 'signin' ? 'active' : ''}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signup');
                  setMessage(null);
                }}
                className={`login-tab-btn ${activeTab === 'signup' ? 'active' : ''}`}
              >
                Create Account
              </button>
            </div>

            {/* Form */}
            <form className="login-form" onSubmit={handleSubmit}>
              <div className="login-field-email">
                <label className="login-label">Email</label>
                <input
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="login-input cyan-focus"
                />
              </div>

              <div className="login-field-password">
                <label className="login-label">Password</label>
                <input
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="login-input purple-focus"
                />
              </div>

              <div className="login-submit-wrap">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`login-btn-primary ${activeTab}`}
                >
                  <div className="login-btn-hover-overlay" />
                  {submitting ? (
                    <span className="login-btn-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="login-spinner" />
                      <span>Processing...</span>
                    </span>
                  ) : (
                    <span className="login-btn-label">
                      {activeTab === 'signin' ? 'Sign In →' : 'Create Account →'}
                    </span>
                  )}
                </button>
              </div>

              {/* Divider */}
              <div className="login-divider">
                <div className="login-divider-line" />
                <div className="login-divider-text-wrap">
                  <span className="login-divider-text">or</span>
                </div>
              </div>

              {/* Google OAuth */}
              <div className="login-google-wrap">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={submitting}
                  className="login-btn-google"
                >
                  <GoogleIcon size={18} />
                  <span>Continue with Google</span>
                </button>
              </div>

              {DEMO_MODE_ENABLED && (
                <div className="login-google-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      enterDemoMode();
                      navigate('/dashboard');
                    }}
                    className="login-btn-google"
                    style={{
                      borderColor: 'rgba(0, 240, 255, 0.3)',
                      background: 'rgba(0, 240, 255, 0.08)',
                      color: '#00f0ff',
                      fontWeight: 700,
                    }}
                  >
                    <SparklesIcon size={16} />
                    <span>Enter Demo Profile →</span>
                  </button>
                </div>
              )}
            </form>

            {/* Footer */}
            <p className="login-footer">
              By continuing, you agree to our{' '}
              <span className="login-footer-link">Terms</span> &amp;{' '}
              <span className="login-footer-link">Privacy Policy</span>
            </p>
          </div>

          <div className="login-shimmer-bottom" />
        </div>
      </div>
    </div>
  );
}
