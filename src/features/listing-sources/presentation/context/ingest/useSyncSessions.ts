import { useCallback, useState } from 'react';
import {
  failedSession,
  newSession,
  sessionAfterEvent,
  type ListingIngestProgressEvent,
  type SyncSession,
} from '../../../domain/ingestProgress';
import { useIngestProgressEvents } from '../../hooks/useIngestProgressEvents';
import { setEntry, updateEntry } from './mapUpdate';

/** The dock's sync sessions by feed: started, moved on by progress events, finished, failed, dismissed. */
export const useSyncSessions = () => {
  const [sessions, setSessions] = useState<Map<string, SyncSession>>(new Map());

  const registerSync = useCallback((sourceId: string, sourceName: string) => {
    setSessions((prev) => setEntry(prev, sourceId, newSession(sourceId, sourceName, Date.now())));
  }, []);

  const updateSession = useCallback((sourceId: string, change: (session: SyncSession) => SyncSession) => {
    setSessions((prev) => updateEntry(prev, sourceId, change));
  }, []);

  const markDone = useCallback((sourceId: string) => {
    updateSession(sourceId, (s) => ({ ...s, isDone: true }));
  }, [updateSession]);

  const failSession = useCallback((sourceId: string, errorMessage: string) => {
    updateSession(sourceId, (s) => failedSession(s, errorMessage, new Date().toISOString()));
  }, [updateSession]);

  const dismissSession = useCallback((sourceId: string) => {
    setSessions((prev) => updateEntry(prev, sourceId, () => undefined));
  }, []);

  const getSession = useCallback((sourceId: string) => sessions.get(sourceId), [sessions]);

  // Progress for sessions we haven't registered is ignored.
  const handleProgress = useCallback((event: ListingIngestProgressEvent) => {
    updateSession(event.sourceId, (s) => sessionAfterEvent(s, event));
  }, [updateSession]);
  useIngestProgressEvents(handleProgress);

  return { sessions, registerSync, updateSession, markDone, failSession, dismissSession, getSession };
};

export type SyncSessions = ReturnType<typeof useSyncSessions>;
