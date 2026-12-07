import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  QrCode,
  Save,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import { format24To12, timeToMinutes } from '../utils/availability';
import { QrCodePreview } from './QrCodePreview';
import { ConfirmationStatusText, PresenceStatusText } from './StatusIndicators';

export const MyQrProfileModule: React.FC = () => {
  const {
    currentUser,
    faculty,
    schedules,
    rooms,
    presenceRecords,
    getPersonPresence,
    updateOwnFacultyProfile,
  } = useGabay();

  const myFaculty = useMemo(
    () =>
      currentUser?.role === 'faculty'
        ? faculty.find((f) => f.id === currentUser.facultyId) ?? null
        : null,
    [currentUser, faculty]
  );

  const [contactInput, setContactInput] = useState(
    myFaculty?.contactNumber ?? ''
  );
  const [noteInput, setNoteInput] = useState(myFaculty?.officeNote ?? '');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  if (!currentUser) return null;

  // GUEST PROFILE & QR APPROVAL STATUS
  if (currentUser.role === 'guest') {
    const presence = getPersonPresence(currentUser.id);
    const isApproved = currentUser.status === 'active';
    const isRejected = currentUser.status === 'rejected';
    const hasActiveQr =
      isApproved && currentUser.qrActive && Boolean(currentUser.qrCodeValue);

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-blue-50/40 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-blue-700">
                Campus Guest Account
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                {currentUser.fullName}
              </h2>
            </div>
            <span
              className={`px-3 py-1 rounded-md text-xs font-bold ${
                isApproved
                  ? 'bg-blue-600 text-white'
                  : isRejected
                    ? 'bg-slate-200 text-slate-800'
                    : 'bg-orange-100 text-orange-800 border border-orange-300'
              }`}
            >
              {isApproved
                ? 'Approved Guest'
                : isRejected
                  ? 'Registration Rejected'
                  : 'Pending Approval'}
            </span>
          </div>

          <div className="p-6 space-y-5">
            {!isApproved && !isRejected && (
              <div className="p-4 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-900 flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Account Status: Pending Approval</p>
                  <p className="leading-relaxed">
                    Your guest registration is awaiting administrator review. You cannot use an active guest QR code or access full campus navigation features until an administrator approves your request and issues your QR pass.
                  </p>
                </div>
              </div>
            )}

            {isRejected && (
              <div className="p-4 rounded-lg bg-slate-100 border border-slate-300 text-xs text-slate-800 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Account Status: Rejected</p>
                  <p>
                    {currentUser.rejectionReason ||
                      'Your guest registration request was declined. QR code issuance is disabled.'}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border border-slate-200 rounded-lg p-4 bg-slate-50/50">
              <div>
                <div className="text-slate-500">Full Name</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {currentUser.fullName}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Email Address</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {currentUser.email}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Contact Number</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {currentUser.contactNumber || '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Purpose of Visit</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {currentUser.purposeOfVisit || '—'}
                </div>
              </div>
            </div>

            {hasActiveQr ? (
              <div className="border border-blue-200 rounded-xl p-5 bg-blue-50/30 flex flex-col sm:flex-row items-center justify-between gap-5">
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
                    <QrCode className="w-4 h-4 text-blue-600" />
                    Issued Guest QR Code Pass
                  </div>
                  <p className="text-slate-600 max-w-sm leading-relaxed">
                    Present this unique QR code to authorized personnel at the campus Guardhouse upon entry and exit. This QR code is assigned exclusively to your guest account.
                  </p>
                  <div className="pt-1 flex items-center gap-2">
                    <span className="text-slate-500 font-semibold">
                      Presence Status:
                    </span>
                    <PresenceStatusText
                      status={presence?.status}
                      unrecordedFallback
                    />
                  </div>
                  {presence?.entryTime && (
                    <div className="text-[11px] text-slate-600 tabular-nums">
                      Entry: {format24To12(presence.entryTime)}
                      {presence.exitTime
                        ? ` · Exit: ${format24To12(presence.exitTime)}`
                        : ''}
                    </div>
                  )}
                </div>
                <QrCodePreview
                  value={currentUser.qrCodeValue!}
                  size={144}
                  label={currentUser.fullName}
                />
              </div>
            ) : isApproved ? (
              <div className="p-4 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-orange-600 shrink-0" />
                <span>
                  Your guest QR code is currently revoked or not yet active. Please contact the campus administrator.
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  // FACULTY PROFILE, PERSONAL QR CODE, PRESENCE & CONFIRMATION HISTORY
  if (currentUser.role === 'faculty' && myFaculty) {
    const presence = getPersonPresence(myFaculty.id);
    const myPresenceHistory = presenceRecords.filter(
      (r) => r.personId === myFaculty.id
    );
    const mySchedules = schedules
      .filter((s) => s.facultyId === myFaculty.id)
      .sort(
        (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
      );

    const handleSaveProfile = async (e: React.FormEvent) => {
      e.preventDefault();
      const ok = await updateOwnFacultyProfile(myFaculty.id, {
        contactNumber: contactInput,
        officeNote: noteInput,
      });
      if (ok) {
        setSaveNotice('Permitted faculty profile information updated.');
        window.setTimeout(() => setSaveNotice(null), 3500);
      }
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Profile & Permitted Self-Edit */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-blue-50/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  {myFaculty.initials}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {myFaculty.name}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {myFaculty.designation} · {myFaculty.department}
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {myFaculty.employeeCode}
              </span>
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
              {saveNotice && (
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500">Email Address</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {myFaculty.email}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Presence Status</div>
                  <div className="mt-0.5">
                    <PresenceStatusText
                      status={presence?.status}
                      unrecordedFallback
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Office / Contact Extension (Permitted Profile Field)
                </label>
                <input
                  type="text"
                  value={contactInput}
                  onChange={(e) => setContactInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Faculty Profile & Advising Note
                </label>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                Update Permitted Profile Info
              </button>
            </form>
          </div>

          {/* Personal Faculty QR Pass */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center text-center space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <QrCode className="w-4 h-4 text-orange-600" />
              Personal Faculty QR Code
            </div>
            {myFaculty.qrActive ? (
              <QrCodePreview
                value={myFaculty.qrCodeValue}
                size={168}
                label={myFaculty.name}
              />
            ) : (
              <div className="p-4 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-800">
                Your QR pass is currently disabled by an administrator.
              </div>
            )}
            <div className="text-xs text-slate-600 space-y-1">
              <div>
                <span className="font-semibold">Presence Status:</span>{' '}
                {presence?.status ?? 'Not Yet Recorded'}
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {presence?.entryTime
                  ? `Last Entry: ${format24To12(presence.entryTime)}`
                  : 'No entry recorded today'}
                {presence?.exitTime
                  ? ` · Last Exit: ${format24To12(presence.exitTime)}`
                  : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Own Presence Records & Class Confirmation History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600" />
              My Campus Presence Records
            </div>
            {myPresenceHistory.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No campus presence records recorded for your account today.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {myPresenceHistory.map((rec) => (
                  <div
                    key={rec.id}
                    className="px-5 py-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {rec.date}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Entry: {rec.entryTime ? format24To12(rec.entryTime) : '—'} · Exit:{' '}
                        {rec.exitTime ? format24To12(rec.exitTime) : '—'}
                      </div>
                    </div>
                    <PresenceStatusText status={rec.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900">
              My Class Confirmation History
            </div>
            {mySchedules.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No class schedules assigned to your account today.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {mySchedules.map((s) => {
                  const rm = rooms.find((r) => r.id === s.roomId);
                  return (
                    <div
                      key={s.id}
                      className="px-5 py-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {s.subjectCode} ({s.block}) · {rm?.label ?? s.roomId}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {format24To12(s.startTime)} – {format24To12(s.endTime)}
                          {s.confirmedAt ? ` · Updated ${s.confirmedAt}` : ''}
                        </div>
                      </div>
                      <ConfirmationStatusText confirmation={s.confirmation} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
