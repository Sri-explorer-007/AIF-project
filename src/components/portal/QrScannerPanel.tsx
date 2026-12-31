import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  LogIn,
  LogOut,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { formatDateTime, humanize, statusColorClass } from '../../lib/utils.ts';
import { useToast } from '../ui/Toast.tsx';

type ValidationStatus =
  | 'valid'
  | 'pending_approval'
  | 'expired'
  | 'already_checked_in'
  | 'already_checked_out'
  | 'rejected'
  | 'revoked'
  | 'common_registration_qr'
  | 'invalid_qr'
  | 'not_found';

interface LookupResult {
  type: 'member' | 'visitor';
  validationStatus?: ValidationStatus;
  validationMessage?: string;
  person?: {
    id: number;
    fullName: string;
    email: string;
    phone: string;
    photoUrl: string;
    category: string;
    department: string;
    registerNumber: string;
    employeeId: string;
    status: string;
    qrToken: string;
  };
  activeEntry?: { id: number; gate: string; entryTime: string } | null;
  visitor?: {
    id: number;
    name: string;
    organization: string;
    phone: string;
    purpose: string;
    hostName: string;
    expectedDate: string;
    expectedTime: string;
    status: string;
    passToken: string;
    passExpiresAt?: string | null;
    checkInAt?: string | null;
    checkOutAt?: string | null;
    entryGate?: string | null;
    exitGate?: string | null;
  };
}

interface InsideRow {
  id: number;
  userId: number;
  fullName: string;
  category: string;
  department: string;
  registerNumber: string;
  gate: string;
  method: string;
  entryTime: string;
}

interface LogRow {
  id: number;
  userId: number;
  fullName: string;
  category: string;
  department: string;
  gate: string;
  method: string;
  entryTime: string;
  exitTime: string | null;
  status: string;
  correctionReason: string;
}

