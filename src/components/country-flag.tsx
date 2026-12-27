import { cn } from "#/lib/utils";

// The SVGs are files of the site's own build (MIT, country-flag-icons): nothing
// is fetched from elsewhere, and only the flags on screen are fetched at all.
// Without `no-inline` Vite would put every one of them into the script.
const flags = import.meta.glob<string>(
	"/node_modules/country-flag-icons/3x2/[A-Z][A-Z].svg",
	{ eager: true, query: "?url&no-inline", import: "default" },
);

/** An Ülke's flag, for beside its name: it says nothing by itself. */
export function CountryFlag({
	code,
	className,
}: {
	code: string;
	className?: string;
}) {
	const src = flags[`/node_modules/country-flag-icons/3x2/${code}.svg`];
	if (!src) return null;

	return (
		<img
			src={src}
			alt=""
			width={18}
			height={12}
			loading="lazy"
			className={cn(
				"inline-block h-3 w-[18px] shrink-0 border border-border",
				className,
			)}
		/>
	);
}
