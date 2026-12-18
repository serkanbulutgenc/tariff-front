import { createFileRoute, notFound } from "@tanstack/react-router";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { canonicalUrl, pageHead } from "#/lib/seo";

export const Route = createFileRoute("/gizlilik")({
	loader: async ({ context }) => {
		if (!(await context.queryClient.ensureQueryData(membershipQuery()))) {
			throw notFound();
		}
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	head: ({ loaderData }) =>
		pageHead({
			title: `${messages.privacy.title} | ${messages.app.title}`,
			canonical: canonicalUrl(loaderData ?? null, "/gizlilik"),
		}),
	component: Privacy,
});

/** A `<PLACEHOLDER>` still waiting for a person to fill it in. */
const PLACEHOLDER = /<[^>]+>/;

function Privacy() {
	const { title, draft, intro, sections } = messages.privacy;

	return (
		<main className="mx-auto max-w-3xl px-4 py-6 sm:p-8">
			<h1 className="text-2xl font-bold">{title}</h1>
			{PLACEHOLDER.test(JSON.stringify(sections)) && (
				<p className="mt-4 rounded-md border-2 border-foreground p-3 font-semibold">
					{draft}
				</p>
			)}
			<p className="mt-4 max-w-[70ch]">{intro}</p>
			{Object.entries(sections).map(([key, section]) => (
				<section key={key} aria-labelledby={key}>
					<h2 id={key} className="mt-8 text-lg font-semibold">
						{section.heading}
					</h2>
					{Object.entries(section.body).map(([paragraph, text]) => (
						<p key={paragraph} className="mt-3 max-w-[70ch] break-words">
							{text}
						</p>
					))}
				</section>
			))}
		</main>
	);
}
