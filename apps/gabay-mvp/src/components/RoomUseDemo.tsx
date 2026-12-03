import { useState } from 'react';
import jsQR from 'jsqr';
import { useGabay } from '../context/GabayContext';
import type { PolicyAction, ScanDirection } from '../utils/roomUse';
import { evaluateRoomUse, getDemoRoomLocations } from '../utils/roomUse';
import { QrCodePreview } from './QrCodePreview';

const field = 'block w-full mt-1 rounded-lg border border-slate-400 bg-white px-2 py-2 text-sm';
const actionButton = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-700';

export function FacultyLocationDemo() {
  const { rooms, submitFacultyLocation, currentUser, getLatestFacultyEvent } = useGabay();
  const locations = getDemoRoomLocations(rooms);
  const [locationId, setLocationId] = useState('csd-1f-ecb-11');
  const [code, setCode] = useState('');
  const [direction, setDirection] = useState<ScanDirection>('in');
  const [message, setMessage] = useState('');
  const [reading, setReading] = useState(false);
  const latest = currentUser?.facultyId ? getLatestFacultyEvent(currentUser.facultyId) : undefined;
  const sample = 'GABAY-LOCATION:' + locationId;

  async function readQrPhoto(file: File) {
    setReading(true);
    try {
      if (file.size > 12 * 1024 * 1024) throw new Error('Choose a QR photo under 12 MB.');
      const image = await createImageBitmap(file);
      let value: string | undefined;
      try {
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('QR photo decoding is unavailable.');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const frame = context.getImageData(0, 0, canvas.width, canvas.height);
        value = jsQR(frame.data, frame.width, frame.height)?.data;
      } finally {
        image.close();
      }
      if (!value) throw new Error('No readable demo QR in this photo.');
      setCode(value);
      setMessage('QR read. Choose check-in or checkout, then record the event.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to read this QR photo.');
    } finally {
      setReading(false);
    }
  }

  return (
    <section aria-label="Demo classroom and office QR" className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
      <h2 className="text-sm font-bold text-slate-900">Demo classroom and office QR</h2>
      <p className="text-xs text-slate-600">Synthetic events only. A supervised guardhouse entry is required first. Recorded events are historical evidence.</p>
      <form onSubmit={(event) => {
        event.preventDefault();
        setMessage(submitFacultyLocation(code, direction).message);
      }} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="block text-xs font-semibold">Sample location
            <select className={field} value={locationId} onChange={(event) => setLocationId(event.target.value)}>
              {locations.map((location) => <option key={location.id} value={location.id}>{location.label} · {location.kind}</option>)}
            </select>
          </label>
          <QrCodePreview value={sample} size={94} label="Synthetic location QR" />
          <button type="button" className={actionButton} onClick={() => setCode(sample)}>Use sample QR</button>
        </div>
        <div className="space-y-2">
          <label className="block text-xs font-semibold">Location QR text
            <input className={field} required value={code} onChange={(event) => setCode(event.target.value)} />
          </label>
          <label className="block text-xs font-semibold">Read QR photo
            <input className={field} type="file" accept="image/*" capture="environment" disabled={reading}
              onChange={(event) => { const file = event.target.files?.[0]; if (file) void readQrPhoto(file); }} />
          </label>
          <label className="block text-xs font-semibold">Event direction
            <select className={field} value={direction} onChange={(event) => setDirection(event.target.value === 'out' ? 'out' : 'in')}>
              <option value="in">Check-in</option><option value="out">Checkout</option>
            </select>
          </label>
          <button type="submit" className={actionButton} disabled={reading}>Record location event</button>
        </div>
      </form>
      <p role="status" className="text-sm">{message}</p>
      <p className="text-xs text-slate-600">Last recorded event: {latest
        ? `${latest.direction === 'in' ? 'check-in' : 'checkout'} · ${latest.location.label} · ${latest.date} ${latest.time} Manila`
        : 'None recorded'}. Current physical presence is unknown.</p>
    </section>
  );
}

