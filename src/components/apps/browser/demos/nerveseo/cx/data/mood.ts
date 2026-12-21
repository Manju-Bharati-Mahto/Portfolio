const GOOD = /\b(thanks?|thank you|great|good|love|excellent|helpful|happy|proud|best|quick|resolved|appreciate|amazing|smooth|congratulations|wonderful)\b/gi;
const BAD = /\b(not|never|delay(?:ed)?|waiting|wait|worst|bad|angry|refund|fail(?:ed|s)?|broken|rude|issue|problem|complain\w*|disappoint\w*|missing|wrong|stuck|late|unable|poor|no one|nobody)\b/gi;
/** A quick reading of one text from word lists: below zero is unhappy, above is pleased. */
export function sentimentOf(text: string) {
  const good = text.match(GOOD)?.length ?? 0, bad = text.match(BAD)?.length ?? 0, score = good + bad ? (good - bad) / (good + bad) : 0;
  return { score, label: score > 0.2 ? "positive" : score < -0.2 ? "negative" : "neutral" };
}
