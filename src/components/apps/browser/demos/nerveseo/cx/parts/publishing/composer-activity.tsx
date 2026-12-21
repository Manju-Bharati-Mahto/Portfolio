"use client";

import { MessageSquare } from "lucide-react";
import { useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import { commentAction } from "../../pages/publishing/actions";
import { Button } from "../../ui/button";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Input } from "../../ui/input";
import { LocalTime } from "./posts-table";

const KIND_LABEL: Record<string, string> = {
  created: "created the post",
  submit: "submitted for approval",
  approve: "approved",
  approve_partial: "approved",
  reject: "requested changes",
  schedule: "scheduled",
  publish: "published",
  failed: "could not publish",
  deleted: "deleted a published post",
  notice: "notified the team",
  comment: "commented",
};
const KIND_TONE: Record<string, string> = { publish: "bg-good", failed: "bg-critical", reject: "bg-critical", approve: "bg-good", approve_partial: "bg-good", deleted: "bg-warning", submit: "bg-brand", schedule: "bg-brand" };

export function Activity({ brandId, postId, comments }: { brandId: string; postId: string; comments: { id: string; author_name: string; kind: string; body: string; created_at: string }[] }) {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  return (
    <Card>
      <CardHeader title="Post activity" description="Every change, decision and publishing result, with comments." />
      <CardBody className="grid gap-3">
        {comments.length ? (
          <ol className="relative grid gap-3 border-l border-border pl-4">
            {comments.map((c) => (
              <li key={c.id} className="relative text-[13.5px]">
                <span className={cn("absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-surface", KIND_TONE[c.kind] ?? "bg-border-strong")} />
                <div className="text-text-2">
                  <span className="font-medium text-text">{c.author_name}</span> {KIND_LABEL[c.kind] ?? c.kind} · <LocalTime iso={c.created_at} />
                </div>
                {c.body && c.kind !== "schedule" && <p className={cn("mt-0.5 whitespace-pre-wrap", c.kind === "reject" || c.kind === "failed" ? "text-critical-ink" : "text-text")}>{c.body}</p>}
                {c.kind === "schedule" && c.body.startsWith("Scheduled for ") && <p className="mt-0.5 text-text">for <LocalTime iso={c.body.slice(14)} /></p>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-[13.5px] text-text-3">No activity yet.</p>
        )}
        <div className="flex gap-2">
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment" aria-label="Add a comment" />
          <Button aria-label="Send comment" disabled={pending || !text.trim()} onClick={() => start(async () => { const r = await commentAction(brandId, postId, text); if (r.ok) setText(""); })}>
            <MessageSquare className="h-4 w-4" />
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

