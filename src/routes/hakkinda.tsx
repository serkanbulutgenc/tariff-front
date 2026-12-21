import { createFileRoute } from "@tanstack/react-router";
import { pageClass, Sheet } from "#/components/box";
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
		<main className={`${pageClass} max-w-3xl`}>
			<h1 className="text-3xl font-extrabold">{messages.about.heading}</h1>
			<p className="mt-4 max-w-[70ch]">{messages.about.intro}</p>
			<div className="mt-6 space-y-6">
				{Object.entries(messages.about.sections).map(([key, section]) => (
					<Sheet
						key={key}
						id={key}
						label={section.heading}
						copy={key === "notBinding" ? "pink" : "blue"}
					>
						{Object.entries(section.body).map(([paragraph, text]) => (
							<p key={paragraph} className="mt-3 max-w-[70ch] first:mt-0">
								{text}
							</p>
						))}
					</Sheet>
				))}
			</div>
		</main>
	);
}
