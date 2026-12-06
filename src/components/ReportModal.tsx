import React, { useState } from 'react';
import { X, ShieldAlert } from 'lucide-react';
import { submitModerationReport } from '../services/vybeApi';

interface ReportModalProps {
  targetType: 'post' | 'user' | 'comment';
  targetId: string;
  targetLabel: string;
  onClose: () => void;
  onSubmitted: () => void;
}

const REASONS = [
  'Spam or misleading content',
  'Harassment or bullying',
  'Inappropriate or explicit media',
  'Hate speech or violence',
  'Impersonation or fake account',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  targetType,
  targetId,
  targetLabel,
  onClose,
  onSubmitted,
}) => {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await submitModerationReport({
        targetType,
        targetId,
        reason,
        details: details.trim(),
      });
      onSubmitted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#FF4FD8]" />
            <h2
              id="report-modal-title"
              className="text-lg font-display font-bold text-[#0A0A0F] dark:text-[#F5F7FF]"
            >
              Report {targetType}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA] mb-4">
          Reporting <span className="font-medium text-[#0A0A0F] dark:text-[#F5F7FF]">{targetLabel}</span>.
          Our safety team reviews all reports confidentially.
        </p>

        {error && (
          <div className="mb-3 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="report-reason"
              className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5"
            >
              Reason
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF]"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="report-details"
              className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5"
            >
              Additional context (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={500}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide any helpful context..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF]"
            />
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#5A5F7A] dark:text-[#9CA1BA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl vybe-gradient-bg text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
