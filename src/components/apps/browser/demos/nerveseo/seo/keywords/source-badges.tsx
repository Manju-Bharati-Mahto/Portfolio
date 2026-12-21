import type { AutocompleteInfo } from "@/lib/demos/nerveseo-keywords-types";
import { DataSourceBadge } from "../shared/source-badge";

/** Says where the numbers on a keyword page come from. */
export function SourceBadges({ fetchedAt, autocomplete, gsc }: { fetchedAt?: string; autocomplete?: AutocompleteInfo; gsc?: string | null }) {
  return (
    <>
      <DataSourceBadge source="dataforseo" fetchedAt={fetchedAt} />
      {autocomplete && autocomplete.count > 0 && <DataSourceBadge source="google-autocomplete" fetchedAt={autocomplete.fetchedAt} note={`${autocomplete.count.toLocaleString()} suggestions`} />}
      {gsc && <DataSourceBadge source="search-console" note={gsc} />}
    </>
  );
}
