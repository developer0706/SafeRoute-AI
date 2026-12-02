import {
  DEFAULT_PREFERENCES,
  INITIAL_DEMO_HISTORY,
  INITIAL_DEMO_REPORTS,
  INITIAL_SAVED_PLACES,
} from '../mock/seedData';
import type {
  AccessibilityPreferences,
  HazardReport,
  HistoryEntry,
  ReportStatus,
  RouteConfidenceRecord,
  SavedPlace,
  UserSession,
} from '../types';

const KEYS = {
  session: 'saferoute_v1_session',
  reports: 'saferoute_v1_reports',
  preferences: 'saferoute_v1_preferences',
  history: 'saferoute_v1_history',
  savedPlaces: 'saferoute_v1_saved_places',
  confidence: 'saferoute_v1_route_confidence',
  rateLimit: 'saferoute_v1_report_timestamps',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or restricted iframe storage; ignore gracefully
  }
}

export const SessionRepository = {
  getSession(): UserSession | null {
    return safeRead<UserSession | null>(KEYS.session, null);
  },
  saveSession(session: UserSession): UserSession {
    safeWrite(KEYS.session, session);
    return session;
  },
  clearSession(): void {
    try {
      window.localStorage.removeItem(KEYS.session);
    } catch {
      // ignore
    }
  },
};

export const PreferencesRepository = {
  get(): AccessibilityPreferences {
    return {
      ...DEFAULT_PREFERENCES,
      ...safeRead<Partial<AccessibilityPreferences>>(KEYS.preferences, {}),
    };
  },
  save(prefs: AccessibilityPreferences): AccessibilityPreferences {
    safeWrite(KEYS.preferences, prefs);
    return prefs;
  },
  reset(): AccessibilityPreferences {
    safeWrite(KEYS.preferences, DEFAULT_PREFERENCES);
    return DEFAULT_PREFERENCES;
  },
};

export const ReportsRepository = {
  list(): HazardReport[] {
    const stored = safeRead<HazardReport[] | null>(KEYS.reports, null);
    if (!stored) {
      safeWrite(KEYS.reports, INITIAL_DEMO_REPORTS);
      return INITIAL_DEMO_REPORTS;
    }
    return stored;
  },
  saveAll(reports: HazardReport[]): HazardReport[] {
    safeWrite(KEYS.reports, reports);
    return reports;
  },
  canSubmitReport(nowMs: number = Date.now()): { allowed: boolean; waitSeconds: number } {
    // Rate limit: max 5 reports per 10 minutes
    const timestamps = safeRead<number[]>(KEYS.rateLimit, []).filter(
      (t) => nowMs - t < 10 * 60 * 1000,
    );
    if (timestamps.length >= 5) {
      const oldest = Math.min(...timestamps);
      const waitSeconds = Math.ceil((10 * 60 * 1000 - (nowMs - oldest)) / 1000);
      return { allowed: false, waitSeconds: Math.max(1, waitSeconds) };
    }
    return { allowed: true, waitSeconds: 0 };
  },
  addReport(report: HazardReport): HazardReport[] {
    const nowMs = Date.now();
    const timestamps = safeRead<number[]>(KEYS.rateLimit, []).filter(
      (t) => nowMs - t < 10 * 60 * 1000,
    );
    timestamps.push(nowMs);
    safeWrite(KEYS.rateLimit, timestamps);

    const current = this.list();
    const updated = [report, ...current];
    return this.saveAll(updated);
  },
  voteReport(
    reportId: string,
    userId: string,
    action: 'confirm' | 'dispute',
  ): { reports: HazardReport[]; blockedDuplicate: boolean } {
    const current = this.list();
    let blockedDuplicate = false;

    const updated = current.map((rep) => {
      if (rep.id !== reportId) return rep;
      if (rep.votedUserIds.includes(userId)) {
        blockedDuplicate = true;
        return rep;
      }
      const confirmations = action === 'confirm' ? rep.confirmations + 1 : rep.confirmations;
      const disputes = action === 'dispute' ? rep.disputes + 1 : rep.disputes;

      let status: ReportStatus = rep.status;
      if (status !== 'Resolved') {
        if (confirmations >= 3 && disputes === 0) {
          status = 'Community Verified';
        } else if (disputes > confirmations) {
          status = 'Disputed';
        } else if (confirmations >= 2) {
          status = 'Under Review';
        }
      }

      return {
        ...rep,
        confirmations,
        disputes,
        status,
        votedUserIds: [...rep.votedUserIds, userId],
      };
    });

    this.saveAll(updated);
    return { reports: updated, blockedDuplicate };
  },
  markResolved(reportId: string, authorName: string): HazardReport[] {
    const current = this.list();
    const updated = current.map((rep) =>
      rep.id === reportId
        ? {
            ...rep,
            status: 'Resolved' as ReportStatus,
            conditionUpdates: [
              ...(rep.conditionUpdates ?? []),
              {
                id: `upd-${Date.now()}`,
                note: 'Marked resolved by community member.',
                timestamp: new Date().toISOString(),
                author: authorName,
              },
            ],
          }
        : rep,
    );
    return this.saveAll(updated);
  },
  addConditionUpdate(reportId: string, note: string, authorName: string): HazardReport[] {
    const current = this.list();
    const updated = current.map((rep) =>
      rep.id === reportId
        ? {
            ...rep,
            status: rep.status === 'Submitted' ? ('Under Review' as ReportStatus) : rep.status,
            conditionUpdates: [
              ...(rep.conditionUpdates ?? []),
              {
                id: `upd-${Date.now()}`,
                note,
                timestamp: new Date().toISOString(),
                author: authorName,
              },
            ],
          }
        : rep,
    );
    return this.saveAll(updated);
  },
};

