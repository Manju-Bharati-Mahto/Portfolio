import Link from "../../shim/link";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Bar } from "../../ui/progress";
import { Badge } from "../../ui/badge";

const PROVIDERS = [
  { name: "Amazon S3", note: "Pick files from a bucket; paid per GB by AWS." },
  { name: "Google Drive", note: "Google Picker; free with a Google Cloud project." },
  { name: "OneDrive", note: "OneDrive file picker; free with a Microsoft Entra app." },
];

const fmt = (b: number) => (b >= 1_073_741_824 ? `${(b / 1_073_741_824).toFixed(2)} GB` : `${(b / 1_048_576).toFixed(1)} MB`);

export function StorageCard({ usedBytes, quotaMb, files, brandId, isOwner }: { usedBytes: number; quotaMb: number; files: number; brandId: string; isOwner: boolean }) {
  const quota = quotaMb * 1_048_576;
  const share = quota ? usedBytes / quota : 0;
  return (
    <Card className="mb-4">
      <CardHeader
        title="Storage"
        description={`${fmt(usedBytes)} of ${fmt(quota)} used · ${files} file${files === 1 ? "" : "s"}`}
        actions={isOwner ? <Link href={`/cx/publishing?brand=${brandId}&tab=settings`} className="text-[13.5px] text-link hover:underline">Change quota</Link> : undefined}
      />
      <CardBody className="grid gap-3">
        <div className="grid gap-1">
          <Bar value={Math.min(100, share * 100)} color={share > 0.9 ? "var(--critical)" : share > 0.75 ? "var(--warning)" : "var(--series-1)"} />
          <span className="text-[13px] text-text-3">{Math.round(share * 100)}% used{share > 0.9 ? " — uploads stop when the quota is reached" : ""}</span>
        </div>
        <div className="grid min-w-0 gap-2 csm:grid-cols-3">
          {PROVIDERS.map((p) => (
            <div key={p.name} className="min-w-0 rounded-md border border-border p-2.5 text-[13.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{p.name}</span>
                <Badge tone="neutral">Not connected</Badge>
              </div>
              <p className="mt-1 text-text-3">{p.note}</p>
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
