import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Printer,
  Save,
  Send,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { MeetingItem, UserProfile } from '../../lib/types.ts';
import { APP_STATUS_LABELS } from '../../lib/types.ts';
import { formatDate, humanize, statusColorClass } from '../../lib/utils.ts';
import {
  buildEvaluationReportHtml,
  printAifDocument,
  printApplicationAnnexure1,
  printApplicationIpWorksheet,
} from '../../lib/aifPrint.ts';
import {
  OFFICIAL_COMMITTEE_MEMBERS,
  OFFICIAL_EVAL_CRITERIA,
} from '../ui/AifLetterhead.tsx';
import { useToast } from '../ui/Toast.tsx';

interface EvaluatorDashboardProps {
  user: UserProfile;
}

export function EvaluatorDashboard({ user }: EvaluatorDashboardProps) {
  const { notify } = useToast();
  const [tab, setTab] = useState<'applications' | 'meetings' | 'reports'>('applications');
  const [apps, setApps] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeApp, setActiveApp] = useState<any>(null);
  const [criteriaList, setCriteriaList] = useState<{ key: string; label: string; max: number }[]>(
    () => OFFICIAL_EVAL_CRITERIA.map((c) => ({ key: c.key, label: c.label, max: c.max })),
  );

  const [scoreForm, setScoreForm] = useState({
    comments: '',
    strengths: '',
    concerns: '',
    conditions: '',
    recommendation: 'approved',
  });
  const [criteriaMarks, setCriteriaMarks] = useState<Record<string, number>>({});
  const [criteriaRemarks, setCriteriaRemarks] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const maxScore = criteriaList.reduce((sum, c) => sum + Number(c.max || 0), 0) || 100;
  const totalScore = criteriaList.reduce((sum, c) => sum + Number(criteriaMarks[c.key] ?? 0), 0);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, mRes, rRes, cfgRes] = await Promise.all([
        authFetch('/api/startup-applications'),
        authFetch('/api/meetings'),
        authFetch('/api/startup-reports'),
        fetch('/api/public/application-config'),
      ]);
      if (aRes.ok) {
        const d = await aRes.json();
        setApps(d.applications || []);
      }
      if (mRes.ok) {
        const d = await mRes.json();
        setMeetings(d.meetings || []);
      }
      if (rRes.ok) {
        const d = await rRes.json();
        setReports(d.reports || []);
      }
      if (cfgRes.ok) {
        const d = await cfgRes.json();
        if (Array.isArray(d?.config?.evaluationCriteria) && d.config.evaluationCriteria.length > 0) {
          setCriteriaList(d.config.evaluationCriteria);
        }
      }
    } catch {
      notify('Could not load evaluator workspace.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openApp = (app: any) => {
    setActiveApp(app);
    const existing = (app.evaluations || []).find((e: any) => e.evaluatorUserId === user.id) || (app.evaluations || [])[0];
    const nextMarks: Record<string, number> = {};
    const nextRemarks: Record<string, string> = {};
    for (const c of criteriaList) {
      const saved = existing?.criteriaScores?.[c.key];
      nextMarks[c.key] = saved ? Number(saved.score) : 0;
      nextRemarks[c.key] = saved?.remarks || '';
    }
    setCriteriaMarks(nextMarks);
    setCriteriaRemarks(nextRemarks);
    setScoreForm({
      comments: existing?.comments || '',
      strengths: existing?.strengths || '',
      concerns: existing?.concerns || '',
      conditions: existing?.conditions || '',
      recommendation: existing?.recommendation || 'approved',
    });
  };

  const myExistingEval = activeApp
    ? (activeApp.evaluations || []).find((e: any) => e.evaluatorUserId === user.id) || (activeApp.evaluations || [])[0]
    : null;
  const isLocked = Boolean(myExistingEval?.isLocked);

  const saveEvaluation = async (submitMode: 'draft' | 'submitted') => {
    if (!activeApp) return;
    if (isLocked) {
      notify('This evaluation is already submitted and locked. Contact Admin for any permitted correction.', 'info');
      return;
    }
    setSaving(true);
    try {
      const criteriaScores: Record<string, { score: number; max: number; remarks?: string }> = {};
      for (const c of criteriaList) {
        criteriaScores[c.key] = {
          score: Math.min(c.max, Math.max(0, Number(criteriaMarks[c.key] ?? 0))),
          max: c.max,
          remarks: criteriaRemarks[c.key] || '',
        };
      }
      const quarter = Math.round(totalScore / 4);
      const res = await authFetch('/api/evaluations', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: activeApp.id,
          innovationScore: quarter,
          marketScore: quarter,
          teamScore: quarter,
          feasibilityScore: Math.max(0, totalScore - quarter * 3),
          totalScore,
          maxScore,
          criteriaScores,
          strengths: scoreForm.strengths,
          concerns: scoreForm.concerns,
          conditions: scoreForm.conditions,
          comments: scoreForm.comments,
          recommendation: scoreForm.recommendation,
          status: submitMode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Could not save evaluation.', 'error');
        return;
      }
      notify(
        submitMode === 'submitted'
          ? `Final evaluation submitted & locked (${totalScore}/${maxScore}). Admin notified.`
          : `Evaluation draft saved (${totalScore}/${maxScore}).`,
        'success',
      );
      await loadData();
      setActiveApp((prev: any) =>
        prev
          ? {
              ...prev,
              evaluations: [json.evaluation],
            }
          : null,
      );
    } catch {
      notify('Network error saving evaluation.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const printCommitteeReport = () => {
    if (!activeApp) return;
    const recLabels: Record<string, string> = {
      approved: 'Recommended for Incubation',
      approved_conditions: 'Recommended with Conditions',
      deferred: 'Deferred for Further Review',
      info_required: 'More Information Needed',
      rejected: 'Not Recommended',
    };
    const html = buildEvaluationReportHtml({
      applicationCode: activeApp.applicationCode,
      startupName: activeApp.step1Details?.startupName || 'Untitled Startup',
      representedBy: activeApp.applicantName || '',
      email: activeApp.applicantEmail || '',
      sector: activeApp.step1Details?.domain || '',
      dpiitStatus: activeApp.step1Details?.dpiitStatus || 'Applied',
      incorporationDate: activeApp.step1Details?.incorporationDate || '',
      meetingDate: new Date().toLocaleDateString(),
      meetingTime: '11:00 AM',
      venue: 'Agni Incubation Foundation',
      background: activeApp.step1Details?.description || '',
      supportNotes: scoreForm.conditions || 'Incubation & mentoring support',
      docsVerified: {},
      criteriaScores: criteriaList.map((c) => ({
        label: c.label,
        max: c.max,
        awarded: Number(criteriaMarks[c.key] ?? 0),
        remarks: criteriaRemarks[c.key] || '',
      })),
      totalScore,
      strengths: scoreForm.strengths,
      concerns: scoreForm.concerns,
      recommendationLabel: recLabels[scoreForm.recommendation] || humanize(scoreForm.recommendation),
      conditions: scoreForm.conditions,
      proposedSupport: 'Incubation mentoring & lab access',
      proposedPeriod: '2 Years',
      committeeMembers: OFFICIAL_COMMITTEE_MEMBERS.map((m) => ({
        name: m.name,
        designation: m.designation,
        role: m.role,
      })),
    });
    printAifDocument('Evaluator Assessment Report', html, activeApp.applicationCode);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1E5086] via-[#164473] to-[#0F355C] text-white p-6 border-b-4 border-[#FFCC00] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#FFCC00] inline-flex items-center gap-1.5">
            <ClipboardCheck className="w-4 h-4" /> Evaluator Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold">{user.fullName}</h1>
          <p className="text-xs text-white/85 mt-1">
            Review only your assigned Incubator applications, score criteria, and submit recommendations to Admin.
          </p>
        </div>
        <div className="flex gap-3 text-center">
          <div className="px-4 py-2 rounded-xl bg-white/10">
            <p className="text-xl font-bold tabular-nums">{apps.length}</p>
            <p className="text-[10px] text-white/80">Assigned Apps</p>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white/10">
            <p className="text-xl font-bold tabular-nums">{meetings.length}</p>
            <p className="text-[10px] text-white/80">Meetings</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-hairline rounded-xl w-fit">
        {[
          { key: 'applications', label: 'Assigned Applications' },
          { key: 'meetings', label: 'Scheduled Meetings' },
          { key: 'reports', label: 'Startup Reports' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
              tab === t.key ? 'bg-[#1E5086] text-white' : 'text-ink-secondary hover:text-[#1E5086]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-40 bg-white border border-hairline rounded-2xl animate-pulse" />
      ) : tab === 'applications' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className={`${activeApp ? 'lg:col-span-5' : 'lg:col-span-12'} bg-white border border-hairline rounded-2xl overflow-hidden`}>
            <table className="w-full text-sm text-left">
              <thead className="bg-surface-muted text-xs text-ink-secondary">
                <tr>
                  <th className="px-4 py-2.5">Application</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {apps.map((app) => {
                  const mine = (app.evaluations || []).find((e: any) => e.evaluatorUserId === user.id);
                  return (
                    <tr key={app.id} className={activeApp?.id === app.id ? 'bg-[#EFF5FB]' : ''}>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs text-[#1E5086]">{app.applicationCode}</p>
                        <p className="font-bold text-navy-900">{app.step1Details?.startupName || 'Untitled Venture'}</p>
                        <p className="text-xs text-ink-muted">{app.applicantName}</p>
                      </td>
                      <td className="px-4 py-3 text-xs space-y-0.5">
                        <p className={`font-bold ${statusColorClass(app.status)}`}>
                          {APP_STATUS_LABELS[app.status] || humanize(app.status)}
                        </p>
                        {mine ? (
                          <p className="text-[11px] text-emerald-700 font-semibold">
                            {mine.isLocked ? 'Submitted & Locked' : 'Draft Saved'} ({mine.totalScore}/{mine.maxScore || maxScore})
                          </p>
                        ) : (
                          <p className="text-[11px] text-amber-700">Pending Score</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openApp(app)}
                          className="px-3 py-1.5 text-xs font-bold bg-[#1E5086] text-white rounded-lg cursor-pointer"
                        >
                          {mine?.isLocked ? 'View' : 'Evaluate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {apps.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-12 text-center text-ink-muted text-sm">
                      No applications are currently assigned to you by Admin.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {activeApp && (
            <div className="lg:col-span-7 space-y-5">
              {/* Applicant Summary Card */}
              <div className="bg-white border border-hairline rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-[#1E5086]">{activeApp.applicationCode}</p>
                    <h2 className="text-lg font-bold text-navy-900">
                      {activeApp.step1Details?.startupName || 'Untitled Venture'}
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      {activeApp.applicantName} · {activeApp.step1Details?.domain || 'Sector'} · PAN: {activeApp.panNumberMasked || 'Not Provided'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => printApplicationAnnexure1(activeApp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-navy-900 border border-hairline rounded-lg hover:bg-surface-muted cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Application PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => printApplicationIpWorksheet(activeApp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-navy-900 border border-hairline rounded-lg hover:bg-surface-muted cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> IP Worksheet
                    </button>
                  </div>
                </div>
                {activeApp.step1Details?.description && (
                  <p className="text-xs text-ink-secondary leading-relaxed pt-2 border-t border-hairline">
                    {activeApp.step1Details.description}
                  </p>
                )}
              </div>

              {/* Scoring Table */}
              <div className="bg-white border border-hairline rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#1E5086]">
                      Evaluation Scoring Table ({totalScore} / {maxScore})
                    </h3>
                    <p className="text-[11px] text-ink-muted">
                      Evaluators submit marks, comments &amp; recommendations only. Final approval belongs to Admin.
                    </p>
                  </div>
                  {isLocked && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
                      <Lock className="w-3.5 h-3.5" /> Submitted &amp; Locked
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {criteriaList.map((c, idx) => (
                    <div key={c.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-5 text-navy-900 font-medium">{idx + 1}. {c.label}</span>
                      <input
                        type="number"
                        min={0}
                        max={c.max}
                        disabled={isLocked}
                        value={criteriaMarks[c.key] ?? 0}
                        onChange={(e) =>
                          setCriteriaMarks((prev) => ({
                            ...prev,
                            [c.key]: Math.min(c.max, Math.max(0, Number(e.target.value) || 0)),
                          }))
                        }
                        className="col-span-2 px-2 py-1.5 font-mono text-center border border-hairline rounded-lg disabled:bg-surface-muted"
                      />
                      <span className="col-span-1 font-mono text-ink-muted">/{c.max}</span>
                      <input
                        disabled={isLocked}
                        placeholder="Remarks"
                        value={criteriaRemarks[c.key] ?? ''}
                        onChange={(e) =>
                          setCriteriaRemarks((prev) => ({ ...prev, [c.key]: e.target.value }))
                        }
                        className="col-span-4 px-2.5 py-1.5 border border-hairline rounded-lg disabled:bg-surface-muted"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-hairline">
                  <textarea
                    rows={2}
                    disabled={isLocked}
                    placeholder="Strengths observed..."
                    value={scoreForm.strengths}
                    onChange={(e) => setScoreForm({ ...scoreForm, strengths: e.target.value })}
                    className="px-3 py-2 text-xs border border-hairline rounded-lg disabled:bg-surface-muted"
                  />
                  <textarea
                    rows={2}
                    disabled={isLocked}
                    placeholder="Concerns / gaps to address..."
                    value={scoreForm.concerns}
                    onChange={(e) => setScoreForm({ ...scoreForm, concerns: e.target.value })}
                    className="px-3 py-2 text-xs border border-hairline rounded-lg disabled:bg-surface-muted"
                  />
                </div>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  placeholder="Overall evaluator comments..."
                  value={scoreForm.comments}
                  onChange={(e) => setScoreForm({ ...scoreForm, comments: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-hairline rounded-lg disabled:bg-surface-muted"
                />
                <div className="grid sm:grid-cols-2 gap-3">
                  <select
                    disabled={isLocked}
                    value={scoreForm.recommendation}
                    onChange={(e) => setScoreForm({ ...scoreForm, recommendation: e.target.value })}
                    className="px-3 py-2 text-xs border border-hairline rounded-lg bg-white disabled:bg-surface-muted"
                  >
                    <option value="approved">Recommend Approval</option>
                    <option value="approved_conditions">Recommend with Conditions</option>
                    <option value="deferred">Defer / Needs Clarification</option>
                    <option value="rejected">Not Recommended</option>
                  </select>
                  <input
                    disabled={isLocked}
                    placeholder="Conditions / suggestions (optional)"
                    value={scoreForm.conditions}
                    onChange={(e) => setScoreForm({ ...scoreForm, conditions: e.target.value })}
                    className="px-3 py-2 text-xs border border-hairline rounded-lg disabled:bg-surface-muted"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#1E5086]">Total: {totalScore} / {maxScore}</span>
                    <button
                      type="button"
                      onClick={printCommitteeReport}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-navy-900 border border-hairline rounded-lg hover:bg-surface-muted cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print Score Sheet
                    </button>
                  </div>
                  {!isLocked && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => saveEvaluation('draft')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#1E5086] border border-[#1E5086] rounded-lg hover:bg-[#EFF5FB] cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" /> Save Draft
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => saveEvaluation('submitted')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-navy-950 bg-[#FFCC00] hover:bg-gold-500 rounded-lg cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Submit Final Evaluation
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : tab === 'meetings' ? (
        <div className="bg-white border border-hairline rounded-2xl p-6 space-y-3">
          <h2 className="text-sm font-bold text-[#1E5086] inline-flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#FFCC00]" /> Assigned Evaluation Meetings
          </h2>
          {meetings.map((m) => (
            <div key={m.id} className="p-4 rounded-xl bg-[#F6F9FC] border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-navy-900 text-sm">{m.title}</p>
                <p className="text-ink-secondary">{m.agenda}</p>
                <p className="font-mono text-[#1E5086] mt-0.5">{m.scheduledAt} · {m.venue || 'Online'}</p>
              </div>
              <span className={`font-bold ${statusColorClass(m.status)}`}>{humanize(m.status)}</span>
            </div>
          ))}
          {meetings.length === 0 && (
            <p className="text-xs text-ink-muted py-8 text-center">No evaluation meetings scheduled for you yet.</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <div key={r.id} className="bg-white border border-hairline rounded-2xl p-5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-navy-900">{r.startupName} — {r.period}</p>
                <span className={`font-bold inline-flex items-center gap-1 ${statusColorClass(r.status)}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> {humanize(r.status)}
                </span>
              </div>
              <p className="text-ink-secondary">{r.activitySummary}</p>
              <p className="text-[11px] text-ink-muted">Submitted {formatDate(r.createdAt)}</p>
            </div>
          ))}
          {reports.length === 0 && (
            <div className="bg-white border border-hairline rounded-2xl p-10 text-center text-xs text-ink-muted">
              No progress reports for your assigned applications yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
