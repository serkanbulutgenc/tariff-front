/**
 * The pages load nothing from elsewhere: the Oturum token is in localStorage, so
 * no script but the site's own may run.
 *
 * `nonce` is for the render's inline scripts. Styles allow inline: React writes
 * `style` attributes.
 */
export function contentSecurityPolicy(nonce: string): string {
	return [
		"default-src 'self'",
		`script-src 'self' 'nonce-${nonce}'`,
		"style-src 'self' 'unsafe-inline'",
		"img-src 'self' data:",
		"connect-src 'self'",
		"object-src 'none'",
		"base-uri 'self'",
		"form-action 'self'",
		"frame-ancestors 'none'",
	].join("; ");
}

/**
 * The router puts the nonce on every head tag; only scripts need it. Without it
 * the rest of the head stays as search engines and the deploy gate know it.
 */
export function keepNonceOnScripts(html: string, nonce: string): string {
	return html.replace(/<(?:link|meta)\b[^>]*>/g, (tag) =>
		tag.replace(` nonce="${nonce}"`, ""),
	);
}
