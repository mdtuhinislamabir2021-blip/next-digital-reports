"use client";
import { useMemo, useSyncExternalStore } from "react";
/**
 * PROTOTYPE ONLY: remembers which report link the client opened and whether
 * they passed the campaign ID check, using sessionStorage.
 * Production replaces this with a signed, HttpOnly cookie set by
 * POST /api/report/verify, scoped to the link and checked on the server.
 */
const KEY = "nd-proto-session";

export interface ProtoSession {
  token: string;
  verifiedCampaignId?: string;
}

export function readSession(): ProtoSession | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ProtoSession) : null;
  } catch {
    return null;
  }
}

export function writeSession(s: ProtoSession) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: prototype still works for this page view */
  }
}


const noopSubscribe = () => () => {};
const SERVER = "__server__";

/** Returns undefined during server render, null if no session, else the session. */
export function useProtoSession(): ProtoSession | null | undefined {
  const raw = useSyncExternalStore(
    noopSubscribe,
    () => {
      try { return sessionStorage.getItem(KEY); } catch { return null; }
    },
    () => SERVER,
  );
  return useMemo(() => {
    if (raw === SERVER) return undefined;
    try { return raw ? (JSON.parse(raw) as ProtoSession) : null; } catch { return null; }
  }, [raw]);
}
