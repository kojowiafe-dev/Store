/**
 * Push an operational alert to a chat webhook (Discord, Slack, or anything
 * that accepts a JSON POST).
 *
 * Logs are only useful if someone reads them, and nobody reads logs at
 * midnight. Alerts are for failures that need a human: the nightly sweep
 * failing, for example. Keep them rare, or people learn to ignore them.
 *
 * Design rules:
 * - Never throw and never hang: alerting must not break the thing it reports on.
 * - Optional: without ALERT_WEBHOOK_URL this only logs, so local dev needs no setup.
 */

const ALERT_TIMEOUT_MS = 5_000;
const MAX_ALERT_LENGTH = 1_800; // Discord rejects messages over 2,000 characters

export function formatAlert(title: string, lines: string[]): string {
  const text = [`🚨 Campus Store: ${title}`, ...lines.map((line) => `• ${line}`)].join('\n');
  return text.length > MAX_ALERT_LENGTH ? `${text.slice(0, MAX_ALERT_LENGTH - 1)}…` : text;
}

export async function sendAlert(title: string, lines: string[]): Promise<boolean> {
  const message = formatAlert(title, lines);
  console.error(`[alert] ${message}`);

  const webhookUrl = process.env.ALERT_WEBHOOK_URL?.trim();
  if (!webhookUrl) return false;

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // `content` is Discord's field, `text` is Slack's; each ignores the other.
      body: JSON.stringify({ content: message, text: message }),
      signal: AbortSignal.timeout(ALERT_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`[alert] webhook responded ${response.status}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[alert] webhook delivery failed:', err);
    return false;
  }
}
