import { useCallback, useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ShieldAlert,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { normalizeSafeUrl } from '../../lib/url.ts';
import type { MeetingItem, UserProfile, VisitorQrConfig } from '../../lib/types.ts';
import { formatDateTime, humanize, statusColorClass } from '../../lib/utils.ts';
import { useToast } from '../ui/Toast.tsx';

/**
 * Admin-only account provisioning card for creating Evaluator and Mentor accounts.
 * Public registration is strictly disabled for both roles.
 */
export function AdminAccountsCreatorCard({ onCreated }: { onCreated: () => void }) {
  const { notify } = useToast();
  const [role, setRole] = useState<'evaluator' | 'mentor'>('evaluator');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [organization, setOrganization] = useState('');
  const [expertise, setExpertise] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [bio, setBio] = useState('');
  const [status, setStatus] = useState<'active' | 'suspended'>('active');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createdResult, setCreatedResult] = useState<{
    email: string;
    role: string;
    tempPasswordSet: boolean;
    authCreated: boolean;
    authLinked: boolean;
    resetLink: string | null;
    authWarning: string | null;
  } | null>(null);

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let out = '';
    const arr = new Uint32Array(12);
    crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i++) out += chars[arr[i] % chars.length];
    setPassword(out);
    setShowPwd(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      notify('Full name and email address are required.', 'error');
      return;
    }
    if (password && password.length < 8) {
      notify('Temporary password must be at least 8 characters.', 'error');
      return;
    }
    if (linkedinUrl.trim() && !normalizeSafeUrl(linkedinUrl.trim())) {
      notify('Please enter a valid https:// LinkedIn profile URL.', 'error');
      return;
    }
    setSaving(true);
    setCreatedResult(null);
    try {
      const res = await authFetch('/api/admin/create-account', {
        method: 'POST',
        body: JSON.stringify({
          role,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          department: expertise.trim(),
          organization: organization.trim() || 'Agni Incubation Foundation',
          designation: designation.trim(),
          expertise: expertise.trim(),
          experienceYears: Math.max(0, Number(experienceYears) || 0),
          linkedinUrl: linkedinUrl.trim() ? normalizeSafeUrl(linkedinUrl.trim()) || '' : '',
          bio: bio.trim(),
          status,
          password: password.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Could not create account.', 'error');
        return;
      }
      setCreatedResult({
        email: email.trim().toLowerCase(),
        role,
        tempPasswordSet: Boolean(json.tempPasswordSet),
        authCreated: Boolean(json.authCreated),
        authLinked: Boolean(json.authLinked),
        resetLink: json.resetLink || null,
        authWarning: json.authWarning || null,
      });
      notify(
        json.authLinked
          ? `${role === 'evaluator' ? 'Evaluator' : 'Mentor'} login account provisioned for ${email.trim().toLowerCase()}.`
          : `${role === 'evaluator' ? 'Evaluator' : 'Mentor'} saved, check authentication warning below.`,
        json.authLinked ? 'success' : 'info',
      );
      setFullName('');
      setEmail('');
      setPhone('');
      setDesignation('');
      setOrganization('');
      setExpertise('');
      setExperienceYears('5');
      setLinkedinUrl('');
      setBio('');
      setPassword('');
      onCreated();
    } catch {
      notify('Network error creating account.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface border border-hairline border-l-4 border-l-navy-900 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center shrink-0">
            <UserPlus className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-navy-900">
              Create Evaluator or Mentor Account (With Real Login Credentials)
            </h3>
            <p className="text-xs text-ink-muted">
              Public registration is disabled. Accounts created here provision a real authentication login; users must change temporary passwords on first sign-in.
            </p>
          </div>
        </div>
        <div className="flex rounded-lg border border-hairline overflow-hidden bg-surface-muted p-0.5 text-xs font-semibold self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setRole('evaluator')}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
              role === 'evaluator'
                ? 'bg-navy-900 text-white'
                : 'text-ink-secondary hover:text-navy-900'
            }`}
          >
            Evaluator
          </button>
          <button
            type="button"
            onClick={() => setRole('mentor')}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
              role === 'mentor'
                ? 'bg-navy-900 text-white'
                : 'text-ink-secondary hover:text-navy-900'
            }`}
          >
            Mentor
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <input
          required
          placeholder="Full Name *"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
        />
        <input
          required
          type="email"
          placeholder="Login Email Address *"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
        />
        <input
          type="tel"
          placeholder="Mobile Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
        />
        <input
          placeholder="Designation"
          value={designation}
          onChange={(e) => setDesignation(e.target.value)}
          className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
        />
        <input
          placeholder="Expertise / Domain (e.g. AI, MedTech)"
          value={expertise}
          onChange={(e) => setExpertise(e.target.value)}
          className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
        />
        <select
          aria-label="Account Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as 'active' | 'suspended')}
          className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
        >
          <option value="active">Account Status: Active</option>
          <option value="suspended">Account Status: Inactive</option>
        </select>

        {role === 'mentor' && (
          <>
            <input
              placeholder="Company / Organization"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
            <input
              type="number"
              min={0}
              max={60}
              placeholder="Experience (Years)"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
            <input
              type="url"
              placeholder="LinkedIn Profile URL (https://...)"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
            <input
              placeholder="Short Bio (shown to Incubator applicants)"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="sm:col-span-2 lg:col-span-3 px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
          </>
        )}

        {/* Login Credentials Setup */}
        <div className="sm:col-span-2 lg:col-span-3 rounded-xl bg-surface-muted/80 border border-hairline p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-navy-900">
              Login Credentials Setup (Temporary Password or Activation Link)
            </label>
            <button
              type="button"
              onClick={generateTempPassword}
              className="text-[11px] font-bold text-royal-600 hover:underline cursor-pointer"
            >
              Generate Strong Password
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type={showPwd ? 'text' : 'password'}
              placeholder="Temporary Password (min 8 chars; leave blank to generate reset link)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="flex-1 px-3 py-2 text-sm font-mono border border-hairline rounded-lg bg-surface"
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="px-3 py-2 text-xs font-semibold text-navy-900 bg-white border border-hairline rounded-lg cursor-pointer shrink-0"
            >
              {showPwd ? 'Hide' : 'Show'}
            </button>
          </div>
          <p className="text-[11px] text-ink-muted">
            Passwords are sent directly to the authentication provider and never stored as plain text. Users signing in with a temporary password are required to set a new password immediately.
          </p>
        </div>
      </div>

      {createdResult && (
        <div
          className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
            createdResult.authLinked
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <p className="font-bold">
            {createdResult.authLinked
              ? `Real ${createdResult.role} login account ready for ${createdResult.email}`
              : `Database profile saved for ${createdResult.email}`}
          </p>
          {createdResult.tempPasswordSet && (
            <p>
              Temporary password applied. Share it securely with the user — they will be prompted to set a new password on first login.
            </p>
          )}
          {createdResult.resetLink && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono text-[11px] truncate max-w-md">{createdResult.resetLink}</span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(createdResult.resetLink!);
                    notify('Activation / password reset link copied.', 'success');
                  } catch {
                    notify('Could not copy link.', 'error');
                  }
                }}
                className="inline-flex items-center gap-1 font-bold text-royal-600 hover:underline cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy Activation Link
              </button>
            </div>
          )}
          {createdResult.authWarning && (
            <p className="text-amber-800">Note: {createdResult.authWarning}</p>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-[11px] text-ink-muted">
          {role === 'mentor'
            ? 'Active Mentors automatically appear in the Incubator application Mentor Selection list.'
            : 'Evaluators only see applications explicitly assigned to them by Admin.'}
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-navy-900 rounded-lg hover:bg-navy-800 disabled:opacity-60 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {saving ? 'Provisioning...' : `Create ${role === 'evaluator' ? 'Evaluator' : 'Mentor'}`}
        </button>
      </div>
    </form>
  );
}

/**
 * Centralized Admin Meeting Management module for applicant, evaluator, and mentor meetings.
 */
export function AdminMeetingsSection() {
  const { notify } = useToast();
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [evaluators, setEvaluators] = useState<UserProfile[]>([]);
  const [mentors, setMentors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    title: '',
    meetingType: 'evaluation',
    applicationId: '',
    evaluatorUserId: '',
    mentorId: '',
    scheduledAt: '',
    venue: 'AIF Board Room, ACT Campus',
    onlineLink: '',
    agenda: '',
  });

  const [editingMeeting, setEditingMeeting] = useState<MeetingItem | null>(null);
  const [editDraft, setEditDraft] = useState({
    status: 'scheduled',
    scheduledAt: '',
    venue: '',
    onlineLink: '',
    notes: '',
    outcomes: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, aRes, eRes, mtRes] = await Promise.all([
        authFetch('/api/meetings'),
        authFetch('/api/startup-applications'),
        authFetch('/api/admin/evaluators'),
        authFetch('/api/mentors'),
      ]);
      if (mRes.ok) setMeetings((await mRes.json()).meetings || []);
      if (aRes.ok) setApplications((await aRes.json()).applications || []);
      if (eRes.ok) setEvaluators((await eRes.json()).evaluators || []);
      if (mtRes.ok) setMentors((await mtRes.json()).mentors || []);
    } catch {
      notify('Could not load meetings data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.scheduledAt) {
      notify('Meeting title and date/time are required.', 'error');
      return;
    }
    const safeLink = form.onlineLink.trim() ? normalizeSafeUrl(form.onlineLink.trim()) : '';
    if (form.onlineLink.trim() && !safeLink) {
      notify('Please enter a valid https:// or http:// online meeting link.', 'error');
      return;
    }
    setCreating(true);
    try {
      const selectedApp = applications.find((a) => String(a.id) === form.applicationId);
      const res = await authFetch('/api/meetings', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title.trim(),
          meetingType: form.meetingType,
          applicationId: form.applicationId ? Number(form.applicationId) : undefined,
          applicantUserId: selectedApp?.applicantUserId || undefined,
          evaluatorUserId: form.evaluatorUserId ? Number(form.evaluatorUserId) : undefined,
          mentorId: form.mentorId ? Number(form.mentorId) : undefined,
          scheduledAt: form.scheduledAt,
          venue: form.venue.trim(),
          onlineLink: safeLink || '',
          agenda: form.agenda.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Could not schedule meeting.', 'error');
        return;
      }
      notify('Meeting scheduled and participants notified.', 'success');
      setForm({
        title: '',
        meetingType: 'evaluation',
        applicationId: '',
        evaluatorUserId: '',
        mentorId: '',
        scheduledAt: '',
        venue: 'AIF Board Room, ACT Campus',
        onlineLink: '',
        agenda: '',
      });
      loadAll();
    } catch {
      notify('Network error scheduling meeting.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (mt: MeetingItem) => {
    setEditingMeeting(mt);
    setEditDraft({
      status: mt.status || 'scheduled',
      scheduledAt: mt.scheduledAt ? String(mt.scheduledAt).slice(0, 16) : '',
      venue: mt.venue || '',
      onlineLink: mt.onlineLink || '',
      notes: mt.notes || '',
      outcomes: mt.outcomes || '',
    });
  };

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingMeeting) return;
    const safeLink = editDraft.onlineLink.trim() ? normalizeSafeUrl(editDraft.onlineLink.trim()) : '';
    if (editDraft.onlineLink.trim() && !safeLink) {
      notify('Invalid online meeting URL.', 'error');
      return;
    }
    const res = await authFetch(`/api/meetings/${editingMeeting.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: editDraft.status,
        scheduledAt: editDraft.scheduledAt || undefined,
        venue: editDraft.venue.trim(),
        onlineLink: safeLink || '',
        notes: editDraft.notes.trim(),
        outcomes: editDraft.outcomes.trim(),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'Could not update meeting.', 'error');
      return;
    }
    notify('Meeting updated.', 'success');
    setEditingMeeting(null);
    loadAll();
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="bg-surface border border-hairline rounded-2xl p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <CalendarClock className="w-5 h-5 text-royal-600" />
          <div>
            <h3 className="font-display text-sm font-bold text-navy-900">
              Schedule Applicant, Evaluator or Mentor Meeting
            </h3>
            <p className="text-xs text-ink-muted">
              Linking an application notifies the Incubator, Evaluator, and Mentor automatically and updates application tracking to Meeting Scheduled.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <input
            required
            placeholder="Meeting Title (e.g. Final Pitch Review)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="sm:col-span-2 px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          />
          <select
            value={form.meetingType}
            onChange={(e) => setForm({ ...form, meetingType: e.target.value })}
            className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          >
            <option value="evaluation">Evaluation Pitch</option>
            <option value="admin_review">Admin Review</option>
            <option value="mentoring">Mentor Session</option>
            <option value="onboarding">Onboarding Kickoff</option>
          </select>
          <input
            required
            type="datetime-local"
            value={form.scheduledAt}
            onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
            className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          />

          <select
            value={form.applicationId}
            onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
            className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          >
            <option value="">Link Application (Optional)</option>
            {applications.map((a) => (
              <option key={a.id} value={a.id}>
                {a.applicationCode} — {a.step1Details?.startupName || a.applicantName}
              </option>
            ))}
          </select>
          <select
            value={form.evaluatorUserId}
            onChange={(e) => setForm({ ...form, evaluatorUserId: e.target.value })}
            className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          >
            <option value="">Assign Evaluator (Optional)</option>
            {evaluators.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.fullName} ({ev.email})
              </option>
            ))}
          </select>
          <select
            value={form.mentorId}
            onChange={(e) => setForm({ ...form, mentorId: e.target.value })}
            className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          >
            <option value="">Assign Mentor (Optional)</option>
            {mentors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.organization || 'AIF Mentor'})
              </option>
            ))}
          </select>
          <input
            placeholder="Venue / Room"
            value={form.venue}
            onChange={(e) => setForm({ ...form, venue: e.target.value })}
            className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          />
          <input
            placeholder="Online Link (https://...)"
            value={form.onlineLink}
            onChange={(e) => setForm({ ...form, onlineLink: e.target.value })}
            className="sm:col-span-2 px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          />
          <input
            placeholder="Agenda / Preparation Notes"
            value={form.agenda}
            onChange={(e) => setForm({ ...form, agenda: e.target.value })}
            className="sm:col-span-2 px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {creating ? 'Scheduling...' : 'Schedule Meeting'}
          </button>
        </div>
      </form>

      {editingMeeting && (
        <form
          onSubmit={saveEdit}
          className="bg-surface border border-royal-300 rounded-2xl p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy-900">
              Update Meeting: {editingMeeting.title}
            </h3>
            <button
              type="button"
              onClick={() => setEditingMeeting(null)}
              className="text-xs text-ink-muted hover:text-navy-900 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid sm:grid-cols-4 gap-3">
            <select
              value={editDraft.status}
              onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value })}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            >
              <option value="scheduled">Scheduled</option>
              <option value="rescheduled">Rescheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <input
              type="datetime-local"
              value={editDraft.scheduledAt}
              onChange={(e) => setEditDraft({ ...editDraft, scheduledAt: e.target.value })}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
            <input
              placeholder="Venue"
              value={editDraft.venue}
              onChange={(e) => setEditDraft({ ...editDraft, venue: e.target.value })}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
            <input
              placeholder="Online Link"
              value={editDraft.onlineLink}
              onChange={(e) => setEditDraft({ ...editDraft, onlineLink: e.target.value })}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <textarea
              rows={2}
              placeholder="Meeting Notes"
              value={editDraft.notes}
              onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
            <textarea
              rows={2}
              placeholder="Outcomes / Decisions / Action Items"
              value={editDraft.outcomes}
              onChange={(e) => setEditDraft({ ...editDraft, outcomes: e.target.value })}
              className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
          >
            Save Meeting Changes
          </button>
        </form>
      )}

      <div className="bg-surface border border-hairline rounded-2xl overflow-x-auto shadow-sm">
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">Scheduled &amp; Past Meetings</h3>
          <span className="text-xs text-ink-muted">{meetings.length} total</span>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-muted text-xs text-ink-secondary">
            <tr>
              <th className="px-4 py-3">Meeting &amp; Agenda</th>
              <th className="px-4 py-3">Participants</th>
              <th className="px-4 py-3">Date &amp; Venue</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {meetings.map((mt) => {
              const safeMeetUrl = mt.onlineLink ? normalizeSafeUrl(mt.onlineLink) : null;
              return (
                <tr key={mt.id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy-900">{mt.title}</p>
                    <p className="text-xs text-ink-muted">
                      {humanize(mt.meetingType)}
                      {mt.applicationCode ? ` · ${mt.applicationCode}` : ''}
                    </p>
                    {mt.agenda && (
                      <p className="text-[11px] text-ink-secondary mt-0.5 line-clamp-1">{mt.agenda}</p>
                    )}
                    {mt.outcomes && (
                      <p className="text-[11px] text-emerald-800 mt-0.5">Outcome: {mt.outcomes}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs space-y-0.5 text-ink-secondary">
                    {mt.applicantName && <p>Incubator: {mt.applicantName}</p>}
                    {mt.evaluatorName && <p>Evaluator: {mt.evaluatorName}</p>}
                    {mt.mentorName && <p>Mentor: {mt.mentorName}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-mono text-navy-900">{formatDateTime(mt.scheduledAt)}</p>
                    <p className="text-ink-muted">{mt.venue || 'Online'}</p>
                    {safeMeetUrl && (
                      <a
                        href={safeMeetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-royal-600 font-semibold hover:underline mt-0.5"
                      >
                        Join Link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </td>
                  <td className={`px-4 py-3 text-xs font-semibold ${statusColorClass(mt.status)}`}>
                    {humanize(mt.status)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => openEdit(mt)}
                      className="text-xs font-semibold text-royal-600 hover:underline cursor-pointer"
                    >
                      Manage / Notes
                    </button>
                  </td>
                </tr>
              );
            })}
            {!loading && meetings.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-muted">
                  No meetings scheduled yet. Use the form above to schedule one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Single permanent Common Visitor Registration QR controlled by Admin.
 * Scanning this QR ONLY opens the Visitor Registration Form — never grants direct entry.
 */
export function AdminVisitorQrPanel() {
  const { notify } = useToast();
  const [config, setConfig] = useState<VisitorQrConfig | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const loadConfig = useCallback(async () => {
    try {
      const res = await authFetch('/api/admin/visitor-qr');
      if (res.ok) {
        const json = await res.json();
        setConfig(json.config || null);
      }
    } catch {
      notify('Could not load Common Visitor QR configuration.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const registerUrl =
    config?.qrCodeToken && typeof window !== 'undefined'
      ? `${window.location.origin}/?visitor_qr=${encodeURIComponent(config.qrCodeToken)}`
      : '';

  useEffect(() => {
    let active = true;
    if (!registerUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(registerUrl, {
      width: 440,
      margin: 2,
      color: { dark: '#1E5086', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [registerUrl]);

  const toggleActive = async () => {
    if (!config) return;
    setBusy(true);
    try {
      const res = await authFetch('/api/admin/visitor-qr', {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !config.isActive }),
      });
      if (res.ok) {
        const json = await res.json();
        setConfig(json.config);
        notify(
          json.config.isActive
            ? 'Common Visitor Registration QR activated.'
            : 'Common Visitor Registration QR deactivated.',
          'success',
        );
      } else {
        notify('Could not update QR status.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const regenerateQr = async () => {
    setBusy(true);
    try {
      const res = await authFetch('/api/admin/visitor-qr/regenerate', { method: 'POST' });
      if (res.ok) {
        const json = await res.json();
        setConfig(json.config);
        notify('New Common Visitor Registration QR generated. Previous posters are now invalid.', 'success');
      } else {
        notify('Could not regenerate QR.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!registerUrl) return;
    try {
      await navigator.clipboard.writeText(registerUrl);
      notify('Registration URL copied to clipboard.', 'success');
    } catch {
      notify('Could not copy URL.', 'error');
    }
  };

  const downloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'AIF-Common-Visitor-Registration-QR.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const printPoster = () => {
    window.print();
  };

  return (
    <div className="bg-surface border border-hairline border-l-4 border-l-gold-400 rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
        <div className="flex flex-col items-center shrink-0">
          <div className="w-44 h-44 rounded-xl border-2 border-navy-900 bg-white p-2 flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Common Visitor Registration QR"
                className="w-full h-full object-contain"
              />
            ) : (
              <QrCode className="w-12 h-12 text-ink-muted" />
            )}
          </div>
          <span
            className={`mt-2 inline-flex items-center gap-1 text-[11px] font-bold ${
              config?.isActive ? 'text-emerald-700' : 'text-accent-red'
            }`}
          >
            {config?.isActive ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" /> Registration QR Active
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5" /> Registration QR Inactive
              </>
            )}
          </span>
        </div>

        <div className="flex-1 space-y-3 min-w-0">
          <div>
            <h3 className="font-display text-base font-bold text-navy-900">
              Common Visitor Registration QR (Permanent Poster)
            </h3>
            <p className="text-xs text-ink-secondary mt-0.5">
              Display this single QR code at the AIF reception/gate. Visitors scan it to open the registration form and receive their own unique temporary Gate Pass QR (<span className="font-mono">VIS-...</span>).
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-accent-red font-medium">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Registration Only — Not Entry Authorization.</strong> Admin/Gate verification must always scan each visitor&apos;s individual temporary Gate Pass QR before confirming entry or exit.
            </span>
          </div>

          {registerUrl && (
            <div className="flex items-center gap-2 bg-surface-muted border border-hairline rounded-lg px-3 py-2 text-xs font-mono text-navy-900 overflow-x-auto">
              <span className="truncate flex-1">{registerUrl}</span>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1 text-royal-600 font-sans font-semibold hover:underline cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={downloadPng}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" /> Download PNG
            </button>
            <button
              type="button"
              onClick={printPoster}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-navy-900 bg-gold-400 rounded-lg hover:bg-gold-300 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Poster
            </button>
            <button
              type="button"
              onClick={toggleActive}
              disabled={busy || !config}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-navy-900 border border-hairline rounded-lg hover:bg-surface-muted cursor-pointer disabled:opacity-50"
            >
              {config?.isActive ? 'Deactivate QR' : 'Activate QR'}
            </button>
            <button
              type="button"
              onClick={regenerateQr}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-accent-red border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Regenerate Token
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
