/** Small marker for features run by Précis's AI agents. */
export function AiBadge({ label = 'Précis AI', title }: { label?: string; title?: string }) {
  return <span className="ai" title={title}><span aria-hidden="true">✦</span> {label}</span>;
}
