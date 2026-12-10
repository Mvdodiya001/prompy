"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { LocalPrompt, PublicationStatus } from "@/lib/domain";
import {
  isLocalPrompt,
  isLocalReport,
  isString,
  readArray,
  storageKeys,
  writeDemo,
  type LocalReport,
} from "@/lib/demo-storage";

type DemoContextValue = {
  ready: boolean;
  signedIn: boolean;
  stars: string[];
  prompts: LocalPrompt[];
  reports: LocalReport[];
  signIn: () => boolean;
  signOut: () => boolean;
  toggleStar: (id: string) => boolean;
  savePrompt: (prompt: LocalPrompt) => boolean;
  deletePrompt: (id: string) => void;
  setPromptStatus: (id: string, status: PublicationStatus) => void;
  addReport: (report: LocalReport) => void;
  resolveReport: (id: string) => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [stars, setStars] = useState<string[]>([]);
  const [prompts, setPrompts] = useState<LocalPrompt[]>([]);
  const [reports, setReports] = useState<LocalReport[]>([]);

  useEffect(() => {
    try {
      setSignedIn(localStorage.getItem(storageKeys.account) === "demo");
    } catch {
      setSignedIn(false);
    }
    setStars(readArray(storageKeys.stars, isString));
    setPrompts(readArray(storageKeys.prompts, isLocalPrompt));
    setReports(readArray(storageKeys.reports, isLocalReport));
    setReady(true);
  }, []);

  const signIn = useCallback(() => {
    try {
      localStorage.setItem(storageKeys.account, "demo");
      setSignedIn(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  const signOut = useCallback(() => {
    try {
      localStorage.removeItem(storageKeys.account);
      setSignedIn(false);
      return true;
    } catch {
      return false;
    }
  }, []);

  const toggleStar = useCallback(
    (id: string) => {
      if (!signedIn) return false;
      setStars((current) => {
        const next = current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id];
        writeDemo(storageKeys.stars, next);
        return next;
      });
      return true;
    },
    [signedIn],
  );

  const savePrompt = useCallback(
    (prompt: LocalPrompt) => {
      if (!signedIn) return false;
      const next = [prompt, ...prompts.filter((item) => item.id !== prompt.id)];
      if (!writeDemo(storageKeys.prompts, next)) return false;
      setPrompts(next);
      return true;
    },
    [signedIn, prompts],
  );

  const deletePrompt = useCallback((id: string) => {
    setPrompts((current) => {
      const next = current.filter((item) => item.id !== id);
      writeDemo(storageKeys.prompts, next);
      return next;
    });
  }, []);

  const setPromptStatus = useCallback(
    (id: string, status: PublicationStatus) => {
      setPrompts((current) => {
        const next = current.map((item) =>
          item.id === id
            ? { ...item, status, updatedAt: new Date().toISOString() }
            : item,
        );
        writeDemo(storageKeys.prompts, next);
        return next;
      });
    },
    [],
  );

  const addReport = useCallback((report: LocalReport) => {
    setReports((current) => {
      const next = [report, ...current];
      writeDemo(storageKeys.reports, next);
      return next;
    });
  }, []);

  const resolveReport = useCallback((id: string) => {
    setReports((current) => {
      const next = current.map((item) =>
        item.id === id ? { ...item, status: "resolved" as const } : item,
      );
      writeDemo(storageKeys.reports, next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      ready,
      signedIn,
      stars,
      prompts,
      reports,
      signIn,
      signOut,
      toggleStar,
      savePrompt,
      deletePrompt,
      setPromptStatus,
      addReport,
      resolveReport,
    }),
    [
      ready,
      signedIn,
      stars,
      prompts,
      reports,
      signIn,
      signOut,
      toggleStar,
      savePrompt,
      deletePrompt,
      setPromptStatus,
      addReport,
      resolveReport,
    ],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used within DemoProvider");
  return context;
}