export function QrScannerPanel({
  isAdmin,
  scanMode = 'both',
}: {
  isAdmin: boolean;
  scanMode?: 'both' | 'entry' | 'exit';
}) {
  const { notify } = useToast();
  const [query, setQuery] = useState('');
  const [gate, setGate] = useState('Main Incubation Gate');
  const [method, setMethod] = useState<'qr' | 'manual'>('manual');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [lookup, setLookup] = useState<LookupResult | null>(null);
  const [lookupError, setLookupError] = useState<{ status: ValidationStatus; message: string } | null>(null);
  const [inside, setInside] = useState<InsideRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startPendingRef = useRef(false);

  const refreshData = useCallback(async () => {
    try {
      const [inRes, logRes] = await Promise.all([
        authFetch('/api/security/inside'),
        authFetch('/api/security/logs'),
      ]);
      if (inRes.ok) setInside((await inRes.json()).inside || []);
      if (logRes.ok) setLogs((await logRes.json()).logs || []);
    } catch {
      // keep existing rows visible
    }
  }, []);

  const stopCamera = useCallback(async () => {
    if (scannerRef.current) {
      const inst = scannerRef.current;
      scannerRef.current = null;
      try {
        if (inst.isScanning) await inst.stop();
        inst.clear();
      } catch {
        // ignore stop errors
      }
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    refreshData();
    return () => {
      stopCamera();
    };
  }, [refreshData, stopCamera]);

  const performLookup = useCallback(
    async (value: string, via: 'qr' | 'manual') => {
      const trimmed = value.trim();
      if (!trimmed) {
        setLookupError({ status: 'invalid_qr', message: 'Invalid QR Code: scanned value is empty.' });
        return;
      }
      setLoading(true);
      setMethod(via);
      setLookupError(null);
      try {
        const res = await authFetch(`/api/security/lookup?q=${encodeURIComponent(trimmed)}`);
        const json = await res.json();
        if (!res.ok) {
          setLookup(null);
          const status: ValidationStatus = json.validationStatus || (res.status === 404 ? 'not_found' : 'invalid_qr');
          const msg = json.error || 'Visitor Not Found.';
          setLookupError({ status, message: msg });
          notify(msg, 'error');
          return;
        }
        setLookup(json);
        if (json.validationMessage) {
          notify(
            json.validationMessage,
            json.validationStatus === 'expired' || json.validationStatus === 'already_checked_out'
              ? 'error'
              : 'success',
          );
        }
      } catch {
        setLookup(null);
        setLookupError({
          status: 'invalid_qr',
          message: 'Network error validating QR pass. Please verify connection and retry.',
        });
        notify('Lookup failed. Check connection.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [notify],
  );

  // Start camera AFTER container is mounted and visible (fixes html5-qrcode height-0 initialization bug)
  useEffect(() => {
    if (!scanning || !startPendingRef.current) return;
    startPendingRef.current = false;

    const begin = async () => {
      try {
        const qr = new Html5Qrcode('aif-qr-reader');
        scannerRef.current = qr;
        await qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 }, aspectRatio: 1 },
          (decodedText) => {
            setQuery(decodedText);
            performLookup(decodedText, 'qr');
            stopCamera();
          },
          () => {},
        );
      } catch (err: any) {
        const rawMsg = String(err?.message || err || '');
        let friendly = 'Camera could not be started on this device. Use manual search below.';
        if (/permission|denied|NotAllowed/i.test(rawMsg)) {
          friendly = 'Camera permission denied. Allow camera access in your browser settings or use manual search below.';
        } else if (/NotFound|no camera|requested device/i.test(rawMsg)) {
          friendly = 'No camera detected on this device. Use manual ID, phone, or VIS- token search below.';
        }
        setCameraError(friendly);
        setScanning(false);
        scannerRef.current = null;
        notify(friendly, 'info');
      }
    };
    begin();
  }, [scanning, performLookup, stopCamera, notify]);

  const startCamera = () => {
    setCameraError('');
    setLookupError(null);
    startPendingRef.current = true;
    setScanning(true);
  };

  const recordEntry = async (userId: number) => {
    setActionBusy(true);
    try {
      const res = await authFetch('/api/security/entry', {
        method: 'POST',
        body: JSON.stringify({ userId, gate, method }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Entry denied.', 'error');
        return;
      }
      notify('Entry Recorded Successfully.', 'success');
      await refreshData();
      if (lookup?.person) await performLookup(lookup.person.qrToken, method);
    } catch {
      notify('Error recording entry.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const recordExit = async (userId: number) => {
    setActionBusy(true);
    try {
      const res = await authFetch('/api/security/exit', {
        method: 'POST',
        body: JSON.stringify({ userId }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Checkout denied.', 'error');
        return;
      }
      notify('Exit Recorded Successfully.', 'success');
      await refreshData();
      if (lookup?.person) await performLookup(lookup.person.qrToken, method);
    } catch {
      notify('Error recording exit.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const updateVisitorStatus = async (id: number, status: 'approved' | 'checked_in' | 'checked_out') => {
    setActionBusy(true);
    try {
      const res = await authFetch(`/api/visitors/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, gate }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Failed to update visitor.', 'error');
        return;
      }
      const msg =
        status === 'approved'
          ? 'Visitor pass approved. Ready for check-in.'
          : status === 'checked_in'
            ? `Entry Recorded Successfully at ${gate}.`
            : `Exit Recorded Successfully at ${gate}.`;
      notify(msg, 'success');
      if (lookup?.visitor) {
        setLookup({
          ...lookup,
          validationStatus:
            status === 'approved'
              ? 'valid'
              : status === 'checked_in'
                ? 'already_checked_in'
                : 'already_checked_out',
          validationMessage: msg,
          visitor: json.visitor,
        });
      }
      await refreshData();
    } catch {
      notify('Network error updating visitor status.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const correctMissingCheckout = async (logId: number) => {
    const reason = window.prompt('Enter authorized correction reason for closing this entry:');
    if (!reason || reason.trim().length < 4) return;
    const res = await authFetch(`/api/security/logs/${logId}/correct`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
    if (res.ok) {
      notify('Entry closed with correction reason.', 'success');
      await refreshData();
    }
  };

  const renderStatusBanner = (status?: ValidationStatus, message?: string) => {
    if (!status || !message) return null;
    const isGood = status === 'valid';
    const isWarn = status === 'pending_approval' || status === 'already_checked_in';
    const Icon = isGood ? CheckCircle2 : isWarn ? AlertTriangle : XCircle;
    return (
      <div
        className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold border ${
          isGood
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : isWarn
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-red-50 border-red-200 text-red-800'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{message}</span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900">
            {scanMode === 'entry'
              ? 'Visitor Entry Scanner'
              : scanMode === 'exit'
                ? 'Visitor Exit Scanner'
                : 'Visitor & Member QR Verification'}
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
            {scanMode === 'entry'
              ? 'Scan a visitor Gate Pass QR (VIS-...) to validate and record campus entry.'
              : scanMode === 'exit'
                ? 'Scan an active visitor Gate Pass QR (VIS-...) to record campus exit.'
                : 'Scan an individual Gate Pass QR (VIS-...) or search manually by token, name, phone, or ID.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select Gate"
            value={gate}
            onChange={(e) => setGate(e.target.value)}
            className="px-3 py-2 text-sm border border-hairline rounded-lg bg-surface"
          >
            <option>Main Incubation Gate</option>
            <option>AICTE-IDEA Lab Entry</option>
            <option>Co-Working Reception</option>
          </select>
          <span className="font-mono text-xs sm:text-sm font-semibold text-navy-900 tabular-nums px-3 py-2 bg-surface border border-hairline rounded-lg">
            Inside: {inside.length}
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Agni-Blue QR Scanner Terminal */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-navy-950 rounded-2xl p-4 sm:p-6 text-white shadow-md">
            <div className="relative rounded-xl overflow-hidden bg-navy-900 border border-white/15 min-h-[250px] flex flex-col items-center justify-center p-3">
              <div className="absolute top-3 left-3 w-7 h-7 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg pointer-events-none z-10" />
              <div className="absolute top-3 right-3 w-7 h-7 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg pointer-events-none z-10" />
              <div className="absolute bottom-3 left-3 w-7 h-7 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg pointer-events-none z-10" />
              <div className="absolute bottom-3 right-3 w-7 h-7 border-b-4 border-r-4 border-emerald-400 rounded-br-lg pointer-events-none z-10" />

              {scanning ? (
                <div id="aif-qr-reader" className="w-full min-h-[240px] rounded-lg overflow-hidden" />
              ) : (
                <div className="flex flex-col items-center text-center py-4 px-2">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white text-navy-950 flex items-center justify-center shadow-lg mb-3">
                    <QrCode className="w-12 h-12 sm:w-16 sm:h-16" />
                  </div>
                  <p className="font-display text-base font-semibold text-white">Scan Individual Gate Pass QR</p>
                  <p className="text-xs text-white/75 mt-1">
                    Or enter token (<span className="font-mono">VIS-...</span>), phone, or name below
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="mt-3 rounded-lg bg-amber-500/20 border border-amber-300/40 px-3 py-2 text-xs text-amber-100">
                {cameraError}
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={scanning ? stopCamera : startCamera}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-bold text-navy-950 bg-gold-400 hover:bg-gold-500 rounded-xl transition-colors cursor-pointer"
              >
                {scanning ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                {scanning ? 'Stop Camera' : 'Start QR Camera'}
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                performLookup(query, 'manual');
              }}
              className="mt-3 flex gap-2"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-white/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="VIS- token, name, phone, ID..."
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-navy-900 border border-white/20 text-white placeholder:text-white/55 rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 text-sm font-bold text-white bg-royal-500 hover:bg-royal-600 rounded-xl disabled:opacity-50 shrink-0 cursor-pointer"
              >
                {loading ? '...' : 'Verify'}
              </button>
            </form>
          </div>

          {/* Person / Visitor Verification Card */}
          <div className="bg-surface border border-hairline rounded-2xl p-4 sm:p-5 space-y-4">
            <h3 className="text-sm font-bold text-navy-900">Verification Result</h3>

            {lookupError && renderStatusBanner(lookupError.status, lookupError.message)}

            {lookup && lookup.type === 'member' && lookup.person ? (
              <div className="space-y-4">
                {renderStatusBanner(lookup.validationStatus, lookup.validationMessage)}
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-royal-50 text-royal-600 font-display text-xl font-bold flex items-center justify-center shrink-0 overflow-hidden border border-hairline">
                    {lookup.person.photoUrl ? (
                      <img src={lookup.person.photoUrl} alt={lookup.person.fullName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      lookup.person.fullName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-bold text-navy-900 truncate">{lookup.person.fullName}</p>
                    <p className="text-xs text-royal-600 font-medium">
                      {humanize(lookup.person.category)} · {lookup.person.department || 'AIF'}
                    </p>
                    <p className="text-xs font-mono text-ink-muted tabular-nums break-all">
                      {lookup.person.registerNumber || lookup.person.employeeId || lookup.person.qrToken}
                    </p>
                    <p className={`text-xs font-semibold mt-0.5 ${statusColorClass(lookup.person.status)}`}>
                      Account: {humanize(lookup.person.status)}
                    </p>
                  </div>
                </div>

                {lookup.activeEntry && (
                  <p className="text-xs text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    Currently inside via {lookup.activeEntry.gate} since {formatDateTime(lookup.activeEntry.entryTime)}
                  </p>
                )}

                <div className={scanMode === 'both' ? 'grid grid-cols-2 gap-3 pt-1' : 'pt-1'}>
                  {scanMode !== 'exit' && (
                    <button
                      disabled={actionBusy || Boolean(lookup.activeEntry) || lookup.person.status !== 'active'}
                      onClick={() => recordEntry(lookup.person!.id)}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      {scanMode === 'entry' ? 'Confirm Entry (Check In)' : 'Check In'}
                    </button>
                  )}
                  {scanMode !== 'entry' && (
                    <button
                      disabled={actionBusy || !lookup.activeEntry}
                      onClick={() => recordExit(lookup.person!.id)}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      {scanMode === 'exit' ? 'Confirm Exit (Check Out)' : 'Check Out'}
                    </button>
                  )}
                </div>
              </div>
            ) : lookup && lookup.type === 'visitor' && lookup.visitor ? (
              (() => {
                const v = lookup.visitor;
                const isExpired = Boolean(v.passExpiresAt && new Date(v.passExpiresAt).getTime() < Date.now());
                return (
                  <div className="space-y-4">
                    {renderStatusBanner(lookup.validationStatus, lookup.validationMessage)}
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-royal-600">Individual Temporary Gate Pass</p>
                      <p className="text-base font-bold text-navy-900">{v.name}</p>
                      <p className="text-xs text-ink-secondary">
                        {v.organization || 'Individual Visitor'} · Phone: {v.phone}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        Host: <strong className="text-navy-900">{v.hostName}</strong> · Purpose: {v.purpose}
                      </p>
                      <p className="text-[11px] font-mono text-ink-muted break-all pt-1">
                        Token: {v.passToken}
                        {v.passExpiresAt ? ` · Valid until ${formatDateTime(v.passExpiresAt)}` : ''}
                      </p>
                      {v.checkInAt && (
                        <p className="text-[11px] text-emerald-700 font-medium">
                          Entry: {formatDateTime(v.checkInAt)} ({v.entryGate || gate})
                        </p>
                      )}
                      {v.checkOutAt && (
                        <p className="text-[11px] text-navy-900 font-medium">
                          Exit: {formatDateTime(v.checkOutAt)} ({v.exitGate || gate})
                        </p>
                      )}
                    </div>
                    {v.status === 'pending' && !isExpired && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => updateVisitorStatus(v.id, 'approved')}
                        className="w-full py-2.5 text-xs font-bold text-navy-950 bg-gold-400 hover:bg-gold-500 rounded-xl disabled:opacity-50 cursor-pointer"
                      >
                        Approve Visitor Pass Now
                      </button>
                    )}
                    <div className={scanMode === 'both' ? 'grid grid-cols-2 gap-3' : ''}>
                      {scanMode !== 'exit' && (
                        <button
                          disabled={actionBusy || v.status !== 'approved' || isExpired}
                          onClick={() => updateVisitorStatus(v.id, 'checked_in')}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-3 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl disabled:opacity-40 cursor-pointer"
                        >
                          <LogIn className="w-4 h-4" />
                          {scanMode === 'entry' ? 'Confirm Entry (Check In)' : 'Check In'}
                        </button>
                      )}
                      {scanMode !== 'entry' && (
                        <button
                          disabled={actionBusy || v.status !== 'checked_in'}
                          onClick={() => updateVisitorStatus(v.id, 'checked_out')}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl disabled:opacity-40 cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          {scanMode === 'exit' ? 'Confirm Exit (Check Out)' : 'Check Out'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()
            ) : !lookupError ? (
              <p className="text-xs text-ink-muted py-6 text-center bg-canvas rounded-xl border border-hairline">
                Scan a Gate Pass QR code or search by VIS- token, name, phone, or register number before confirming entry.
              </p>
            ) : null}
          </div>
        </div>

        {/* Live Campus Occupancy + History */}
        <div className="lg:col-span-7 space-y-6 min-w-0">
          <div className="bg-surface border border-hairline rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-hairline flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900 inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                Currently Inside Campus ({inside.length})
              </h3>
              <button
                onClick={refreshData}
                className="inline-flex items-center gap-1 text-xs font-semibold text-royal-600 hover:text-navy-900 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[500px]">
                <thead className="bg-surface-muted text-xs text-ink-secondary">
                  <tr>
                    <th className="px-4 py-2.5">Member</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Gate</th>
                    <th className="px-4 py-2.5">Entered</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {inside.map((row) => (
                    <tr key={row.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-3 font-medium text-navy-900">{row.fullName}</td>
                      <td className="px-4 py-3 text-ink-secondary text-xs">{humanize(row.category)}</td>
                      <td className="px-4 py-3 text-ink-secondary text-xs">{row.gate}</td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-muted tabular-nums">{formatDateTime(row.entryTime)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => recordExit(row.userId)}
                          className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                        >
                          Check Out
                        </button>
                      </td>
                    </tr>
                  ))}
                  {inside.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-muted">No members currently checked in.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-hairline">
              <h3 className="text-sm font-bold text-navy-900">Recent Entry / Exit History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[540px]">
                <thead className="bg-surface-muted text-xs text-ink-secondary">
                  <tr>
                    <th className="px-4 py-2.5">Member</th>
                    <th className="px-4 py-2.5">Gate</th>
                    <th className="px-4 py-2.5">Entry</th>
                    <th className="px-4 py-2.5">Exit</th>
                    <th className="px-4 py-2.5">Status</th>
                    {isAdmin && <th className="px-4 py-2.5 text-right">Fix</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {logs.map((row) => (
                    <tr key={row.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-3 font-medium text-navy-900">{row.fullName}</td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">{row.gate} · {row.method.toUpperCase()}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{formatDateTime(row.entryTime)}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{formatDateTime(row.exitTime)}</td>
                      <td className={`px-4 py-3 text-xs font-semibold ${statusColorClass(row.status)}`}>{humanize(row.status)}</td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          {row.status === 'open' && (
                            <button
                              onClick={() => correctMissingCheckout(row.id)}
                              className="text-xs font-medium text-amber-700 hover:underline cursor-pointer"
                            >
                              Close
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-muted">No entry/exit logs recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
