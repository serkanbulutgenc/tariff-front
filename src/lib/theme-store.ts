import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { parseTheme, type Theme, themeCookie, themeFromCookies } from "./theme";

/**
 * The visitor's choice, read from the cookie. The server renders it onto
 * <html>, so the first paint already has the right theme.
 */
export const readTheme = createIsomorphicFn()
	.server(() => parseTheme(getCookie("theme")))
	.client(() => themeFromCookies(document.cookie));

export function chooseTheme(theme: Theme | null) {
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not available everywhere.
	document.cookie = themeCookie(theme);
	if (theme) document.documentElement.dataset.theme = theme;
	else delete document.documentElement.dataset.theme;
}
