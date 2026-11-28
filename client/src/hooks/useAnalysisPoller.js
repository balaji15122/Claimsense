// [ClaimSense] Deps: react | Purpose: Polls GET /api/cases/:id/status every 1.2s while the AI analysis pipeline is running.
import { useEffect, useRef } from 'react';
import { apiRequest } from '../api/client';

const ACTIVE_STATES = new Set([
  'queued',
  'extracting',
  'understanding_policy',
  'reconciling',
  'finding_gaps',
  'building_report'
]);

export function useAnalysisPoller(caseId, status, onStatusUpdate) {
  const timerRef = useRef(null);

  useEffect(() => {
    if (!caseId || !ACTIVE_STATES.has(status)) {
      return undefined;
    }

    let cancelled = false;

    const poll = async () => {
      try {
        const data = await apiRequest(`/cases/${caseId}/status`);
        if (!cancelled) {
          onStatusUpdate(data);
          if (ACTIVE_STATES.has(data.status)) {
            timerRef.current = setTimeout(poll, 1200);
          }
        }
      } catch {
        if (!cancelled) {
          timerRef.current = setTimeout(poll, 2500);
        }
      }
    };

    timerRef.current = setTimeout(poll, 800);

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [caseId, status, onStatusUpdate]);
}
