// ============================================================================
// HTML KAÇIŞ / XSS KORUMA YARDIMCISI (sanitize.ts)
// Kullanıcı girişlerinin innerHTML içine güvenli şekilde basılmasını sağlar.
// ============================================================================

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
