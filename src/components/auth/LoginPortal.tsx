import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  QrCode,
  Rocket,
  UserCheck,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { resetPassword, signInWithEmail } from '../../lib/firebase.ts';
import { getCanonicalRole, type CanonicalRole, type UserProfile } from '../../lib/types.ts';
import { AIF_LOGO_PATH } from '../ui/LoadingScreen.tsx';
import { useToast } from '../ui/Toast.tsx';

interface LoginPortalProps {
  currentUser: UserProfile | null;
  onAuthenticated: () => Promise<UserProfile | null>;
  onOpenIncubatorApply: () => void;
  onOpenVisitorRegister: () => void;
  onOpenAdminLogin: () => void;
  onOpenPortal: () => void;
  onBack: () => void;
}

type RoleCardId = Exclude<CanonicalRole, 'admin'>;

const ROLE_CARDS: {
  id: RoleCardId;
  title: string;
  subtitle: string;
  icon: typeof Rocket;
  badge?: string;
  accent: string;
}[] = [
  {
    id: 'incubator',
    title: 'Incubator',
    subtitle: 'Students, Startups & Founders',
    icon: Rocket,
    badge: 'Registration Open',
    accent: 'from-[#1E5086] to-[#164473]',
  },
  {
    id: 'evaluator',
    title: 'Evaluator',
    subtitle: 'Assigned Reviews & Scoring',
    icon: ClipboardCheck,
    badge: 'Admin Issued',
    accent: 'from-[#164473] to-[#215994]',
  },
  {
    id: 'mentor',
    title: 'Mentor',
    subtitle: 'Guidance & Startup Sessions',
    icon: UserCheck,
    badge: 'Admin Issued',
    accent: 'from-[#1E5086] to-[#0F355C]',
  },
  {
    id: 'visitor',
    title: 'Visitor',
    subtitle: 'Gate Pass & Visit Status',
    icon: Users,
    badge: 'QR Pass',
    accent: 'from-[#215994] to-[#164473]',
  },
];

