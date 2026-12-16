/** An explicit choice. No choice (`null`) means "follow the system". */
export type Theme = "light" | "dark";

const NAME = "theme";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function parseTheme(value: string | undefined): Theme | null {
	return value === "light" || value === "dark" ? value : null;
}

/** Reads the choice from a `document.cookie` string. */
export function themeFromCookies(cookies: string): Theme | null {
	const pair = cookies.split("; ").find((c) => c.startsWith(`${NAME}=`));
	return parseTheme(pair?.slice(NAME.length + 1));
}

export function themeCookie(theme: Theme | null): string {
	const maxAge = theme ? ONE_YEAR : 0;
	return `${NAME}=${theme ?? ""}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}
