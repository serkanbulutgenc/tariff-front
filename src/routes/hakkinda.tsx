import { createFileRoute } from "@tanstack/react-router";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { aboutTitle, canonicalUrl, pageHead } from "#/lib/seo";

export const Route = createFileRoute("/hakkinda")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(siteOriginQuery()),
	head: ({ loaderData }) =>
		pageHead({
			title: aboutTitle(),
			canonical: canonicalUrl(loaderData ?? null, "/hakkinda"),
		}),
	component: About,
});

function About() {
	return (
		<main className="mx-auto max-w-3xl px-4 py-6 sm:p-8">
			<h1 className="text-2xl font-bold">{messages.about.heading}</h1>
			<p className="mt-4 max-w-[70ch]">{messages.about.intro}</p>
			{Object.entries(messages.about.sections).map(([key, section]) => (
				<section key={key} aria-labelledby={key}>
					<h2 id={key} className="mt-8 text-lg font-semibold">
						{section.heading}
					</h2>
					{Object.entries(section.body).map(([paragraph, text]) => (
						<p key={paragraph} className="mt-3 max-w-[70ch]">
							{text}
						</p>
					))}
				</section>
			))}
		</main>
	);
}
