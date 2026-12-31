import { useState, type FormEvent } from 'react';
import {
  Building2,
  Clock,
  Globe,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Rocket,
  Scale,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CANONICAL_ROLE_LABELS,
  getCanonicalRole,
  type CanonicalRole,
  type UserProfile,
} from '../../lib/types.ts';
import { changeMyPassword } from '../../lib/firebase.ts';
import { AIF_LOGO_PATH } from '../ui/LoadingScreen.tsx';
import { useToast } from '../ui/Toast.tsx';
import { AdminSimplifiedPortal, type MainAdminNavKey } from './AdminSimplifiedPortal.tsx';
import { EvaluatorDashboard } from './EvaluatorDashboard.tsx';
import { MentorDashboard } from './MentorDashboard.tsx';
import { UserDashboard } from './UserDashboard.tsx';
import { VisitorDashboard } from './VisitorDashboard.tsx';

interface PortalShellProps {
  user: UserProfile;
  initialMode?: CanonicalRole;
  onProfileUpdated: (u: UserProfile) => void;
  onBackHome: () => void;
  onSignOut: () => void;
  onOpenStartupApply: () => void;
}

const ADMIN_NAV: { key: MainAdminNavKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'incubator', label: 'Incubator Management', icon: Rocket },
  { key: 'mentors', label: 'Mentor Management', icon: UserCheck },
  { key: 'evaluators', label: 'Evaluator Management', icon: Scale },
  { key: 'visitors', label: 'Visitor Management', icon: QrCode },
  { key: 'attendance', label: 'Attendance', icon: Clock },
  { key: 'webpage', label: 'Web Page Management', icon: Globe },
  { key: 'facilities', label: 'Facilities Management', icon: Building2 },
];

export function PortalShell({
  user,
  onProfileUpdated,
  onBackHome,
  onSignOut,
  onOpenStartupApply,
}: PortalShellProps) {
  // Strictly ONE canonical dashboard per user role: admin | incubator | evaluator | mentor | visitor
  const canonicalRole: CanonicalRole = getCanonicalRole(user.roles);
  const { notify } = useToast();
  const [adminSection, setAdminSection] = useState<MainAdminNavKey>('incubator');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState('');

  const handleFirstLoginPasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwdError('');
    if (newPwd.length < 8) {
      setPwdError('New password must be at least 8 characters long.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('Passwords do not match.');
      return;
    }
    setPwdBusy(true);
    try {
      await changeMyPassword(newPwd);
      onProfileUpdated({ ...user, mustChangePassword: false });
      setNewPwd('');
      setConfirmPwd('');
      notify('Password updated successfully. Welcome to AIF!', 'success');
    } catch (err: any) {
      setPwdError(err?.message || 'Could not update password. Please try again.');
    } finally {
      setPwdBusy(false);
    }
  };

  const dashboardTitle = `${CANONICAL_ROLE_LABELS[canonicalRole]} Dashboard`;

  return (
    <div className="min-h-screen flex bg-[#F6F9FC] text-ink overflow-x-clip">
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#164473]/50 backdrop-blur-[2px] lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#1E5086] text-white flex flex-col transform transition-transform lg:translate-x-0 lg:static shadow-xl lg:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-white/15 flex items-center justify-between gap-2">
          <button onClick={onBackHome} className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer">
            <img
              src={AIF_LOGO_PATH}
              alt="AIF"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain bg-white rounded-md p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <span className="font-bold text-sm text-white block leading-tight truncate">
                AIF Portal
              </span>
              <span className="text-[10px] text-[#FFCC00] font-semibold block truncate">
                {CANONICAL_ROLE_LABELS[canonicalRole]}
              </span>
            </div>
          </button>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {canonicalRole === 'admin' ? (
            ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = adminSection === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => {
                    setAdminSection(item.key);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs transition-colors text-left cursor-pointer ${
                    active
                      ? 'bg-[#FFCC00] text-[#0F355C] font-bold shadow-sm'
                      : 'text-white/90 hover:bg-white/10 hover:text-white font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })
          ) : (
            <>
              <div className="px-3 py-2.5 rounded-lg bg-[#FFCC00] text-[#0F355C] text-xs font-bold flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                {dashboardTitle}
              </div>
              {canonicalRole === 'incubator' && (
                <button
                  onClick={onOpenStartupApply}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer"
                >
                  <Rocket className="w-4 h-4" /> Incubator Application
                </button>
              )}
              <button
                onClick={onBackHome}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer"
              >
                <Home className="w-4 h-4" /> Public Website
              </button>
            </>
          )}
        </nav>

        <div className="p-4 border-t border-white/15 space-y-3">
          <div className="bg-[#164473] border border-white/10 rounded-xl p-3 text-center">
            <p className="text-[11px] font-bold text-[#FFCC00]">Innovate · Incubate · Grow</p>
            <p className="text-[10px] text-white/80 mt-0.5">Agni College of Technology</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user.fullName}</p>
              <p className="text-[11px] text-[#FFCC00] truncate">
                {CANONICAL_ROLE_LABELS[canonicalRole]}
              </p>
            </div>
            <button
              onClick={onSignOut}
              aria-label="Logout"
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-[#C8102E] rounded-md shrink-0 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-hairline px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-[#1E5086] rounded-lg hover:bg-surface-muted"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-medium text-ink-secondary truncate">
              Agni Incubation Foundation /{' '}
              <span className="text-[#1E5086] font-bold">
                {canonicalRole === 'admin'
                  ? ADMIN_NAV.find((n) => n.key === adminSection)?.label || 'Admin Dashboard'
                  : dashboardTitle}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onBackHome}
              className="text-xs font-bold text-[#1E5086] hover:underline whitespace-nowrap cursor-pointer"
            >
              Public Site
            </button>
            <div className="w-8 h-8 rounded-full bg-[#1E5086] text-[#FFCC00] flex items-center justify-center text-xs font-bold">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {canonicalRole === 'admin' && (
            <AdminSimplifiedPortal section={adminSection} currentUser={user} />
          )}
          {canonicalRole === 'evaluator' && (
            <EvaluatorDashboard user={user} />
          )}
          {canonicalRole === 'mentor' && (
            <MentorDashboard user={user} />
          )}
          {canonicalRole === 'visitor' && (
            <VisitorDashboard user={user} />
          )}
          {canonicalRole === 'incubator' && (
            <UserDashboard
              user={user}
              onProfileUpdated={onProfileUpdated}
              onOpenStartupApply={onOpenStartupApply}
            />
          )}
        </main>
      </div>

      {user.mustChangePassword && (
        <div className="fixed inset-0 z-[70] bg-[#164473]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleFirstLoginPasswordChange}
            className="w-full max-w-md bg-white border border-hairline border-t-4 border-t-[#FFCC00] rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#1E5086]">
                Set Your New Password
              </h2>
              <p className="text-xs text-ink-secondary mt-1">
                Your account was provisioned with a temporary password. Choose a personal password to continue securely.
              </p>
            </div>
            {pwdError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {pwdError}
              </div>
            )}
            <div className="space-y-3">
              <input
                type="password"
                required
                minLength={8}
                placeholder="New Password (min 8 characters)"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Confirm New Password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
              />
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onSignOut}
                className="text-xs font-semibold text-ink-muted hover:text-navy-900 cursor-pointer"
              >
                Sign Out
              </button>
              <button
                type="submit"
                disabled={pwdBusy}
                className="px-5 py-2.5 text-xs font-bold text-white bg-[#1E5086] hover:bg-[#164473] rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {pwdBusy ? 'Updating...' : 'Save New Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
