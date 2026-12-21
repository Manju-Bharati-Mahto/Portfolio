import { optimizerState } from "@/lib/demos/nerveseo-optimizer-seed";
import { getDoc, listDocs } from "@/lib/demos/nerveseo-optimizer-studio";
import { DETECTOR_NAMES } from "@/lib/demos/nerveseo-optimizer-studio-rewrite";
import { StudioClient } from "../ai-studio/studio-client";
import type { PageProps } from "../router";
import { Page, PageHeader } from "../shell/page";
import { useData } from "../store";
import { Badge } from "../ui/badge";

export default function AiDetectorPage({ sp }: PageProps) {
  const state = optimizerState(useData());
  const doc = getDoc(state, sp.doc);
  return (
    <Page wide>
      <PageHeader
        title="AI Detector & Humanizer"
        description="Check a draft for AI-style writing, copied or thin content and AI-search readiness, then improve it for clarity and natural tone while keeping every fact. Before/after versions and approvals are saved."
        meta={
          <>
            <Badge tone="brand">New</Badge>
            <Badge tone="good">Detectors: {DETECTOR_NAMES.join(", ")}</Badge>
            <Badge tone="good">Plagiarism on</Badge>
            <Badge tone="good">Humanizer ready</Badge>
          </>
        }
      />
      <StudioClient key={doc?.id ?? "new"} docs={listDocs(state)} doc={doc} />
    </Page>
  );
}
