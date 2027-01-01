import React from 'react';
import { Check } from 'lucide-react';
import {
  CLOSING_STAGES,
  type ClosingStage,
  type OfferStatus,
} from '../context/FirebaseContext';

interface ClosingMilestoneTrackerProps {
  stage: ClosingStage;
  status: OfferStatus;
  compact?: boolean;
}

export function ClosingMilestoneTracker({
  stage,
  status,
  compact = false,
}: ClosingMilestoneTrackerProps) {
  const activeIndex = Math.max(
    0,
    CLOSING_STAGES.findIndex((s) => s.key === stage)
  );
  const currentMeta = CLOSING_STAGES[activeIndex] || CLOSING_STAGES[0];
  const isTerminated = status === 'declined' || status === 'withdrawn';
  const isClosed = stage === 'closed';

  return (
    <div
      className={`veloras-milestone-tracker${compact ? ' is-compact' : ''}${
        isTerminated ? ' is-terminated' : ''
      }`}
      aria-label="Closing and Escrow Milestone Pipeline"
    >
      <div className="veloras-milestone-head">
        <span className="veloras-milestone-eyebrow">
          Escrow &amp; Closing Pipeline
        </span>
        <span className="veloras-milestone-current">
          {isTerminated
            ? status === 'declined'
              ? 'Offer Declined'
              : 'Offer Withdrawn'
            : `Stage ${activeIndex + 1} of ${CLOSING_STAGES.length} · ${currentMeta.label}`}
        </span>
      </div>

      <ol className="veloras-milestone-steps">
        {CLOSING_STAGES.map((step, idx) => {
          const completed = !isTerminated && (idx < activeIndex || isClosed);
          const active = !isTerminated && !isClosed && idx === activeIndex;
          return (
            <li
              key={step.key}
              className={`veloras-milestone-step${
                completed ? ' is-complete' : active ? ' is-active' : ''
              }`}
            >
              <div className="veloras-milestone-node">
                {completed ? <Check size={12} strokeWidth={2.8} /> : idx + 1}
              </div>
              <span className="veloras-milestone-label">{step.shortLabel}</span>
            </li>
          );
        })}
      </ol>

      {!compact && !isTerminated && (
        <p className="veloras-milestone-desc">{currentMeta.description}</p>
      )}
    </div>
  );
}
