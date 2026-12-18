/**
 * Runs a small script while the browser parses the HTML, before first paint.
 * Use it to fix server-rendered markup that depends on the browser (saved
 * theme, "seen the intro" flags) without a visible flash.
 *
 * Pattern from Next's "Preventing flash before hydration" guide: the script
 * is real on the server and inert (`text/plain`) on the client, which avoids
 * React's dev warning about rendering <script>. suppressHydrationWarning
 * covers the type difference. On client-side navigations the script doesn't
 * run, so pair it with a client-side fallback that does the same work.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
