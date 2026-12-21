import MarkdownIt from 'markdown-it';

/** Link targets that may become links; anything else (`javascript:`, `data:`, …) stays text. */
const ALLOWED_PROTOCOL = /^(https?|mailto):/i;

const md = new MarkdownIt({ html: false, linkify: true });

md.validateLink = (url: string) => ALLOWED_PROTOCOL.test(url.trim());

md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
  const token = tokens[idx]!;
  token.attrSet('target', '_blank');
  token.attrSet('rel', 'noopener noreferrer');
  return self.renderToken(tokens, idx, options);
};

// Images are never loaded: an image renders as its alt text.
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx]!;
  return self.renderInlineAsText(token.children ?? [], options, env);
};

/**
 * Renders Markdown to HTML that is safe to insert with `v-html`: raw HTML in the text is escaped,
 * only `http`, `https` and `mailto` links are kept, links open in a new tab without the opener or
 * referrer, and images are replaced by their alt text. This is the only producer of HTML in the app.
 */
export function renderMarkdown(text: string): string {
  return md.render(text);
}
