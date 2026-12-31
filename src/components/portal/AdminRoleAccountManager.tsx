import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Copy, KeyRound, Pencil, Plus, RefreshCw, UserCheck, Users, X } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { UserProfile } from '../../lib/types.ts';
import { humanize, statusColorClass } from '../../lib/utils.ts';
import { useToast } from '../ui/Toast.tsx';

export const AIF_DEPARTMENTS = [
  'IT',
  'CSE',
  'ECE',
  'EEE',
  'Mechanical',
  'Civil',
  'AI & Data Science',
  'Biomedical',
  'Chemical',
  'MBA',
  'Science & Humanities',
  'Administration',
  'Other',
];

interface AdminRoleAccountManagerProps {
  role: 'evaluator' | 'mentor';
}

/**
 * Streamlined Admin account manager for Evaluators and Mentors.
 * Strictly contains the 5 requested fields: Name, Department, Role/Designation, Email ID, Password.
 * Provisions real Firebase Auth accounts without storing plaintext passwords in PostgreSQL.
 */
export function AdminRoleAccountManager({ role }: AdminRoleAccountManagerProps) {
  const { notify } = useToast();
  const isMentor = role === 'mentor';
  const label = isMentor ? 'Mentor' : 'Evaluator';

  const [accounts, setAccounts] = useState<UserProfile[]>([]);
  const [mentorProfiles, setMentorProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('IT');
  const [designation, setDesignation] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [resetLinkResult, setResetLinkResult] = useState<{ email: string; link: string } | null>(null);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, mRes] = await Promise.all([
        authFetch('/api/admin/users'),
        isMentor ? authFetch('/api/mentors') : Promise.resolve(null),
      ]);
      if (uRes.ok) {
        const allUsers = ((await uRes.json()).users || []) as UserProfile[];
        const filtered = allUsers.filter((u) => {
          const roles = Array.isArray(u.roles) ? u.roles : [];
          return isMentor
            ? roles.includes('mentor') || u.category === 'mentor'
            : roles.includes('evaluator') || roles.includes('committee_member') || u.category === 'evaluator';
        });
        setAccounts(filtered);
      }
      if (mRes && mRes.ok) {
        setMentorProfiles(((await mRes.json()).mentors) || []);
      }
    } catch {
      notify(`Could not load ${label.toLowerCase()} accounts.`, 'error');
    } finally {
      setLoading(false);
    }
  }, [isMentor, label, notify]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const resetForm = () => {
    setEditingId(null);
    setFullName('');
    setDepartment('IT');
    setDesignation('');
    setEmail('');
    setPassword('');
    setShowPwd(false);
  };

  const generateStrongPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    const arr = new Uint32Array(12);
    crypto.getRandomValues(arr);
    let out = '';
    for (let i = 0; i < arr.length; i++) out += chars[arr[i] % chars.length];
    setPassword(out);
    setShowPwd(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      notify('Name and Email ID are required.', 'error');
      return;
    }
    if (editingId === null && password.trim().length < 8) {
      notify('Please enter a password of at least 8 characters.', 'error');
      return;
    }
    if (editingId !== null && password.trim() && password.trim().length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }

    setSaving(true);
    setResetLinkResult(null);
    try {
      if (editingId === null) {
        const res = await authFetch('/api/admin/create-account', {
          method: 'POST',
          body: JSON.stringify({
            role,
            fullName: fullName.trim(),
            department: department.trim(),
            designation: designation.trim() || label,
            email: email.trim().toLowerCase(),
            password: password.trim(),
            expertise: department.trim(),
            organization: 'Agni Incubation Foundation',
            status: 'active',
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          notify(json.error || `Could not create ${label.toLowerCase()} account.`, 'error');
          return;
        }
        if (json.resetLink) {
          setResetLinkResult({ email: email.trim().toLowerCase(), link: json.resetLink });
        }
        notify(
          json.authLinked
            ? `${label} account created with active login credentials.`
            : `${label} profile saved (${json.authWarning || 'check auth status'}).`,
          json.authLinked ? 'success' : 'info',
        );
      } else {
        const payload: Record<string, string> = {
          fullName: fullName.trim(),
          department: department.trim(),
          designation: designation.trim() || label,
          email: email.trim().toLowerCase(),
        };
        if (password.trim()) payload.password = password.trim();
        const res = await authFetch(`/api/admin/users/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          notify(json.error || `Could not update ${label.toLowerCase()}.`, 'error');
          return;
        }
        notify(`${label} account updated successfully.`, 'success');
      }
      resetForm();
      await loadAccounts();
    } catch {
      notify('Network error saving account.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (acc: UserProfile) => {
    setEditingId(acc.id);
    setFullName(acc.fullName || '');
    setDepartment(AIF_DEPARTMENTS.includes(acc.department || '') ? acc.department! : acc.department || 'Other');
    setDesignation(acc.designation || '');
    setEmail(acc.email || '');
    setPassword('');
    setShowPwd(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleStatus = async (acc: UserProfile) => {
    const nextStatus = acc.status === 'active' ? 'suspended' : 'active';
    const res = await authFetch(`/api/admin/users/${acc.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      notify('Could not update account status.', 'error');
      return;
    }
    notify(`${acc.fullName} is now ${nextStatus === 'active' ? 'Active' : 'Inactive'}.`, 'success');
    await loadAccounts();
  };

  const sendResetLink = async (acc: UserProfile) => {
    const res = await authFetch(`/api/admin/users/${acc.id}/reset-credentials`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'Could not generate reset link.', 'error');
      return;
    }
    if (json.resetLink) {
      setResetLinkResult({ email: acc.email, link: json.resetLink });
      notify(`Password reset link generated for ${acc.email}.`, 'success');
    } else {
      notify('Credentials refreshed.', 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-navy-900 tracking-tight">
            {label} Management
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            {isMentor
              ? 'Create and manage Mentor login accounts. Active mentors automatically appear in the Incubator application form.'
              : 'Create and manage Evaluator login accounts. Evaluators access only applications explicitly assigned to them.'}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAccounts}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-ink-secondary bg-surface border border-hairline rounded-lg hover:bg-surface-muted cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Create / Edit Form — Strictly 5 Fields */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-hairline border-l-4 border-l-navy-900 rounded-2xl p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center shrink-0">
              {isMentor ? <UserCheck className="w-4 h-4" /> : <Users className="w-4 h-4" />}
            </div>
            <h3 className="font-display text-sm font-bold text-navy-900">
              {editingId !== null ? `Edit ${label} Account` : `Create ${label} Account`}
            </h3>
          </div>
          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-navy-900 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Name *</label>
            <input
              required
              placeholder={`Enter ${label.toLowerCase()} full name`}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Department *</label>
            <select
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            >
              {AIF_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Role / Designation *</label>
            <input
              required
              placeholder={isMentor ? 'e.g. Associate Professor / Industry Mentor' : 'e.g. Assistant Professor / Jury Member'}
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Email ID *</label>
            <input
              required
              type="email"
              placeholder={`${label.toLowerCase()}@act.edu.in`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-ink-secondary">
                {editingId !== null ? 'Password (leave blank to keep current)' : 'Password *'}
              </label>
              <button
                type="button"
                onClick={generateStrongPassword}
                className="text-[11px] font-bold text-royal-600 hover:underline cursor-pointer"
              >
                Generate Strong Password
              </button>
            </div>
            <div className="flex gap-2">
              <input
                required={editingId === null}
                type={showPwd ? 'text' : 'password'}
                minLength={8}
                placeholder={editingId !== null ? 'New password (min 8 chars, optional)' : 'Min 8 characters'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 px-3 py-2 text-sm font-mono border border-hairline rounded-lg bg-surface"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="px-3 py-2 text-xs font-semibold text-navy-900 bg-surface-muted border border-hairline rounded-lg cursor-pointer shrink-0"
              >
                {showPwd ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-navy-900 hover:bg-navy-800 rounded-lg disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {saving
              ? 'Saving...'
              : editingId !== null
                ? `Save ${label} Changes`
                : `Create ${label}`}
          </button>
        </div>
      </form>

      {resetLinkResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
          <div className="min-w-0">
            <p className="font-bold">Activation / Password Reset Link for {resetLinkResult.email}</p>
            <p className="font-mono text-[11px] truncate max-w-xl mt-0.5">{resetLinkResult.link}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(resetLinkResult.link);
                notify('Link copied to clipboard.', 'success');
              } catch {
                notify('Could not copy link.', 'error');
              }
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-emerald-300 rounded-lg font-bold text-emerald-800 cursor-pointer shrink-0"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Link
          </button>
        </div>
      )}

      {/* Accounts List */}
      <div className="bg-surface border border-hairline rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">
            {label} Accounts ({accounts.length})
          </h3>
          {isMentor && (
            <span className="text-xs text-ink-muted">
              {mentorProfiles.filter((m) => m.isActive !== false).length} active in application form
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[680px]">
            <thead className="bg-surface-muted text-xs text-ink-secondary">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Role / Designation</th>
                <th className="px-4 py-3">Email ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {accounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-3 font-semibold text-navy-900">{acc.fullName}</td>
                  <td className="px-4 py-3 text-xs text-ink-secondary">{acc.department || '—'}</td>
                  <td className="px-4 py-3 text-xs text-ink-secondary">{acc.designation || label}</td>
                  <td className="px-4 py-3 font-mono text-xs text-navy-900">{acc.email}</td>
                  <td className={`px-4 py-3 text-xs font-bold ${statusColorClass(acc.status)}`}>
                    {acc.status === 'active' ? 'Active' : humanize(acc.status)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => startEdit(acc)}
                      className="inline-flex items-center gap-1 font-semibold text-royal-600 hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => sendResetLink(acc)}
                      className="inline-flex items-center gap-1 font-semibold text-navy-900 hover:underline cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Reset Link
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(acc)}
                      className={`font-semibold hover:underline cursor-pointer ${
                        acc.status === 'active' ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {acc.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && accounts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                    No {label.toLowerCase()} accounts created yet. Use the form above to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
