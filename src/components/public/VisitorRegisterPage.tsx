import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Printer, QrCode, ShieldAlert } from 'lucide-react';
import { QrCodeCard } from '../ui/QrCodeCard.tsx';
import { AIF_LOGO_PATH } from '../ui/LoadingScreen.tsx';
import { useToast } from '../ui/Toast.tsx';
import { formatDateTime } from '../../lib/utils.ts';

interface VisitorRegisterPageProps {
  qrCodeToken?: string;
  onBack: () => void;
  onOpenLogin: () => void;
}

export function VisitorRegisterPage({ qrCodeToken = '', onBack, onOpenLogin }: VisitorRegisterPageProps) {
  const { notify } = useToast();
  const [qrStatus, setQrStatus] = useState<{ checking: boolean; active: boolean; label: string; error: string }>({
    checking: Boolean(qrCodeToken),
    active: !qrCodeToken,
    label: 'AIF Visitor Registration',
    error: '',
  });
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    organization: '',
    purpose: '',
    hostName: '',
    notes: '',
    expectedDate: new Date().toISOString().slice(0, 10),
    expectedTime: new Date().toTimeString().slice(0, 5),
    groupSize: 1,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [pass, setPass] = useState<any | null>(null);

  useEffect(() => {
    if (!qrCodeToken) return;
    setQrStatus((prev) => ({ ...prev, checking: true, error: '' }));
    fetch(`/api/public/visitor-qr-status?code=${encodeURIComponent(qrCodeToken)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.active) {
          setQrStatus({
            checking: false,
            active: false,
            label: json.label || 'Visitor Registration',
            error: json.error || 'This entrance QR code is currently inactive. Please contact reception.',
          });
        } else {
          setQrStatus({
            checking: false,
            active: true,
            label: json.label || 'AIF Main Entrance Visitor Registration',
            error: '',
          });
        }
      })
      .catch(() => {
        setQrStatus({
          checking: false,
          active: false,
          label: 'Visitor Registration',
          error: 'Could not verify entrance QR status. Please check your connection.',
        });
      });
  }, [qrCodeToken]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/visitor-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, qrCodeToken }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not complete visitor registration.');
        return;
      }
      setPass(json.visitor);
      notify('Unique temporary Visitor Gate Pass QR generated.', 'success');
    } catch {
      setErrorMsg('Network error submitting visitor registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9FC] flex flex-col">
      <header className="bg-white border-b border-hairline sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button onClick={onBack} className="flex items-center gap-2.5 text-left cursor-pointer">
            <img src={AIF_LOGO_PATH} alt="AIF" className="w-9 h-9 object-contain" />
            <div>
              <span className="font-bold text-sm text-[#1E5086] block leading-tight">
                Agni Incubation Foundation
              </span>
              <span className="text-[11px] text-ink-muted block">Visitor Registration &amp; Gate Pass</span>
            </div>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-3 py-1.5 text-xs font-bold text-[#1E5086] border border-[#1E5086] rounded-lg cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-secondary hover:text-navy-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8">
        {qrStatus.checking ? (
          <div className="bg-white border border-hairline rounded-2xl p-10 text-center space-y-3">
            <QrCode className="w-10 h-10 text-[#1E5086] mx-auto animate-pulse" />
            <p className="text-sm font-semibold text-navy-900">Verifying entrance registration QR...</p>
          </div>
        ) : !qrStatus.active ? (
          <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-3 shadow-sm">
            <ShieldAlert className="w-12 h-12 text-[#C8102E] mx-auto" />
            <h1 className="text-xl font-bold text-navy-900">Registration QR Inactive</h1>
            <p className="text-sm text-ink-secondary">{qrStatus.error}</p>
            <button
              type="button"
              onClick={onBack}
              className="mt-2 px-5 py-2.5 text-xs font-bold text-white bg-[#1E5086] rounded-lg cursor-pointer"
            >
              Return Home
            </button>
          </div>
        ) : pass ? (
          <div className="bg-white border border-hairline rounded-2xl overflow-hidden shadow-md">
            <div className="bg-gradient-to-r from-[#1E5086] to-[#164473] text-white px-6 py-5 border-b-4 border-[#FFCC00] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#FFCC00] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Registration Saved
                </p>
                <h1 className="text-xl font-bold mt-1">Individual Temporary Gate Pass</h1>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-navy-950 bg-[#FFCC00] rounded-lg cursor-pointer print:hidden"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            </div>
            <div className="p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
              <QrCodeCard
                value={pass.passToken}
                title={pass.name}
                subtitle={`${pass.organization || 'Visitor'} · Meeting: ${pass.hostName}`}
                size={190}
                allowDownload
                downloadFileName={`AIF-Gate-Pass-${pass.passToken}.png`}
              />
              <div className="w-full max-w-md grid grid-cols-2 gap-3 text-left text-xs bg-[#F6F9FC] border border-hairline rounded-xl p-4">
                <div>
                  <span className="text-ink-muted block">Pass Token</span>
                  <span className="font-mono font-bold text-[#1E5086]">{pass.passToken}</span>
                </div>
                <div>
                  <span className="text-ink-muted block">Status</span>
                  <span className="font-bold text-amber-700 capitalize">{pass.status} (Awaiting Entry Confirmation)</span>
                </div>
                <div>
                  <span className="text-ink-muted block">Visit Date &amp; Time</span>
                  <span className="font-semibold text-navy-900">{pass.expectedDate} · {pass.expectedTime}</span>
                </div>
                <div>
                  <span className="text-ink-muted block">Valid Until</span>
                  <span className="font-semibold text-navy-900">{formatDateTime(pass.passExpiresAt)}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-ink-muted block">Purpose</span>
                  <span className="font-semibold text-navy-900">{pass.purpose}</span>
                </div>
              </div>
              <p className="text-[11px] text-ink-secondary max-w-md leading-relaxed">
                Show this unique temporary Gate Pass QR at the AIF security desk for verification and entry confirmation. Scan again when exiting.
              </p>
              <button
                type="button"
                onClick={() => setPass(null)}
                className="px-4 py-2 text-xs font-bold text-[#1E5086] border border-[#1E5086] rounded-lg cursor-pointer print:hidden"
              >
                Register Another Visitor
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white border border-hairline rounded-2xl overflow-hidden shadow-md">
            <div className="bg-gradient-to-r from-[#1E5086] to-[#164473] text-white px-6 py-5 border-b-4 border-[#FFCC00]">
              <p className="text-xs font-bold text-[#FFCC00] inline-flex items-center gap-1.5">
                <QrCode className="w-4 h-4" />
                {qrStatus.label}
              </p>
              <h1 className="text-xl font-bold mt-1">Visitor Entry Registration</h1>
              <p className="text-xs text-white/85 mt-0.5">
                Complete this form to receive your unique temporary Gate Pass QR.
              </p>
            </div>

            <div className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">Mobile Number *</label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 9XXXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="visitor@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">Organization / Institution</label>
                  <input
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                    placeholder="Company or College name"
                    className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">Person to Meet *</label>
                  <input
                    required
                    value={form.hostName}
                    onChange={(e) => setForm({ ...form, hostName: e.target.value })}
                    placeholder="e.g. Incubation Manager / Startup Name"
                    className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">Group Size</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={form.groupSize}
                    onChange={(e) => setForm({ ...form, groupSize: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">Visit Date *</label>
                  <input
                    required
                    type="date"
                    value={form.expectedDate}
                    onChange={(e) => setForm({ ...form, expectedDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">Visit Time *</label>
                  <input
                    required
                    type="time"
                    value={form.expectedTime}
                    onChange={(e) => setForm({ ...form, expectedTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Purpose of Visit *</label>
                <input
                  required
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  placeholder="e.g. Startup pitch meeting, lab visit, partnership discussion"
                  className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Visit Details / Additional Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional details about your visit or equipment brought in"
                  className="w-full px-3.5 py-2.5 text-sm border border-hairline rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 text-sm font-bold text-white bg-[#1E5086] hover:bg-[#164473] rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Generating Gate Pass...' : 'Submit & Generate Temporary Gate Pass QR'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