export function LoginPortal({
  currentUser,
  onAuthenticated,
  onOpenIncubatorApply,
  onOpenVisitorRegister,
  onOpenAdminLogin,
  onOpenPortal,
  onBack,
}: LoginPortalProps) {
  const { notify } = useToast();
  const [selectedRole, setSelectedRole] = useState<RoleCardId | null>(null);
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const selectedMeta = ROLE_CARDS.find((r) => r.id === selectedRole) || null;

  const verifySelectedRoleRedirect = (user: UserProfile | null) => {
    if (!user) return;
    const actual = getCanonicalRole(user.roles);
    if (selectedRole && (selectedRole === 'evaluator' || selectedRole === 'mentor') && actual !== selectedRole && actual !== 'admin') {
      setErrorMsg(
        `This account is registered under the ${actual.toUpperCase()} role, not ${selectedRole.toUpperCase()}. Redirecting to your authorized dashboard.`,
      );
      notify(`Opening your authorized ${actual} dashboard.`, 'info');
      return;
    }
    notify(`Welcome back, ${user.fullName}.`, 'success');
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setBusy(true);
    try {
      await signInWithEmail(email, password);
      const user = await onAuthenticated();
      verifySelectedRoleRedirect(user);
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setErrorMsg('Invalid email or password. Please try again or reset your password.');
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg('Too many attempts. Please wait a moment and try again.');
      } else {
        setErrorMsg('Could not sign in. Please verify your email and password.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setResetSent(false);
    setBusy(true);
    try {
      await resetPassword(email);
      setResetSent(true);
      notify('Password reset link sent to your email address.', 'success');
    } catch {
      setErrorMsg('Could not send reset email. Check the email address and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9FC] flex flex-col">
      {/* Compact Header with Separate Admin Login Option */}
      <header className="bg-white border-b border-hairline sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button onClick={onBack} className="flex items-center gap-2.5 text-left cursor-pointer">
            <img
              src={AIF_LOGO_PATH}
              alt="Agni Incubation Foundation"
              referrerPolicy="no-referrer"
              className="w-9 h-9 object-contain"
            />
            <div>
              <span className="font-bold text-sm sm:text-base text-navy-900 block leading-tight">
                Agni Incubation Foundation
              </span>
              <span className="text-[11px] text-ink-muted block leading-tight">
                Portal Sign In
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#1E5086] hover:bg-[#164473] rounded-lg transition-colors cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#FFCC00]" />
              Admin Login
            </button>
            <button
              type="button"
              onClick={onBack}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-navy-900 hover:text-royal-600 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col justify-center">
        {currentUser && (
          <div className="mb-6 p-4 rounded-2xl bg-white border border-emerald-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-700">Signed in as</p>
              <p className="text-sm font-bold text-navy-900 truncate">
                {currentUser.fullName} · {getCanonicalRole(currentUser.roles).toUpperCase()} Dashboard
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPortal}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
            >
              Open My Dashboard
            </button>
          </div>
        )}

        {!selectedRole ? (
          <div className="space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1E5086] tracking-tight">
                Select Your Portal Role
              </h1>
              <p className="text-sm text-ink-secondary">
                Choose your role to sign in to the Agni Incubation Foundation workspace.
              </p>
            </div>

            {/* EXACTLY FOUR ROLE-SELECTION CARDS (plus separate Admin Login above) */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setSelectedRole(card.id);
                      setMode('login');
                      setErrorMsg('');
                    }}
                    className="group bg-white border border-hairline hover:border-[#1E5086] rounded-2xl p-6 text-left shadow-sm hover:shadow-lg transition-all duration-200 flex flex-col justify-between gap-5 cursor-pointer relative overflow-hidden"
                  >
                    <div className="absolute top-0 inset-x-0 h-1 bg-[#FFCC00] opacity-80 group-hover:opacity-100" />
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        {card.badge && (
                          <span className="text-[10px] font-bold text-[#1E5086] bg-[#EFF5FB] border border-[#D4E2F1] px-2 py-0.5 rounded-md">
                            {card.badge}
                          </span>
                        )}
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-[#1E5086] group-hover:text-[#164473]">
                          {card.title}
                        </h2>
                        <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                          {card.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold text-[#1E5086] pt-3 border-t border-hairline">
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-white border border-hairline rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="text-xs text-ink-secondary">
                <strong className="text-[#1E5086]">Authorized Administrator?</strong> Use the separate{' '}
                <span className="font-semibold text-[#C8102E]">Admin Login</span> for centralized system management.
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onOpenVisitorRegister}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-navy-900 bg-[#FFCC00] hover:bg-gold-500 rounded-lg cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Visitor Registration
                </button>
                <button
                  type="button"
                  onClick={onOpenAdminLogin}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#1E5086] border border-[#1E5086] hover:bg-[#EFF5FB] rounded-lg cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Admin Login
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-md w-full mx-auto">
            <button
              type="button"
              onClick={() => {
                setSelectedRole(null);
                setErrorMsg('');
                setMode('login');
              }}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#1E5086] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Role Selection
            </button>

            <section className="bg-white border border-hairline rounded-2xl shadow-md overflow-hidden">
              <div className="bg-gradient-to-r from-[#1E5086] to-[#164473] px-6 py-5 text-white border-b-4 border-[#FFCC00]">
                <p className="text-[11px] font-bold text-[#FFCC00]">
                  {selectedMeta?.title} Portal
                </p>
                <h1 className="text-xl font-bold mt-1">
                  {mode === 'login' ? `${selectedMeta?.title} Sign In` : 'Reset Password'}
                </h1>
                <p className="text-xs text-white/85 mt-0.5">{selectedMeta?.subtitle}</p>
              </div>

              <div className="p-6 space-y-5">
                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {errorMsg}
                  </div>
                )}

                {mode === 'login' ? (
                  <>
                    <form onSubmit={handleEmailLogin} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-navy-900 mb-1.5">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@act.edu.in"
                            className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-hairline rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E5086]/25"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-bold text-navy-900">Password</label>
                          <button
                            type="button"
                            onClick={() => {
                              setMode('forgot');
                              setErrorMsg('');
                              setResetSent(false);
                            }}
                            className="text-xs font-semibold text-[#1E5086] hover:underline cursor-pointer"
                          >
                            Forgot Password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full pl-9 pr-10 py-2.5 text-sm border border-hairline rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E5086]/25"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label="Toggle password visibility"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-navy-900"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full py-2.5 text-sm font-bold text-white bg-[#1E5086] hover:bg-[#164473] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        {busy ? 'Signing in...' : `Sign In as ${selectedMeta?.title}`}
                      </button>
                    </form>

                    {/* Role-specific guidance */}
                    {selectedRole === 'incubator' && (
                      <div className="p-3.5 rounded-xl bg-[#F6F9FC] border border-hairline text-xs text-center space-y-2">
                        <p className="text-ink-secondary">
                          New applicant? Apply under Agni Students, Other College Students, Existing Company, or New Founder.
                        </p>
                        <button
                          type="button"
                          onClick={onOpenIncubatorApply}
                          className="w-full py-2 text-xs font-bold text-navy-950 bg-[#FFCC00] hover:bg-gold-500 rounded-lg cursor-pointer"
                        >
                          Start Incubator Registration
                        </button>
                      </div>
                    )}

                    {(selectedRole === 'evaluator' || selectedRole === 'mentor') && (
                      <div className="p-3.5 rounded-xl bg-[#FEF6F6] border border-red-200 text-xs text-ink-secondary leading-relaxed">
                        <strong className="text-[#C8102E]">No public registration.</strong>{' '}
                        {selectedMeta?.title} accounts are created and activated exclusively by the AIF Admin.
                      </div>
                    )}

                    {selectedRole === 'visitor' && (
                      <div className="p-3.5 rounded-xl bg-[#F6F9FC] border border-hairline text-xs text-center space-y-2">
                        <p className="text-ink-secondary">
                          Visiting the incubation center? Register to receive your unique temporary Gate Pass QR.
                        </p>
                        <button
                          type="button"
                          onClick={onOpenVisitorRegister}
                          className="w-full py-2 text-xs font-bold text-navy-950 bg-[#FFCC00] hover:bg-gold-500 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Open Visitor Registration Form
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <form onSubmit={handleForgotSubmit} className="space-y-4">
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      Enter your registered email address to receive a password reset link.
                    </p>
                    {resetSent && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Reset link sent! Please check your inbox.
                      </div>
                    )}
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@act.edu.in"
                      className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg bg-white"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 text-sm font-bold text-white bg-[#1E5086] rounded-lg cursor-pointer"
                    >
                      {busy ? 'Sending...' : 'Send Reset Link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className="w-full py-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900 cursor-pointer"
                    >
                      ← Back to Sign In
                    </button>
                  </form>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
