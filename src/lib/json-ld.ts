// JSON for a <script type="application/ld+json"> tag. Every < is escaped, so
// text from a listing can never close the tag and run as a script.
export function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
