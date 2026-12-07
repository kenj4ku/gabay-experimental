import { MobileDisclosure } from './MobileDisclosure';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Info,
  Lock,
  QrCode,
  ScanLine,
  Search,
  ShieldAlert,
  UserCheck,
  UserX,
} from 'lucide-react';
import { QrScanOutcome, useGabay } from '../context/GabayContext';
import { format24To12 } from '../utils/availability';
import { QrCodePreview } from './QrCodePreview';
import { PresenceStatusText } from './StatusIndicators';

export const FacultyPresenceModule: React.FC = () => {
  const {
    currentUser,
    scanners, isSaving, locationSessions, lastRecordedLocations, rooms, buildings,
    accounts,
    faculty,
    presenceRecords,
    qrScanLogs,
    manilaTime,
    processQrScan,
    getPersonPresence,
    openBuildingInMap,
  } = useGabay();

  const [manualCode, setManualCode] = useState('');
  const [scanMode, setScanMode] = useState<'check-in' | 'check-out'>('check-in');
  const [selectedScannerId, setSelectedScannerId] = useState('');
  const selectedScanner = scanners.find(scanner => scanner.id === selectedScannerId) ?? scanners[0];
  const [lastOutcome, setLastOutcome] = useState<QrScanOutcome | null>(null);
  const [selectedPassCode, setSelectedPassCode] = useState<string>(
    faculty[0]?.qrCodeValue ?? ''
  );

  // Filters for presence records & scan logs
  const [recordSearch, setRecordSearch] = useState('');
  const [recordRoleFilter, setRecordRoleFilter] = useState<'all' | 'faculty' | 'guest'>('all');
  const [recordStatusFilter, setRecordStatusFilter] = useState<
    'all' | 'Present on Campus' | 'Outside Campus'
  >('all');
  const [logFilter, setLogFilter] = useState<
    'all' | 'Accepted - Entry' | 'Accepted - Exit' | 'Rejected'
  >('all');

  // Camera QR Scanner state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraScanPaused, setCameraScanPaused] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraScanPausedRef = useRef(false);
  const cameraRequestRef = useRef(0);

  const stopCamera = () => {
    cameraRequestRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
    cameraScanPausedRef.current = false;
    setCameraScanPaused(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (!cameraActive) return;
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    video.srcObject = streamRef.current;
    video.play().catch(() => {
      if (cancelled) return;
      stopCamera();
      setCameraError('Camera preview could not start. Close other camera apps and try again, or use manual QR entry.');
    });
    return () => {
      cancelled = true;
      video.srcObject = null;
    };
  }, [cameraActive]);

  useEffect(() => {
    if (!cameraActive || cameraScanPaused || currentUser?.role !== 'admin') return;
    let rafId = 0;
    let cancelled = false;

    const scanFrame = async () => {
      if (cancelled || cameraScanPausedRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });
          if (decoded && decoded.data) {
            // Pause before submitting so rerenders or repeated frames cannot toggle twice.
            cameraScanPausedRef.current = true;
            setCameraScanPaused(true);
            const result = await processQrScan(decoded.data, scanMode, selectedScanner?.id);
            setLastOutcome(result);
            return;
          }
        }
      }
      rafId = window.requestAnimationFrame(scanFrame);
    };

    rafId = window.requestAnimationFrame(scanFrame);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [cameraActive, cameraScanPaused, scanMode, processQrScan, currentUser?.role, selectedScanner?.id]);

  const approvedGuests = useMemo(
    () =>
      accounts.filter(
        (a) => a.role === 'guest' && a.status === 'active' && Boolean(a.qrCodeValue)
      ),
    [accounts]
  );

  const pendingGuestSample = useMemo(
    () => accounts.find((a) => a.role === 'guest' && a.status === 'pending') ?? null,
    [accounts]
  );

  const studentSample = useMemo(
    () => accounts.find((a) => a.role === 'student') ?? null,
    [accounts]
  );

  const filteredPresenceRecords = useMemo(() => {
    const q = recordSearch.trim().toLowerCase();
    return presenceRecords.filter((rec) => {
      if (recordRoleFilter !== 'all' && rec.accountRole !== recordRoleFilter) {
        return false;
      }
      if (recordStatusFilter !== 'all' && rec.status !== recordStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.personName.toLowerCase().includes(q) ||
        rec.personId.toLowerCase().includes(q) ||
        rec.accountRole.toLowerCase().includes(q)
      );
    });
  }, [presenceRecords, recordSearch, recordRoleFilter, recordStatusFilter]);

  const filteredLogs = useMemo(() => {
    const q = recordSearch.trim().toLowerCase();
    return qrScanLogs.filter((entry) => {
      if (logFilter !== 'all' && entry.validationResult !== logFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.personName.toLowerCase().includes(q) ||
        entry.scannedValue.toLowerCase().includes(q) ||
        entry.message.toLowerCase().includes(q)
      );
    });
  }, [qrScanLogs, logFilter, recordSearch]);

  // Application-level RBAC check: Only Admin / Guardhouse Personnel
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-xl mx-auto text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6 text-orange-600" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Authorized Guardhouse Access Only
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          The Guardhouse QR scanner and monitoring console is restricted strictly to authorized campus administrators and guardhouse personnel.
        </p>
      </div>
    );
  }

  const startCamera = async () => {
    if (cameraStarting || cameraActive) return;
    setCameraError(null);
    if (!window.isSecureContext) {
      setCameraError('Camera access requires HTTPS. Open the secure tryout link, or use manual QR entry.');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera access is not supported in this browser context. Use manual QR code entry or quick-scan buttons below.'
      );
      return;
    }
    const requestId = ++cameraRequestRef.current;
    setCameraStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (requestId !== cameraRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      cameraScanPausedRef.current = false;
      setCameraScanPaused(false);
      setCameraActive(true);
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return;
      const errorName = error instanceof DOMException ? error.name : '';
      const messages: Record<string, string> = {
        NotAllowedError: 'Camera permission was denied or blocked. Allow camera access in your browser site settings, then try again. Manual QR entry is available below.',
        SecurityError: 'Camera access is blocked by this page or browser policy. Open the HTTPS link directly in your browser, or use manual QR entry.',
        NotFoundError: 'No camera was found. Connect or enable a camera, then try again. Manual QR entry is available below.',
        NotReadableError: 'The camera could not be opened. It may be busy or unavailable to the browser. Close other camera apps and try again, or use manual QR entry.',
        OverconstrainedError: 'No camera matches the requested settings. Try another camera or browser, or use manual QR entry.',
      };
      setCameraError(messages[errorName] ?? 'The camera could not start. Check your camera and browser settings, then try again, or use manual QR entry.');
      setCameraActive(false);
    } finally {
      if (requestId === cameraRequestRef.current) setCameraStarting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await processQrScan(manualCode, scanMode, selectedScanner?.id);
    setLastOutcome(res);
  };

  const handleSimulateScan = async (qrValue: string) => {
    const res = await processQrScan(qrValue, scanMode, selectedScanner?.id);
    setLastOutcome(res);
  };

  const presentFacultyCount = faculty.filter(
    (f) => getPersonPresence(f.id)?.status === 'Present on Campus'
  ).length;
  const presentGuestCount = approvedGuests.filter(
    (g) => getPersonPresence(g.id)?.status === 'Present on Campus'
  ).length;

  const passOptions = [
    ...faculty.map((f) => ({
      qrValue: f.qrCodeValue,
      name: f.name,
      sub: `${f.employeeCode} · Faculty`,
      personId: f.id,
      active: f.qrActive,
    })),
    ...approvedGuests.map((g) => ({
      qrValue: g.qrCodeValue || '',
      name: g.fullName,
      sub: `Approved Guest · ${g.purposeOfVisit || 'Visitor'}`,
      personId: g.id,
      active: Boolean(g.qrActive),
    })),
  ];

  const selectedPass =
    passOptions.find((p) => p.qrValue === selectedPassCode) ?? passOptions[0];

  return (
    <div className="space-y-5">
      {/* Guardhouse Console Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-bold text-orange-700">
              Authorized Scanner Terminal
            </span>
            <span aria-hidden="true">·</span>
            <span>{manilaTime.dateReadable}</span>
            <span aria-hidden="true">·</span>
            <span>Faculty &amp; Approved Guests Only</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Location QR Scanner &amp; Recorded Presence
          </h2>
          <p className="text-xs text-slate-600">
            Accepts active Faculty and Admin-Approved Guest QR passes only. Automatically rejects student codes, unapproved/rejected guest accounts, disabled QR codes, and duplicate entries or invalid exits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-lg bg-blue-50 border border-blue-200 text-xs">
            <span className="text-blue-800">Faculty Present:</span>{' '}
            <strong className="tabular-nums text-blue-900">
              {presentFacultyCount} / {faculty.length}
            </strong>
          </div>
          <div className="px-3.5 py-2 rounded-lg bg-orange-50 border border-orange-200 text-xs">
            <span className="text-orange-800">Guests Present:</span>{' '}
            <strong className="tabular-nums text-orange-900">
              {presentGuestCount}
            </strong>
          </div>
          <button
            type="button"
            onClick={() => openBuildingInMap('guard-house')}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Locate Guardhouse
          </button>
        </div>
      </div>

      {/* Scanner + Pass Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
            <div className="flex items-center gap-2">
              <ScanLine className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Authorized Location Scanner
              </h3>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(
                [
                  { id: 'check-in', label: 'Check in / entry' },
                  { id: 'check-out', label: 'Check out / exit' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={isSaving}
                  aria-pressed={scanMode === m.id}
                  onClick={() => setScanMode(m.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    scanMode === m.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 space-y-5">
            <div className="space-y-2">
              <label htmlFor="scanner-station" className="block text-xs font-semibold text-slate-800">Scanner location and purpose</label>
              <select id="scanner-station" value={selectedScanner?.id ?? ''} disabled={isSaving || cameraActive} onChange={event => setSelectedScannerId(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white p-2 text-sm">
                {scanners.map(scanner => <option key={scanner.id} value={scanner.id}>{scanner.name} - {scanner.purpose.replace('-', ' ')}</option>)}
              </select>
              <p className="text-xs text-slate-600">{selectedScanner ? selectedScanner.name + '. ' + (selectedScanner.purpose === 'guardhouse' ? 'Records campus entry and exit. Campus exit also closes active office or classroom sessions.' : selectedScanner.purpose === 'faculty-office' ? 'Records faculty office check-in and check-out. Campus entry is required.' : 'Records classroom use against a current permitted faculty assignment. Campus entry is required.') : 'No authorized scanner is available for this account.'}</p>
              <p className="text-xs text-slate-500">Select a location before starting the camera. A static QR can be copied. Each scan records an event.</p>
            </div>
            {lastOutcome && (
              <div
                className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                  lastOutcome.ok
                    ? 'bg-blue-50 border-blue-200 text-blue-950'
                    : 'bg-orange-50 border-orange-300 text-orange-950'
                }`}
              >
                {lastOutcome.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="font-bold">
                    {lastOutcome.ok
                      ? 'Valid QR Scan Accepted'
                      : 'QR Scan Validation Rejected'}
                  </p>
                  <p>{lastOutcome.message}</p>
                </div>
              </div>
            )}

            {/* 01. Camera Scanner */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    01. Device Camera QR Scanner
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Scan an active Faculty or Approved Guest QR code using your webcam or mobile camera.
                  </p>
                </div>
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    disabled={cameraStarting || isSaving || !selectedScanner}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {cameraStarting ? 'Waiting for camera permission...' : 'Start Camera Scanner'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                    Stop Camera
                  </button>
                )}
              </div>

              {cameraStarting && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600" role="status">
                  <span>Allow camera access in the browser prompt to continue.</span>
                  <button type="button" onClick={stopCamera} className="font-semibold text-blue-700">
                    Cancel camera request
                  </button>
                </div>
              )}

              {cameraError && (
                <div role="alert" className="p-3 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
              )}

              {cameraActive && (
                <div className="relative rounded-lg overflow-hidden bg-slate-900 aspect-video max-h-64 flex items-center justify-center">
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  <div className="pointer-events-none absolute inset-6 border-2 border-blue-400/80 rounded-lg" />
                </div>
              )}

              {cameraActive && cameraScanPaused && (
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 space-y-2 text-xs text-blue-900">
                  <p role="status">Scanning paused after one QR. Review the result and entry or exit mode before scanning again.</p>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      cameraScanPausedRef.current = false;
                      setCameraScanPaused(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold"
                  >
                    Scan another QR
                  </button>
                </div>
              )}
            </div>

            {/* 02. Manual QR Code Input */}
            <form onSubmit={handleManualSubmit} className="space-y-2">
              <label htmlFor="manual-qr-value" className="block text-xs font-bold text-slate-800">
                02. Manual QR Value
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  id="manual-qr-value"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Enter GABAY-FAC-001-... or GABAY-GUEST-001-..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
                <button
                  type="submit" disabled={isSaving || !selectedScanner}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  Validate &amp; Scan
                </button>
              </div>
            </form>

            {/* 03. Registered Faculty & Approved Guest Quick-Scan */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-800">
                  03. Quick-Scan Authorized Passes &amp; Validation Tests
                </h4>
                <span className="text-[11px] text-slate-500">
                  Mode:{' '}
                  {scanMode === 'check-in' ? 'Check in / entry' : 'Check out / exit'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {faculty.map((member) => {
                  const pres = getPersonPresence(member.id);
                  const isPresent = pres?.status === 'Present on Campus';
                  return (
                    <button
                      key={member.id}
                      type="button"
                      disabled={isSaving || !selectedScanner}
                    onClick={() => handleSimulateScan(member.qrCodeValue)}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white hover:bg-blue-50/40 text-left transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {member.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Faculty · {member.employeeCode}
                          {!member.qrActive ? ' (QR Disabled)' : ''}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md shrink-0 ${
                          isPresent
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isPresent ? (
                          <>
                            <UserCheck className="w-3 h-3" />
                            Present
                          </>
                        ) : (
                          <>
                            <UserX className="w-3 h-3" />
                            Outside
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}

                {approvedGuests.map((guest) => {
                  const pres = getPersonPresence(guest.id);
                  const isPresent = pres?.status === 'Present on Campus';
                  return (
                    <button
                      key={guest.id}
                      type="button"
                      onClick={() =>
                        handleSimulateScan(guest.qrCodeValue || guest.id)
                      }
                      className="flex items-center justify-between p-2.5 rounded-lg border border-orange-200 bg-orange-50/30 hover:bg-orange-50 text-left transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {guest.fullName}
                        </div>
                        <div className="text-[11px] text-orange-700">
                          Approved Guest
                          {!guest.qrActive ? ' (QR Disabled)' : ''}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md shrink-0 ${
                          isPresent
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                      >
                        {isPresent ? 'Present' : 'Outside'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Validation Policy Reject Tests */}
              <div className="pt-2 flex flex-wrap gap-2">
                {pendingGuestSample && (
                  <button
                    type="button"
                    onClick={() => handleSimulateScan(pendingGuestSample.email)}
                    className="px-3 py-1.5 rounded-lg border border-orange-300 bg-orange-50 text-orange-800 text-[11px] font-semibold hover:bg-orange-100 transition-colors"
                  >
                    Test Unapproved Guest Rejection ({pendingGuestSample.fullName})
                  </button>
                )}
                {studentSample && (
                  <button
                    type="button"
                    onClick={() => handleSimulateScan(studentSample.email)}
                    className="px-3 py-1.5 rounded-lg border border-orange-300 bg-orange-50 text-orange-800 text-[11px] font-semibold hover:bg-orange-100 transition-colors"
                  >
                    Test Student Rejection ({studentSample.fullName})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSimulateScan('UNREGISTERED-QR-999')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-[11px] font-semibold hover:bg-slate-100 transition-colors"
                >
                  Test Invalid QR Rejection
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Pass Inspector */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-blue-50/50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Authorized Pass Inspector
                </h3>
              </div>
              <span className="text-[11px] text-slate-500">Faculty &amp; Guests</span>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Select Registered Faculty or Approved Guest
                </label>
                <select
                  value={selectedPass?.qrValue ?? ''}
                  onChange={(e) => setSelectedPassCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  {passOptions.map((opt) => (
                    <option key={opt.qrValue} value={opt.qrValue}>
                      {opt.name} ({opt.sub})
                    </option>
                  ))}
                </select>
              </div>

              {selectedPass && (
                <div className="border border-slate-200 rounded-xl p-5 flex flex-col items-center text-center gap-3 bg-slate-50/50">
                  <QrCodePreview
                    value={selectedPass.qrValue}
                    size={160}
                    label={selectedPass.name}
                  />
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {selectedPass.name}
                    </div>
                    <div className="text-xs text-slate-600">{selectedPass.sub}</div>
                  </div>
                  <PresenceStatusText
                    status={getPersonPresence(selectedPass.personId)?.status}
                    unrecordedFallback
                  />
                  <button
                    type="button"
                    onClick={() => handleSimulateScan(selectedPass.qrValue)}
                    className="w-full mt-1 px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors"
                  >
                    Scan This Pass Now
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-800">
                Strict Guardhouse Policy
              </p>
              <p className="mt-0.5 leading-relaxed">
                Students never scan QR codes at the Guardhouse. Campus presence records are independent of classroom teaching schedules and do not track exact room occupancy.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={recordSearch}
            onChange={(e) => setRecordSearch(e.target.value)}
            placeholder="Search presence records or scan logs by name or code..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={recordRoleFilter}
            onChange={(e) =>
              setRecordRoleFilter(e.target.value as 'all' | 'faculty' | 'guest')
            }
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">All Roles (Faculty &amp; Guests)</option>
            <option value="faculty">Faculty Only</option>
            <option value="guest">Approved Guests Only</option>
          </select>
          <select
            value={recordStatusFilter}
            onChange={(e) =>
              setRecordStatusFilter(
                e.target.value as 'all' | 'Present on Campus' | 'Outside Campus'
              )
            }
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">All Presence Statuses</option>
            <option value="Present on Campus">Present on Campus</option>
            <option value="Outside Campus">Outside Campus</option>
          </select>
        </div>
      </div>

      {/* Campus Presence Records Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Campus Presence Records ({filteredPresenceRecords.length})
          </h3>
          <span className="text-[11px] text-slate-500">
            Active Entry / Exit Monitoring
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Entry Time</th>
                <th className="py-2.5 px-4">Exit Time</th>
                <th className="py-2.5 px-4">Presence Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredPresenceRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No matching presence records found.
                  </td>
                </tr>
              ) : (
                filteredPresenceRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {rec.personName}
                    </td>
                    <td className="py-2.5 px-4 capitalize">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          rec.accountRole === 'faculty'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-orange-50 text-orange-700'
                        }`}
                      >
                        {rec.accountRole}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 tabular-nums text-slate-600">
                      {rec.date}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums text-slate-700">
                      {rec.entryTime ? format24To12(rec.entryTime) : '—'}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums text-slate-700">
                      {rec.exitTime ? format24To12(rec.exitTime) : '—'}
                    </td>
                    <td className="py-2.5 px-4">
                      <PresenceStatusText status={rec.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Validation Scan Attempt Logs */}
      <MobileDisclosure title={"View scan history (" + filteredLogs.length + ")"}>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            QR Scan Validation History ({filteredLogs.length})
          </h3>
          <select
            value={logFilter}
            onChange={(e) =>
              setLogFilter(
                e.target.value as
                  | 'all'
                  | 'Accepted - Entry'
                  | 'Accepted - Exit'
                  | 'Rejected'
              )
            }
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">All Scan Results</option>
            <option value="Accepted - Entry">Accepted - Entry</option>
            <option value="Accepted - Exit">Accepted - Exit</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="p-6 text-xs text-slate-500 text-center">
            No QR scans have been processed during this session yet. Use the scanner controls above to test entries, exits, and rejections.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        log.validationResult === 'Rejected'
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {log.validationResult}
                    </span>
                    <span className="font-bold text-slate-900">
                      {log.personName}
                    </span>
                    <span className="text-[11px] text-slate-500 capitalize">
                      ({log.accountRole})
                    </span>
                  </div>
                  <p className="text-slate-600">{log.message}</p>
                </div>
                <div className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                  {log.timestamp}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      </MobileDisclosure>
    </div>
  );
};
