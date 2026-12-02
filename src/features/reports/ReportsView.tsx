import React, { useState } from 'react';
import {
  CheckCircle2,
  Flag,
  MessageSquarePlus,
  Plus,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { computePriorityAssessment, formatRelativeAge } from '../../lib/scoringEngine';
import type { HazardReport, ReportStatus } from '../../types';

const STATUS_TABS: Array<'All' | ReportStatus> = [
  'All',
  'Submitted',
  'Under Review',
  'Community Verified',
  'Resolved',
  'Disputed',
];

interface ReportsViewProps {
  reports: HazardReport[];
  currentUserId: string;
  voteNotice: string;
  onOpenNewReport: () => void;
  onVoteReport: (reportId: string, action: 'confirm' | 'dispute') => void;
  onMarkResolved: (reportId: string) => void;
  onUpdateCondition: (reportId: string, note: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  reports,
  currentUserId,
  voteNotice,
  onOpenNewReport,
  onVoteReport,
  onMarkResolved,
  onUpdateCondition,
}) => {
  const [filter, setFilter] = useState<'All' | ReportStatus>('All');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  const filtered =
    filter === 'All' ? reports : reports.filter((r) => r.status === filter);

  const handleSaveCondition = (reportId: string) => {
    if (!noteText.trim()) return;
    onUpdateCondition(reportId, noteText.trim());
    setNoteText('');
    setEditingNoteId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F3D2E]">
            My Reports & Community Feed
          </h2>
          <p className="text-xs text-[#4B635B]">
            Confirming or disputing reports immediately updates route accessibility scores.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewReport}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#157A54]"
        >
          <Plus className="w-4 h-4" />
          <span>New Hazard Report</span>
        </button>
      </div>

      {voteNotice && (
        <div role="status" className="rounded-xl bg-[#ECFDF5] border border-[#6EE7B7] px-3.5 py-2.5 text-xs font-medium text-[#0F3D2E]">
          {voteNotice}
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#F2EFE9]" role="tablist">
        {STATUS_TABS.map((status) => {
          const active = filter === status;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(status)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-[#0F3D2E] shadow-xs'
                  : 'text-[#4B635B] hover:text-[#0F3D2E]'
              }`}
            >
              {status}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2DDD5] p-8 text-center space-y-2">
          <Flag className="w-8 h-8 text-[#4B635B] mx-auto" />
          <div className="text-sm font-semibold text-[#0F3D2E]">
            No reports with status &ldquo;{filter}&rdquo;
          </div>
          <p className="text-xs text-[#4B635B]">
            Try switching filters or submit a new observation.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((rep) => {
            const priority = computePriorityAssessment(rep);
            const alreadyVoted = rep.votedUserIds.includes(currentUserId);
            return (
              <li
                key={rep.id}
                data-testid={`report-card-${rep.id}`}
                className="rounded-2xl bg-white border border-[#E2DDD5] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F3D2E]">
                      {rep.category}
                    </h3>
                    <div className="text-xs text-[#4B635B] mt-0.5">
                      {rep.locationPhrase} · {formatRelativeAge(rep.timestamp)} · By{' '}
                      {rep.anonymous ? 'Anonymous Explorer' : rep.reporterName}
                      {rep.isDemo ? ' · Demo data' : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#0F3D2E]">
                      {rep.status}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#112A22]">{rep.description}</p>
                <div className="text-xs text-[#4B635B]">
                  <strong>Impact:</strong> {rep.accessibilityImpact}
                </div>

                {/* Transparent Priority Reasoning + AI Severity Label */}
                <div className="rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] px-3.5 py-2.5 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#0F3D2E]">
                    <ShieldAlert className="w-4 h-4 text-[#EA580C] shrink-0" />
                    <span>Priority: {priority.reasoning}</span>
                  </div>
                  <div className="text-[#4B635B]">
                    Severity: <strong className="capitalize">{rep.severity}</strong> ({rep.severitySource}) ·{' '}
                    <span className="tabular-nums">{rep.confirmations}</span> confirmations ·{' '}
                    <span className="tabular-nums">{rep.disputes}</span> disputes
                  </div>
                </div>

                {rep.conditionUpdates && rep.conditionUpdates.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {rep.conditionUpdates.map((upd) => (
                      <div key={upd.id} className="text-xs text-[#157A54]">
                        Update ({upd.author}): {upd.note}
                      </div>
                    ))}
                  </div>
                )}

                {/* Community Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={alreadyVoted || rep.status === 'Resolved'}
                    onClick={() => onVoteReport(rep.id, 'confirm')}
                    className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#D1FAE5] disabled:opacity-45"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{alreadyVoted ? 'Voted' : 'Confirm'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={alreadyVoted || rep.status === 'Resolved'}
                    onClick={() => onVoteReport(rep.id, 'dispute')}
                    className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-white border border-[#E2DDD5] text-xs font-semibold text-[#4B635B] inline-flex items-center gap-1.5 hover:bg-[#FAF8F5] disabled:opacity-45"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span>Dispute</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setEditingNoteId(editingNoteId === rep.id ? null : rep.id)
                    }
                    className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-white border border-[#E2DDD5] text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#FAF8F5]"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>Update Condition</span>
                  </button>

                  {rep.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => onMarkResolved(rep.id)}
                      className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#157A54]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Resolved</span>
                    </button>
                  )}
                </div>

                {editingNoteId === rep.id && (
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Describe current street condition..."
                      className="flex-1 min-h-[42px] rounded-xl border border-[#E2DDD5] px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveCondition(rep.id)}
                      className="min-h-[42px] px-4 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold"
                    >
                      Save
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
