"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "../../ui/button";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Textarea } from "../../ui/input";
import { ApprovalProgress, type ApproverOption, type DecisionItem } from "./wp4-fields";

type Props = { post: { approver_ids: string[] }; approvers: ApproverOption[]; decisions: DecisionItem[]; /** The signed-in person still has to decide */ mine: boolean; pending: boolean; onDecide: (action: "approve" | "reject", note: string) => void };
export function ApprovalCard({ post, approvers, decisions, mine, pending, onDecide }: Props) {
  const [note, setNote] = useState("");
  if (!mine)
    return post.approver_ids.length ? (
    <Card>
      <CardHeader title="Waiting for approval" description={`All ${post.approver_ids.length} designated approvers must approve.`} />
      <CardBody>
        <ApprovalProgress approvers={approvers} designated={post.approver_ids} decisions={decisions} />
      </CardBody>
    </Card>
    ) : null;
  return (
    <Card className="border-warning/40">
      <CardHeader title="Waiting for your approval" description={post.approver_ids.length > 1 ? `Every designated approver must approve (${decisions.filter((d) => d.decision === "approved" && post.approver_ids.includes(d.user_id)).length} of ${post.approver_ids.length} so far).` : "Approve, or request changes with a comment for the author."} />
      <CardBody className="grid gap-2">
        <ApprovalProgress approvers={approvers} designated={post.approver_ids} decisions={decisions} />
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Comment (required to request changes)" />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" disabled={pending} onClick={() => onDecide("approve", note)}>
            <Check className="h-4 w-4" /> Approve
          </Button>
          <Button disabled={pending || !note.trim()} onClick={() => onDecide("reject", note)}>
            Request changes
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