export const HistoryRepository = {
  list(): HistoryEntry[] {
    const stored = safeRead<HistoryEntry[] | null>(KEYS.history, null);
    if (!stored) {
      safeWrite(KEYS.history, INITIAL_DEMO_HISTORY);
      return INITIAL_DEMO_HISTORY;
    }
    return stored;
  },
  add(entry: HistoryEntry): HistoryEntry[] {
    const current = this.list();
    const updated = [entry, ...current];
    safeWrite(KEYS.history, updated);
    return updated;
  },
  clear(): HistoryEntry[] {
    safeWrite(KEYS.history, []);
    return [];
  },
};

export const SavedPlacesRepository = {
  list(): SavedPlace[] {
    const stored = safeRead<SavedPlace[] | null>(KEYS.savedPlaces, null);
    if (!stored) {
      safeWrite(KEYS.savedPlaces, INITIAL_SAVED_PLACES);
      return INITIAL_SAVED_PLACES;
    }
    return stored;
  },
  add(place: SavedPlace): SavedPlace[] {
    const current = this.list();
    const updated = [place, ...current];
    safeWrite(KEYS.savedPlaces, updated);
    return updated;
  },
  remove(id: string): SavedPlace[] {
    const updated = this.list().filter((p) => p.id !== id);
    safeWrite(KEYS.savedPlaces, updated);
    return updated;
  },
};

export const RouteConfidenceRepository = {
  list(): RouteConfidenceRecord[] {
    return safeRead<RouteConfidenceRecord[]>(KEYS.confidence, []);
  },
  recordAccuracy(routeSignature: string, accurate: boolean): RouteConfidenceRecord[] {
    const current = this.list();
    const idx = current.findIndex((r) => r.routeSignature === routeSignature);
    const nowIso = new Date().toISOString();
    let updated: RouteConfidenceRecord[];
    if (idx === -1) {
      updated = [
        ...current,
        {
          routeSignature,
          accurateCount: accurate ? 1 : 0,
          inaccurateCount: accurate ? 0 : 1,
          lastUpdated: nowIso,
        },
      ];
    } else {
      updated = current.map((item, i) =>
        i === idx
          ? {
              ...item,
              accurateCount: item.accurateCount + (accurate ? 1 : 0),
              inaccurateCount: item.inaccurateCount + (accurate ? 0 : 1),
              lastUpdated: nowIso,
            }
          : item,
      );
    }
    safeWrite(KEYS.confidence, updated);
    return updated;
  },
};

export function resetAllDemoData(): void {
  try {
    window.localStorage.removeItem(KEYS.reports);
    window.localStorage.removeItem(KEYS.history);
    window.localStorage.removeItem(KEYS.savedPlaces);
    window.localStorage.removeItem(KEYS.confidence);
    window.localStorage.removeItem(KEYS.preferences);
  } catch {
    // ignore
  }
}
