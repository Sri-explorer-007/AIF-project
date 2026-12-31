import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Plus, QrCode, ShieldCheck } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { UserProfile } from '../../lib/types.ts';
import { formatDateTime, humanize, statusColorClass } from '../../lib/utils.ts';
import { QrCodeCard } from '../ui/QrCodeCard.tsx';
import { useToast } from '../ui/Toast.tsx';

interface VisitorDashboardProps {
  user: UserProfile;
}

export function VisitorDashboard({ user }: VisitorDashboardProps) {
  const { notify } = useToast();
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: user.fullName || '',
    phone: user.phone || '',
    email: user.email || '',
    organization: user.organization || '',
    purpose: '',
    hostName: '',
    expectedDate: new Date().toISOString().slice(0, 10),
    expectedTime: '10:30',
    groupSize: 1,
  });

  const loadVisits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/visitors/mine');
      if (res.ok) {
        const d = await res.json();
        setVisits(d.visitors || []);
      }
    } catch {
      notify('Could not load your visitor passes.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadVisits();
  }, [loadVisits]);

  const submitVisit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await authFetch('/api/visitors', {
        method: 'POST',
        body: JSON.stringify({ ...form, visitorType: 'pre_registered' }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Could not submit visitor request.', 'error');
        return;
      }
      notify('Temporary Visitor Gate Pass QR created.', 'success');
      setShowForm(false);
      setForm((prev) => ({ ...prev, purpose: '', hostName: '' }));
      await loadVisits();
    } catch {
      notify('Network error creating visit request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const activePass = visits.find((v) => ['pending', 'approved', 'checked_in'].includes(v.status)) || visits[0] || null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1E5086] to-[#164473] text-white p-6 border-b-4 border-[#FFCC00] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#FFCC00] inline-flex items-center gap-1.5">
            <QrCode className="w-4 h-4" /> Visitor Interface &amp; Gate Pass
          </p>
          <h1 className="text-2xl font-bold mt-1">{user.fullName}</h1>
          <p className="text-xs text-white/85 mt-1">
            View your individual temporary Gate Pass QR and track entry/exit status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-navy-950 bg-[#FFCC00] hover:bg-gold-500 rounded-xl cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'New Visit Request'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submitVisit} className="bg-white border border-hairline rounded-2xl p-6 space-y-4 shadow-sm">
          <h2 className="text-base font-bold text-[#1E5086]">Register a New Visit</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3.5 py-2.5 text-sm border border-hairline rounded-lg" />
            <input required placeholder="Mobile Number *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3.5 py-2.5 text-sm border border-hairline rounded-lg" />
            <input placeholder="Organization" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="px-3.5 py-2.5 text-sm border border-hairline rounded-lg" />
            <input required placeholder="Person to Meet *" value={form.hostName} onChange={(e) => setForm({ ...form, hostName: e.target.value })} className="px-3.5 py-2.5 text-sm border border-hairline rounded-lg" />
            <input required type="date" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} className="px-3.5 py-2.5 text-sm border border-hairline rounded-lg" />
            <input required type="time" value={form.expectedTime} onChange={(e) => setForm({ ...form, expectedTime: e.target.value })} className="px-3.5 py-2.5 text-sm border border-hairline rounded-lg" />
            <input required placeholder="Purpose of Visit *" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="sm:col-span-2 px-3.5 py-2.5 text-sm border border-hairline rounded-lg" />
          </div>
          <button type="submit" disabled={submitting} className="px-5 py-2.5 text-xs font-bold text-white bg-[#1E5086] rounded-lg cursor-pointer">
            {submitting ? 'Submitting...' : 'Submit & Issue Temporary Pass'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="h-44 bg-white border border-hairline rounded-2xl animate-pulse" />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-hairline rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
            <h2 className="text-sm font-bold text-[#1E5086] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#FFCC00]" />
              Current Temporary Gate Pass
            </h2>
            {activePass ? (
              <>
                <QrCodeCard
                  value={activePass.passToken}
                  title={activePass.name}
                  subtitle={`${activePass.hostName} · ${activePass.expectedDate}`}
                  size={180}
                />
                <div className="w-full text-left text-xs bg-[#F6F9FC] border border-hairline rounded-xl p-3.5 space-y-1.5">
                  <p><strong className="text-navy-900">Token:</strong> <span className="font-mono text-[#1E5086]">{activePass.passToken}</span></p>
                  <p><strong className="text-navy-900">Status:</strong> <span className={`font-bold ${statusColorClass(activePass.status)}`}>{humanize(activePass.status)}</span></p>
                  <p><strong className="text-navy-900">Purpose:</strong> {activePass.purpose}</p>
                  {activePass.checkInAt && <p><strong className="text-navy-900">Checked In:</strong> {formatDateTime(activePass.checkInAt)}</p>}
                  {activePass.checkOutAt && <p><strong className="text-navy-900">Checked Out:</strong> {formatDateTime(activePass.checkOutAt)}</p>}
                </div>
              </>
            ) : (
              <div className="py-10 text-xs text-ink-muted space-y-2">
                <Clock className="w-8 h-8 mx-auto text-slate-300" />
                <p>No active visitor pass yet. Click &ldquo;New Visit Request&rdquo; above to generate your Gate Pass QR.</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-white border border-hairline rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1E5086] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> My Visit History ({visits.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface-muted text-ink-secondary">
                  <tr>
                    <th className="px-4 py-2.5">Pass Token</th>
                    <th className="px-4 py-2.5">Host / Purpose</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Entry / Exit</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {visits.map((v) => (
                    <tr key={v.id}>
                      <td className="px-4 py-3 font-mono font-semibold text-[#1E5086]">{v.passToken}</td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-navy-900">{v.hostName}</p>
                        <p className="text-ink-muted">{v.purpose}</p>
                      </td>
                      <td className="px-4 py-3">{v.expectedDate} {v.expectedTime}</td>
                      <td className="px-4 py-3 font-mono text-[11px] text-ink-secondary">
                        <div>In: {v.checkInAt ? formatDateTime(v.checkInAt) : '-'}</div>
                        <div>Out: {v.checkOutAt ? formatDateTime(v.checkOutAt) : '-'}</div>
                      </td>
                      <td className={`px-4 py-3 font-bold ${statusColorClass(v.status)}`}>{humanize(v.status)}</td>
                    </tr>
                  ))}
                  {visits.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-ink-muted">No visit records yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
