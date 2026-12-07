import React from 'react';

export function AboutGabay() {
  return (
    <details className="text-xs text-slate-600 rounded-lg border border-slate-200 bg-white p-3">
      <summary className="cursor-pointer font-semibold text-blue-900">About GABAY</summary>
      <p className="mt-2 leading-relaxed">GABAY uses fictional sample accounts, schedules, and presence records for an academic presentation. Shared tryout records are saved on the server. A static QR can be copied and each scan records an event. Room status reflects schedule assignments. Campus presence reflects recorded guardhouse activity. Last recorded locations and classroom-use sessions have timestamps and do not continuously track a person.</p>
    </details>
  );
}