export function RoomUseDemo() {
  const { currentUser, schedules, rooms, manilaTime, roomUse, submitRoomDecision } = useGabay();
  const [selectedId, setSelectedId] = useState('');
  const [destination, setDestination] = useState('');
  const [notice, setNotice] = useState('');
  if (currentUser?.role !== 'admin' && currentUser?.role !== 'faculty') return null;

  const options = schedules.filter((entry) => entry.localDate === manilaTime.dateISO &&
    (currentUser.role === 'admin' || currentUser.facultyId === entry.facultyId));
  const schedule = options.find(({ id }) => id === selectedId) ?? options[0];
  if (!schedule) return null;
  const summary = evaluateRoomUse(schedule, roomUse, manilaTime);
  const submit = (action: PolicyAction) => setNotice(submitRoomDecision(schedule.id, action, destination).message);
  const recordings = roomUse.presence.filter((event) => event.scheduleId === schedule.id);

  return (
    <section aria-label="Demo room-use workflow" className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
      <h2 className="text-sm font-bold text-slate-900">Demo room-use workflow</h2>
      <p className="text-xs text-slate-600">{manilaTime.isDemoOverride ? "Simulated schedule time (synthetic date)" : "Live schedule time"}: {manilaTime.dateISO} · {manilaTime.time24} Asia/Manila. The timetable and scan evidence are evaluated separately.</p>
      <label className="block text-xs font-semibold">Scheduled slot
        <select className={field} value={schedule.id} onChange={(event) => { setSelectedId(event.target.value); setNotice(''); }}>
          {options.map((option) => <option key={option.id} value={option.id}>
            {option.subjectCode} · {rooms.find((room) => room.id === option.roomId)?.label} · {option.startTime}–{option.endTime}
          </option>)}
        </select>
      </label>
      <p aria-live="polite" className="font-semibold text-sm">{summary.phase}</p>
      <p className="text-xs text-slate-600">Physical occupancy: Unknown. No automatic reassignment.</p>
      <div className="flex flex-wrap gap-2">
        {currentUser.role === 'faculty' ? (
          <button type="button" className={actionButton} onClick={() => submit('hold')}>Authorize initial 30-minute hold</button>
        ) : (
          <>
            <button type="button" className={actionButton} onClick={() => submit('extend')}>Approve one 30-minute extension</button>
            <button type="button" className={actionButton} onClick={() => submit('release')}>Approve room release</button>
            <label className="w-full text-xs font-semibold">Reassignment classroom
              <select className={field} value={destination} onChange={(event) => setDestination(event.target.value)}>
                <option value="">Choose a classroom</option>
                {rooms.filter((room) => room.isClassroom && room.interactive && room.id !== schedule.roomId)
                  .map((room) => <option key={room.id} value={room.id}>{room.label}</option>)}
              </select>
            </label>
            <button type="button" className={actionButton} onClick={() => submit('reassign')}>Approve reassignment</button>
          </>
        )}
      </div>
      <p role="status" className="text-sm">{notice}</p>
      {summary.decisions.length > 0 && <p className="text-xs">Recorded decisions: {summary.decisions.map((item) => item.action).reverse().join(', ')}</p>}
      {recordings.length > 0 && <ul aria-label="Scheduled room scan evidence" className="text-xs space-y-1">
        {recordings.map((event) => <li key={event.id}>{event.date} {event.time} · {event.location.label} · {event.direction === 'in' ? 'Check-in' : 'Checkout'}</li>)}
      </ul>}
    </section>
  );
}

export function FacultyEventHistory() {
  const { roomUse, faculty } = useGabay();
  return (
    <section aria-label="Synthetic faculty event history" className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
      <h2 className="text-sm font-bold">Synthetic faculty event history</h2>
      <p className="text-xs text-slate-600">Asia/Manila timestamps. Recorded events do not establish ongoing physical presence.</p>
      {roomUse.presence.length === 0 ? <p className="text-xs">No faculty events recorded.</p> :
        <ol className="text-sm space-y-1">
          {roomUse.presence.slice(0, 20).map((event) => <li key={event.id}>
            {event.date} {event.time} · {faculty.find((member) => member.id === event.facultyId)?.name ?? event.facultyId}
            {' · '}{event.location.label} · {event.direction === 'in' ? 'Check-in' : 'Checkout'}
          </li>)}
        </ol>}
    </section>
  );
}
