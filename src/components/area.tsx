import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { MockNote, pageClass } from "#/components/box";
import { messages } from "#/lib/messages";
import { useHydrated, useMock } from "#/lib/mock/store";
import type { Role } from "#/lib/mock/types";

export interface AreaLink {
	to:
		| "/profil"
		| "/profil/listeler"
		| "/profil/hesaplamalar"
		| "/profil/yazilar"
		| "/profil/ayarlar"
		| "/yonetim"
		| "/yonetim/yazilar"
		| "/yonetim/kullanicilar"
		| "/yonetim/veri";
	label: string;
	/** Exact match, for an index link that every child path starts with. */
	exact?: boolean;
	count?: number;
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
	need: Role;
	children: ReactNode;
}) {
	const hydrated = useHydrated();
	const { session } = useMock();

	if (!hydrated) {
		return (
			<main className={pageClass}>
				<h1 className="text-2xl font-extrabold">{title}</h1>
			</main>
		);
	}
	if (!session || (need === "admin" && session.role !== "admin")) {
		return (
			<main className={pageClass}>
				<h1 className="text-2xl font-extrabold">{title}</h1>
				<p className="mt-4" role="alert">
					{session ? messages.auth.needAdmin : messages.auth.needLogin}{" "}
					{!session && (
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
				<p className="text-sm text-muted-foreground">
					{session.name} · {session.email}
				</p>
			</div>
			<div className="grid gap-6 md:grid-cols-[13rem_1fr]">
				<nav aria-label={navLabel}>
					<ul className="flex gap-1 overflow-x-auto md:flex-col">
						{links.map((link) => (
							<li key={link.to} className="shrink-0">
								<Link
									to={link.to}
									activeOptions={{ exact: link.exact ?? false }}
									className="flex items-center justify-between gap-3 rounded-md border border-transparent px-3 py-2 text-sm font-semibold hover:bg-accent aria-[current=page]:border-input aria-[current=page]:bg-copy-blue"
								>
									{link.label}
									{link.count !== undefined && (
										<span className="font-mono text-xs tab-nums">
											{link.count}
										</span>
									)}
								</Link>
							</li>
						))}
					</ul>
				</nav>
				<div className="min-w-0 space-y-6">
					<MockNote />
					{children}
				</div>
			</div>
		</main>
	);
}
