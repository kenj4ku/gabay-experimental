import { getRoomStatusLabel } from '../utils/availability';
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
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 whitespace-normal">
        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        Scheduled
      </span>
    );
  }
  if (status === 'Release pending') {
    return <span className="inline-flex flex-col gap-1 text-xs font-semibold text-orange-800"><span>Scheduled · Release pending</span><span className="font-medium">Professor response · Declined</span></span>;
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 whitespace-normal">
        {overdue ? (
          <AlertCircle className="w-3.5 h-3.5 text-orange-600 shrink-0" />
        ) : (
          <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
        )}
        {getRoomStatusLabel(status, overdue)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-normal">
      <MinusCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      No active schedule
    </span>
  );
};

export const ConfirmationStatusText: React.FC<{
  confirmation: ProfessorConfirmation;
}> = ({ confirmation }) => {
  switch (confirmation) {
    case 'accepted':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-normal">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          Accepted
        </span>
      );
    case 'declined':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-700 whitespace-normal">
          <XCircle className="w-3.5 h-3.5 text-orange-600 shrink-0" />
          Professor response · Declined
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-normal">
          <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          Cancelled
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-600 whitespace-normal">
          <Clock className="w-3.5 h-3.5 text-orange-500 shrink-0" />
          Awaiting Response
        </span>
      );
  }
};

export const PresenceStatusText: React.FC<{
  status?: PresenceStatus;
  unrecordedFallback?: boolean;
}> = ({ status, unrecordedFallback = false }) => {
  if (status === 'Present on Campus') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 whitespace-normal">
        <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        Present on Campus
      </span>
    );
  }
  if (!status && unrecordedFallback) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-normal">
        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        Not Yet Recorded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-normal">
      <UserX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      Outside Campus
    </span>
  );
};
