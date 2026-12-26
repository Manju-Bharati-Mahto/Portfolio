import { portfolio } from "@/config/portfolio.data";

/** Like the real Experience Index: the lowest subscore decides. */
export const overallScore = () => (portfolio.traits.length ? Math.min(...portfolio.traits.map((t) => t.score)) : 7.9);
