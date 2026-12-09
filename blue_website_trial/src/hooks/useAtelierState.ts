"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { resources, type Resource } from "@/lib/data";
import { get, put, store } from "@/lib/storage";

export function useAtelierState() {
  const [saved, setSaved] = useState<string[]>([]);
  const [published, setPublished] = useState<Resource[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    setSaved(get(store.saved, []));
    setPublished(get(store.published, []));
    setRecent(get(store.recent, []));
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const id = setTimeout(() => setToastMessage(""), 3200);
    return () => clearTimeout(id);
  }, [toastMessage]);

  const all = useMemo(() => [...published, ...resources], [published]);

  const onSave = useCallback((slug: string) => {
    setSaved((prev) => {
      const next = prev.includes(slug)
        ? prev.filter((item) => item !== slug)
        : [...prev, slug];
      put(store.saved, next);
      setToastMessage(
        prev.includes(slug)
          ? "Removed from saved resources"
          : "Saved to your space",
      );
      return next;
    });
  }, []);

  const onPublish = useCallback((resource: Resource) => {
    setPublished((prev) => {
      const next = [resource, ...prev];
      put(store.published, next);
      return next;
    });
  }, []);

  const onRecent = useCallback((slug: string) => {
    setRecent((prev) => {
      const next = [slug, ...prev.filter((item) => item !== slug)].slice(0, 8);
      put(store.recent, next);
      return next;
    });
  }, []);

  return {
    all,
    saved,
    recent,
    toastMessage,
    setToastMessage,
    onSave,
    onPublish,
    onRecent,
  };
}
