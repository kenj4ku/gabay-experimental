import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MinusCircle,
  ShieldCheck,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import { PresenceStatus, ProfessorConfirmation, RoomStatus } from '../types/gabay';

export const RoomStatusText: React.FC<{
  status: RoomStatus;
  overdue?: boolean;
}> = ({ status, overdue }) => {
  if (status === 'Scheduled') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        Scheduled
      </span>
    );
  }
  if (status === 'Tentative') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 whitespace-nowrap">
        {overdue ? (
          <AlertCircle className="w-3.5 h-3.5 text-orange-600 shrink-0" />
        ) : (
          <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
        )}
        {overdue ? 'Pending · Confirmation Overdue' : 'Pending'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap">
      <MinusCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      {status}
    </span>
  );
};

export const ConfirmationStatusText: React.FC<{
  confirmation: ProfessorConfirmation;
}> = ({ confirmation }) => {
  switch (confirmation) {
    case 'accepted':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          Accepted
        </span>
      );
    case 'declined':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-700 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 text-orange-600 shrink-0" />
          Declined
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          Cancelled
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-600 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-orange-500 shrink-0" />
          Awaiting Response
        </span>
      );
  }
};

export const PresenceStatusText: React.FC<{
  status?: PresenceStatus;
  unrecordedFallback?: boolean;
}> = ({ status }) => {
  if (status === 'Present on Campus') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 whitespace-nowrap">
        <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        Campus entry recorded
      </span>
    );
  }
  if (!status) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        Not Yet Recorded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
      <UserX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      Campus exit recorded
    </span>
  );
};
