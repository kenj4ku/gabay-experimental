import React from 'react';
import { useGabay } from '../context/GabayContext';

export function RecordedLocation({ personId, roomId }: { personId?: string; roomId?: string }) {
  const { locationSessions, lastRecordedLocations, rooms, buildings, faculty } = useGabay();
  const session = locationSessions.find(record => !record.endedAt &&
    (personId ? record.personId === personId : record.purpose === 'classroom' && record.locationId === roomId));
  const latest = personId ? lastRecordedLocations.find(record => record.personId === personId) : undefined;
  const locationName = (id: string) => rooms.find(room => room.id === id)?.label ??
    buildings.find(building => building.id === id)?.fullName ?? id;
  const stamp = (value: string) => new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit',
  }).format(new Date(value));

  return (
    <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900 space-y-1">
      <p className="font-semibold">{personId ? 'Recorded location' : 'Recorded classroom use'}</p>
      {session ? (
        <p>{roomId && faculty.find(member => member.id === session.personId)?.name}{roomId ? ' · ' : ''}
          {locationName(session.locationId)} · Check-in recorded {stamp(session.startedAt)} Asia/Manila.</p>
      ) : <p>{personId ? 'No active office or classroom check-in recorded.' : 'No active classroom-use session recorded.'}</p>}
      {latest && <p>Last event · {locationName(latest.locationId)} · {latest.action === 'check-in' ? 'Check-in' : 'Check-out'} · {stamp(latest.occurredAt)} Asia/Manila.</p>}
    </div>
  );
}
