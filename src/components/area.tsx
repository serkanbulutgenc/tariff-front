import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { pageClass } from "#/components/box";
import { useIsAdmin } from "#/lib/api/admin-queries";
import { useAuth, useHydrated } from "#/lib/auth/store";
import { messages } from "#/lib/messages";

export interface AreaLink {
	to:
		| "/profil"
		| "/profil/listeler"
		| "/profil/son"
		| "/profil/ayarlar"
		| "/yonetim"
		| "/yonetim/yazilar"
		| "/yonetim/uyeler"
		| "/yonetim/veri";
	label: string;
	/** Exact match, for an index link that every child path starts with. */
	exact?: boolean;
}

/** Side navigation and content for the profile and admin areas. */
export function AreaLayout({
	title,
	navLabel,
	links,
	need,
	children,
}: {
	title: string;
	navLabel: string;
	links: AreaLink[];
	need: "user" | "admin";
	children: ReactNode;
}) {
	const hydrated = useHydrated();
	const { token, pending, email } = useAuth();
	const admin = useIsAdmin();
	const signedIn = token !== null && !pending;
	// The Yönetici check is a request; wait for it before judging.
	const waiting = !hydrated || (need === "admin" && signedIn && admin === null);

	if (waiting) {
		return (
			<main className={pageClass}>
				<h1 className="text-2xl font-extrabold">{title}</h1>
				<p className="mt-4 text-muted-foreground">{messages.loading}</p>
			</main>
		);
	}
	if (!signedIn || (need === "admin" && !admin)) {
		return (
			<main className={pageClass}>
				<h1 className="text-2xl font-extrabold">{title}</h1>
				<p className="mt-4" role="alert">
					{signedIn ? messages.auth.needAdmin : messages.auth.needLogin}{" "}
					{!signedIn && (
						<Link to="/giris" className="underline">
							{messages.nav.login}
						</Link>
					)}
				</p>
			</main>
		);
	}

	return (
		<main className={pageClass}>
			<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
				<h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
				<p className="font-mono text-sm text-muted-foreground">{email}</p>
			</div>
			<div className="grid gap-6 md:grid-cols-[13rem_1fr]">
				<nav aria-label={navLabel}>
					<ul className="flex gap-1 overflow-x-auto md:flex-col">
						{links.map((link) => (
							<li key={link.to} className="shrink-0">
								<Link
									to={link.to}
									activeOptions={{ exact: link.exact ?? false }}
									className="flex items-center rounded-md border border-transparent px-3 py-2 text-sm font-semibold hover:bg-accent aria-[current=page]:border-input aria-[current=page]:bg-copy-blue"
								>
									{link.label}
								</Link>
							</li>
						))}
					</ul>
				</nav>
				<div className="min-w-0 space-y-6">{children}</div>
			</div>
		</main>
	);
}
