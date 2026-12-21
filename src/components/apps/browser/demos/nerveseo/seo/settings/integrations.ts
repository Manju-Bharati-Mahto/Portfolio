export interface Integration {
  id: string;
  name: string;
  description: string;
  status: "connected" | "enabled" | "disabled" | "not-configured";
  statusLabel: string;
  powers: string[];
  note?: string;
}
const ai = (id: string, name: string, engine: string, description: string): Integration => ({ id, name, description, status: "connected", statusLabel: "Connected", powers: [`AI Visibility: ${engine} answers`, "Pre-Publish Optimizer: AI fixes", "AI Detector & Humanizer: rewrite"] });

/** The services the real app can use. Here every answer comes from the demo's own sample data. */
export const integrations = (): Integration[] => [
  { id: "google", name: "Google Search Console & Analytics 4", description: "Your own sites' real clicks, impressions, queries, positions, organic sessions and key events (read-only).", status: "connected", statusLabel: "Connected", powers: ["Organic Traffic Insights", "Position Tracking", "Project dashboard", "Reports"], note: "Link each project's properties on Organic Traffic Insights." },
  { id: "dataforseo", name: "DataForSEO", description: "Paid, pay-as-you-go index data: keyword metrics, live SERPs and Maps results, domain analytics, business data and backlinks.", status: "connected", statusLabel: "Connected", powers: ["Domain Overview", "Keyword research", "Backlinks", "Position Tracking", "Map Rank Tracker"], note: "Every paid call reserves its worst-case cost against your monthly budget first (Settings → Budget)." },
  { id: "pagespeed", name: "PageSpeed Insights", description: "Free Core Web Vitals and Lighthouse lab data from Google.", status: "enabled", statusLabel: "Enabled · API key set", powers: ["Site Audit: Core Web Vitals", "Pre-Publish Optimizer: live check"], note: "An API key is optional but raises the request quota." },
  { id: "autocomplete", name: "Google Autocomplete", description: "Free real query suggestions for keyword ideas and questions.", status: "enabled", statusLabel: "Enabled", powers: ["Keyword Magic Tool suggestions", "Topic Research questions", "Pre-Publish Optimizer: related questions"] },
  ai("chatgpt", "OpenAI (ChatGPT)", "ChatGPT", "Real AI answers with web search: does ChatGPT mention or cite your brand?"),
  ai("gemini", "Google Gemini", "Gemini", "Real AI answers grounded with Google Search."),
  { ...ai("perplexity", "Perplexity", "Perplexity", "Real AI answers from the Perplexity Agent API with web search."), powers: ["AI Visibility: Perplexity answers"] },
  ai("claude", "Anthropic (Claude)", "Claude", "Real AI answers with web search: does Claude mention or cite your brand?"),
  { id: "business-profile", name: "Google Business Profile / listings partner", description: "Directory listing sync and owner review replies need the Google Business Profile API or a listings partner.", status: "not-configured", statusLabel: "Not available in this deployment", powers: ["Directory listings", "Posting review replies"] },
];
