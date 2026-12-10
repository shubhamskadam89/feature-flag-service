/** Plain-language reason for a result. */
export function describeReason(reason: { type: string; rolloutPercentage?: number } | undefined): string {
  switch (reason?.type) {
    case 'STATIC':
      return 'Flag state in this environment';
    case 'PERCENTAGE_ROLLOUT':
      return `Percentage rollout at ${reason.rolloutPercentage ?? 0}%`;
    case 'TARGETING_RULE':
      return 'Matched a targeting rule';
    case 'DEFAULT':
      return 'Default value';
    default:
      return 'Unknown reason';
  }
}
