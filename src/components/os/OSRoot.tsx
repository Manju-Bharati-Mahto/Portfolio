"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { gameFromLink } from "@/config/games";
import { launchable, type AppId } from "@/config/apps.registry";
import { soundManager } from "@/lib/soundManager";
import { useGameStats } from "@/store/useGameStats";
import { useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";
import { BootSequence } from "./BootSequence";
import { Desktop } from "./Desktop";

const never = () => () => {};
/** False on the server and during hydration, true straight after. */
const useIsMounted = () => useSyncExternalStore(never, () => true, () => false);

/**
 * The only client boundary. Until it has mounted it renders `children`, the same
 * static markup the server sent, so hydration has nothing to disagree about.
 */
export function OSRoot({ children }: { children: ReactNode }) {
  const mounted = useIsMounted();
  return mounted ? <Shell /> : children;
}

function Shell() {
  const phase = useSystemStore((s) => s.phase);

  useEffect(() => {
    // First, always: any other store change would save the defaults over the visitor's settings.
    void useSystemStore.persist.rehydrate();
    void useGameStats.persist.rehydrate();
    const system = useSystemStore.getState();
    const measure = () => system.setViewport({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    soundManager.preload();

    // Deep links such as /#resume skip the boot and open that window.
    const launchLink = () => {
      const hash = window.location.hash.slice(1);
      const app = hash === "media" ? "hobbies" : gameFromLink(hash) ?? (hash as AppId);
      if (!launchable.includes(app)) return;
      const { phase } = useSystemStore.getState();
      if (phase === "off") system.setPhase("desktop");
      else if (phase !== "desktop") return;
      useWindowStore.getState().open(app);
    };
    if (system.phase === "off") launchLink();
    window.addEventListener("hashchange", launchLink);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("hashchange", launchLink);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {phase === "desktop" && <Desktop />}
      <AnimatePresence>
        {phase !== "desktop" && (
          <motion.div key="boot" className="fixed inset-0 z-[100]" exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            {/* Passed as a prop so the last screen stays visible while it fades out. */}
            <BootSequence phase={phase} />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
