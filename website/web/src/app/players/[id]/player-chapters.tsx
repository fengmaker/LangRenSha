"use client";

import { useEffect, useSyncExternalStore } from "react";
import styles from "./player-detail.module.css";

export const profileChapters = {
  overview: { id: "profile-overview", label: "概览" },
  good: { id: "profile-good", label: "好人" },
  wolf: { id: "profile-wolf", label: "狼人" },
  divine: { id: "profile-divine", label: "神职" },
  lifecycle: { id: "profile-lifecycle", label: "受袭与出局" },
  roles: { id: "profile-roles", label: "身份胜率" },
  boards: { id: "profile-boards", label: "版型胜率" },
  games: { id: "profile-games", label: "对局记录" },
} as const;

type Chapter = keyof typeof profileChapters;
const tabs = {
  overview: { label: "概览", chapters: ["overview"] },
  factions: { label: "阵营与技能", chapters: ["good", "wolf", "divine", "lifecycle"] },
  distributions: { label: "身份与版型", chapters: ["roles", "boards"] },
  games: { label: "对局记录", chapters: ["games"] },
} satisfies Record<string, { label: string; chapters: Chapter[] }>;
type ProfileTab = keyof typeof tabs;

const navigation = Object.entries(tabs) as [ProfileTab, { label: string; chapters: Chapter[] }][];
function subscribeToHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}
const getHash = () => window.location.hash.slice(1);
const emptyHash = () => "";

export function useProfileNavigation() {
  const hash = useSyncExternalStore(subscribeToHash, getHash, emptyHash);
  const active = navigation.find(([, tab]) => tab.chapters.some((chapter) => profileChapters[chapter].id === hash))?.[0];
  useEffect(() => {
    if (active) document.getElementById(hash)?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [hash, active]);

  const tab = active ?? "overview";
  return { tab, hash, pageId: profileChapters[tabs[tab].chapters[0]].id };
}

export function PlayerChapterNav({ tab }: { tab: ProfileTab }) {
  return <nav className={styles.chapterNav} aria-label="选手档案章节">
    {navigation.map(([key, { chapters, label }]) => <a key={key} href={`#${profileChapters[chapters[0]].id}`}
      aria-current={key === tab ? "location" : undefined}>{label}</a>)}
  </nav>;
}

export function PlayerChapterLinks({ tab, hash }: { tab: "factions" | "distributions"; hash: string }) {
  const chapters: Chapter[] = tabs[tab].chapters;
  return <nav className={styles.chapterLinks} aria-label={`${tabs[tab].label}分节`}>
    {chapters.map((key) => {
      const { id, label } = profileChapters[key];
      return <a key={id} href={`#${id}`} aria-current={hash === id ? "location" : undefined}>{label}</a>;
    })}
  </nav>;
}
