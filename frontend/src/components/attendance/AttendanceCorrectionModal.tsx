"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Edit3, Loader2, X } from "lucide-react";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatShortDate } from "@/lib/format";
import { updateAttendanceRecord } from "@/services/attendance.service";
import type { AttendanceRecord, AttendanceStatus } from "@/types/hr.types";

interface AttendanceCorrectionModalProps {
  record: AttendanceRecord;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AttendanceCorrectionModal({
  record,
  onClose,
  onSuccess,
}: AttendanceCorrectionModalProps) {
  const [checkInVal, setCheckInVal] = useState(() =>
    toLocalDateTimeInput(record.checkIn)
  );
  const [checkOutVal, setCheckOutVal] = useState(() =>
    toLocalDateTimeInput(record.checkOut)
  );
  const [status, setStatus] = useState<AttendanceStatus>(record.status);
  const [notes, setNotes] = useState(record.notes ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedNotes = notes.trim();
    if (trimmedNotes.length < 3) {
      setError("Please enter remarks (at least 3 characters) for audit logging.");
      return;
    }

    if (checkOutVal && !checkInVal) {
      setError("Cannot set a check-out time without a check-in time.");
      return;
    }

    const checkInIso = checkInVal ? new Date(checkInVal).toISOString() : null;
    const checkOutIso = checkOutVal ? new Date(checkOutVal).toISOString() : null;

    if (checkInIso && checkOutIso && new Date(checkOutIso) < new Date(checkInIso)) {
      setError("Check-out time cannot be earlier than check-in time.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await updateAttendanceRecord(record.id, {
        checkIn: checkInIso,
        checkOut: checkOutIso,
        status,
        notes: trimmedNotes,
      });
      onSuccess(response.message);
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Correct attendance record"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Edit3 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Manual Attendance Correction
              </h2>
              <p className="text-xs text-muted">
                {record.user?.name ?? "Employee"} · {formatShortDate(record.date)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close correction modal"
            className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="corr-checkin"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Check-In Time
              </label>
              <input
                id="corr-checkin"
                type="datetime-local"
                value={checkInVal}
                onChange={(e) => setCheckInVal(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="corr-checkout"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Check-Out Time
              </label>
              <input
                id="corr-checkout"
                type="datetime-local"
                value={checkOutVal}
                onChange={(e) => setCheckOutVal(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="corr-status"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Attendance Status
            </label>
            <select
              id="corr-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="PRESENT">Present</option>
              <option value="LATE">Late</option>
              <option value="HALF_DAY">Half Day</option>
              <option value="ABSENT">Absent</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="PENDING">Pending</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="corr-notes"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Correction Remarks (Audit Logged)
            </label>
            <textarea
              id="corr-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Explain why this attendance record is being adjusted..."
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Saving...
                </>
              ) : (
                "Save Correction"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
