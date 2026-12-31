import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  MessageSquare,
  Rocket,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { Mentor, MeetingItem, Startup, StartupReport, UserProfile } from '../../lib/types.ts';
import { APP_STATUS_LABELS, STAGE_LABELS } from '../../lib/types.ts';
import { formatDate, humanize, statusColorClass } from '../../lib/utils.ts';
import { useToast } from '../ui/Toast.tsx';

interface MentorDashboardProps {
  user: UserProfile;
}

export function MentorDashboard({ user }: MentorDashboardProps) {
  const { notify } = useToast();
  const [tab, setTab] = useState<'overview' | 'incubators' | 'meetings' | 'reports'>('overview');
  const [loading, setLoading] = useState(true);
  const [mentor, setMentor] = useState<Mentor | null>(null);
  const [assignedStartups, setAssignedStartups] = useState<Startup[]>([]);
  const [assignedApplications, setAssignedApplications] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [adminMeetings, setAdminMeetings] = useState<MeetingItem[]>([]);
  const [reports, setReports] = useState<StartupReport[]>([]);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [activeMeeting, setActiveMeeting] = useState<any | null>(null);
  const [sessionForm, setSessionForm] = useState({
    status: 'completed',
    scheduledAt: '',
    minutes: '',
    actionItems: '',
    feedback: '',
  });
  const [milestoneFeedback, setMilestoneFeedback] = useState<Record<number, string>>({});

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/mentor/workspace');
      if (res.ok) {
        const d = await res.json();
        setMentor(d.mentor || null);
        setAssignedStartups(d.assignedStartups || []);
        setAssignedApplications(d.assignedApplications || []);
        setMeetings(d.meetings || []);
        setAdminMeetings(d.adminMeetings || []);
        setReports(d.reports || []);
        setMilestones(d.milestones || []);
      } else {
        notify('Could not load mentor workspace.', 'error');
      }
    } catch {
      notify('Network error loading mentor workspace.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const updateMeeting = async (id: number, payload: Record<string, unknown>, label: string) => {
    try {
      const res = await authFetch(`/api/mentor-meetings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Could not update meeting.', 'error');
        return;
      }
      notify(label, 'success');
      setActiveMeeting(null);
      await loadWorkspace();
    } catch {
      notify('Network error updating session.', 'error');
    }
  };

  const saveMilestoneFeedback = async (id: number) => {
    const text = (milestoneFeedback[id] || '').trim();
    if (!text) return;
    try {
      const res = await authFetch(`/api/milestones/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ mentorFeedback: text }),
      });
      if (res.ok) {
        notify('Milestone feedback saved.', 'success');
        await loadWorkspace();
      }
    } catch {
      notify('Could not save feedback.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Mentor Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1E5086] via-[#164473] to-[#0F355C] text-white p-6 border-b-4 border-[#FFCC00] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#FFCC00] inline-flex items-center gap-1.5">
            <UserCheck className="w-4 h-4" /> Mentor Dashboard
          </p>
          <h1 className="text-2xl font-bold mt-1">{mentor?.name || user.fullName}</h1>
          <p className="text-xs text-white/85 mt-1">
            {mentor
              ? `${mentor.designation} · ${mentor.organization} · ${mentor.expertise}`
              : user.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-center">
          <div className="px-4 py-2 rounded-xl bg-white/10">
            <p className="text-xl font-bold tabular-nums">{assignedStartups.length + assignedApplications.length}</p>
            <p className="text-[10px] text-white/80">Assigned Incubators</p>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white/10">
            <p className="text-xl font-bold tabular-nums">{meetings.length + adminMeetings.length}</p>
            <p className="text-[10px] text-white/80">Sessions</p>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white/10">
            <p className="text-xl font-bold tabular-nums">{reports.length}</p>
            <p className="text-[10px] text-white/80">Reports</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-hairline rounded-xl w-fit">
        {[
          { key: 'overview', label: 'Profile & Overview', icon: UserCheck },
          { key: 'incubators', label: 'Assigned Incubators', icon: Rocket },
          { key: 'meetings', label: 'Meetings & History', icon: Calendar },
          { key: 'reports', label: 'Progress & Feedback', icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                tab === t.key ? 'bg-[#1E5086] text-white' : 'text-ink-secondary hover:text-[#1E5086]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-44 bg-white border border-hairline rounded-2xl animate-pulse" />
      ) : tab === 'overview' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-hairline rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E5086] inline-flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#FFCC00]" />
              Mentor Profile &amp; Expertise
            </h2>
            {mentor ? (
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-xs text-ink-muted block">Organization</span>
                  <span className="font-semibold text-navy-900">{mentor.organization}</span>
                </div>
                <div>
                  <span className="text-xs text-ink-muted block">Designation</span>
                  <span className="font-semibold text-navy-900">{mentor.designation}</span>
                </div>
                <div>
                  <span className="text-xs text-ink-muted block">Primary Expertise</span>
                  <span className="font-semibold text-[#1E5086]">{mentor.expertise}</span>
                </div>
                <div>
                  <span className="text-xs text-ink-muted block">Availability</span>
                  <span className="font-semibold text-navy-900">{mentor.availability || 'By Appointment'}</span>
                </div>
                <div>
                  <span className="text-xs text-ink-muted block">Experience</span>
                  <span className="font-semibold text-navy-900">{mentor.experienceYears ?? 5}+ years</span>
                </div>
                {mentor.bio && (
                  <p className="text-xs text-ink-secondary pt-2 border-t border-hairline leading-relaxed">
                    {mentor.bio}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-ink-secondary leading-relaxed">
                Your Mentor account is active. Once Admin completes your mentor profile details, they will appear here and to Incubator applicants during registration.
              </p>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-hairline rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#1E5086] inline-flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#FFCC00]" />
                Pending Meeting Requests
              </h2>
              {meetings.filter((m) => m.status === 'requested').length === 0 ? (
                <p className="text-xs text-ink-muted py-4">No pending mentoring meeting requests right now.</p>
              ) : (
                meetings
                  .filter((m) => m.status === 'requested')
                  .map((m) => (
                    <div key={m.id} className="p-4 rounded-xl bg-[#F6F9FC] border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-navy-900">{m.startupName}</p>
                        <p className="text-xs text-ink-secondary">{m.agenda}</p>
                        <p className="text-[11px] font-mono text-[#1E5086] mt-0.5">{m.scheduledAt}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => updateMeeting(m.id, { status: 'accepted' }, 'Meeting request accepted.')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => updateMeeting(m.id, { status: 'rejected' }, 'Meeting request declined.')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Decline
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>

            {adminMeetings.length > 0 && (
              <div className="bg-white border border-hairline rounded-2xl p-6 space-y-3">
                <h2 className="text-base font-bold text-[#1E5086]">Admin-Scheduled Meetings</h2>
                <div className="space-y-2.5">
                  {adminMeetings.slice(0, 5).map((m) => (
                    <div key={m.id} className="p-3.5 rounded-xl bg-[#F6F9FC] border border-hairline text-xs flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-navy-900">{m.title}</p>
                        <p className="text-ink-secondary">{m.agenda}</p>
                        <p className="font-mono text-[#1E5086] mt-0.5">{m.scheduledAt} · {m.venue || 'Online'}</p>
                      </div>
                      <span className={`font-bold ${statusColorClass(m.status)}`}>{humanize(m.status)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : tab === 'incubators' ? (
        <div className="space-y-6">
          <div className="bg-white border border-hairline rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline">
              <h2 className="text-sm font-bold text-[#1E5086]">Assigned Incubated Startups ({assignedStartups.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface-muted text-xs text-ink-secondary">
                  <tr>
                    <th className="px-4 py-2.5">Startup</th>
                    <th className="px-4 py-2.5">Domain</th>
                    <th className="px-4 py-2.5">Stage</th>
                    <th className="px-4 py-2.5">Founders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {assignedStartups.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-bold text-navy-900">{s.name}</td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">{s.domain}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#1E5086]">{STAGE_LABELS[s.stage] || humanize(s.stage)}</td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">{s.founderNames || 'Incubatee Team'}</td>
                    </tr>
                  ))}
                  {assignedStartups.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-xs text-ink-muted">No startups assigned to you yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-hairline rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline">
              <h2 className="text-sm font-bold text-[#1E5086]">Assigned Incubator Applications ({assignedApplications.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface-muted text-xs text-ink-secondary">
                  <tr>
                    <th className="px-4 py-2.5">Application</th>
                    <th className="px-4 py-2.5">Applicant</th>
                    <th className="px-4 py-2.5">Domain</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {assignedApplications.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs text-[#1E5086]">{a.applicationCode}</p>
                        <p className="font-bold text-navy-900">{a.step1Details?.startupName || 'Proposed Venture'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-navy-900">{a.applicantName}</p>
                        <p className="text-ink-muted">{a.applicantEmail}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">{a.step1Details?.domain || '-'}</td>
                      <td className={`px-4 py-3 text-xs font-bold ${statusColorClass(a.status)}`}>
                        {APP_STATUS_LABELS[a.status] || humanize(a.status)}
                      </td>
                    </tr>
                  ))}
                  {assignedApplications.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-xs text-ink-muted">No incubator applications currently assigned or linked to you.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : tab === 'meetings' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className={`${activeMeeting ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-hairline rounded-2xl overflow-hidden`}>
            <div className="px-5 py-4 border-b border-hairline">
              <h2 className="text-sm font-bold text-[#1E5086]">Mentoring Session Requests &amp; History</h2>
            </div>
            <div className="divide-y divide-hairline">
              {meetings.map((m) => (
                <div key={m.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-navy-900">{m.startupName}</p>
                    <p className="text-xs text-ink-secondary">{m.agenda}</p>
                    <p className="text-[11px] font-mono text-[#1E5086]">{m.scheduledAt}</p>
                    {m.actionItems && (
                      <p className="text-[11px] text-emerald-800"><strong>Action Items:</strong> {m.actionItems}</p>
                    )}
                    {m.feedback && (
                      <p className="text-[11px] text-ink-secondary"><strong>Feedback:</strong> {m.feedback}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`text-xs font-bold ${statusColorClass(m.status)}`}>{humanize(m.status)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMeeting(m);
                        setSessionForm({
                          status: m.status,
                          scheduledAt: m.scheduledAt,
                          minutes: m.minutes || '',
                          actionItems: m.actionItems || '',
                          feedback: m.feedback || '',
                        });
                      }}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-[#1E5086] rounded-lg cursor-pointer"
                    >
                      Manage / Notes
                    </button>
                  </div>
                </div>
              ))}
              {meetings.length === 0 && (
                <p className="p-8 text-center text-xs text-ink-muted">No mentoring sessions recorded yet.</p>
              )}
            </div>
          </div>

          {activeMeeting && (
            <div className="lg:col-span-5 bg-white border border-hairline rounded-2xl p-5 space-y-3 h-fit">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1E5086] inline-flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#FFCC00]" />
                  Session Notes ({activeMeeting.startupName})
                </h3>
                <button type="button" onClick={() => setActiveMeeting(null)} className="text-xs text-ink-muted cursor-pointer">Close</button>
              </div>
              <select
                value={sessionForm.status}
                onChange={(e) => setSessionForm({ ...sessionForm, status: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-hairline rounded-lg bg-white"
              >
                <option value="requested">Requested</option>
                <option value="accepted">Accepted</option>
                <option value="rescheduled">Rescheduled</option>
                <option value="completed">Completed</option>
                <option value="rejected">Rejected</option>
              </select>
              <input
                value={sessionForm.scheduledAt}
                onChange={(e) => setSessionForm({ ...sessionForm, scheduledAt: e.target.value })}
                placeholder="Date & Time"
                className="w-full px-3 py-2 text-xs border border-hairline rounded-lg"
              />
              <textarea
                rows={3}
                value={sessionForm.minutes}
                onChange={(e) => setSessionForm({ ...sessionForm, minutes: e.target.value })}
                placeholder="Session notes & discussion summary..."
                className="w-full px-3 py-2 text-xs border border-hairline rounded-lg"
              />
              <textarea
                rows={2}
                value={sessionForm.actionItems}
                onChange={(e) => setSessionForm({ ...sessionForm, actionItems: e.target.value })}
                placeholder="Action items for startup team..."
                className="w-full px-3 py-2 text-xs border border-hairline rounded-lg"
              />
              <textarea
                rows={2}
                value={sessionForm.feedback}
                onChange={(e) => setSessionForm({ ...sessionForm, feedback: e.target.value })}
                placeholder="Mentor feedback & recommendations..."
                className="w-full px-3 py-2 text-xs border border-hairline rounded-lg"
              />
              <button
                type="button"
                onClick={() => updateMeeting(activeMeeting.id, sessionForm, 'Mentoring session updated.')}
                className="w-full py-2.5 text-xs font-bold text-white bg-[#1E5086] rounded-lg cursor-pointer"
              >
                Save Session Record
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white border border-hairline rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#1E5086] inline-flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#FFCC00]" /> Startup Progress Reports
            </h2>
            {reports.map((r) => (
              <div key={r.id} className="p-4 rounded-xl bg-[#F6F9FC] border border-hairline space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-navy-900">{r.period}</span>
                  <span className={`font-semibold ${statusColorClass(r.status)}`}>{humanize(r.status)}</span>
                </div>
                <p className="text-ink-secondary">{r.activitySummary}</p>
                {r.challenges && <p className="text-amber-800"><strong>Challenges:</strong> {r.challenges}</p>}
                {r.createdAt && <p className="text-[10px] text-ink-muted">Submitted {formatDate(r.createdAt)}</p>}
              </div>
            ))}
            {reports.length === 0 && (
              <p className="text-xs text-ink-muted py-6 text-center">No progress reports from assigned startups yet.</p>
            )}
          </div>

          <div className="bg-white border border-hairline rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#1E5086] inline-flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#FFCC00]" /> Milestones &amp; Action Feedback
            </h2>
            {milestones.map((m) => (
              <div key={m.id} className="p-4 rounded-xl bg-[#F6F9FC] border border-hairline space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-navy-900">{m.title}</span>
                  <span className="font-mono font-bold text-[#1E5086]">{m.progressPct}%</span>
                </div>
                <p className="text-ink-secondary">Target: {m.targetDate} · Status: {humanize(m.status)}</p>
                <div className="flex gap-2 pt-1">
                  <input
                    placeholder="Add mentor recommendation..."
                    value={milestoneFeedback[m.id] ?? m.mentorFeedback ?? ''}
                    onChange={(e) => setMilestoneFeedback((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    className="flex-1 px-3 py-1.5 bg-white border border-hairline rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => saveMilestoneFeedback(m.id)}
                    className="px-3 py-1.5 font-bold text-white bg-[#1E5086] rounded-lg cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ))}
            {milestones.length === 0 && (
              <p className="text-xs text-ink-muted py-6 text-center">No milestones tracked for assigned startups yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
