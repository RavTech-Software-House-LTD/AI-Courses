/**
 * UX-DR9 — shown only once the `webkitdirectory` fallback has engaged, and
 * sticky for the rest of the session including after a folder is picked
 * (`usingFallback` is never cleared).
 *
 * DESIGN.md's `{rounded.full}` is used exactly once in the app, here: the pill
 * shape is what marks this as a status chip rather than one more rectangular
 * surface. It carries no destructive colour and no warning glyph — the fallback
 * is a first-class path, not a failure.
 *
 * The visible text is the short form; the full sentence from
 * `EXPERIENCE.md` § Voice and Tone is the accessible name, because the sentence
 * is wider than the 44px toolbar can carry beside the button and the folder
 * name without wrapping.
 */

const BADGE_LABEL = 'Fallback picker'
const BADGE_DESCRIPTION =
  "Your browser doesn't support direct folder access — using the fallback picker."

function FallbackBadge() {
  return (
    <span className="fallback-badge" title={BADGE_DESCRIPTION} aria-label={BADGE_DESCRIPTION}>
      {BADGE_LABEL}
    </span>
  )
}

export default FallbackBadge
