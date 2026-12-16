import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { TariffPage } from "#/components/tariff-page";
import { sectionsQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { canonicalUrl, pageHead } from "#/lib/seo";

export const Route = createFileRoute("/")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(sectionsQuery());
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	head: ({ loaderData }) =>
		pageHead({ canonical: canonicalUrl(loaderData ?? null, "/") }),
	component: Home,
});

function Home() {
	const { data } = useSuspenseQuery(sectionsQuery());

	if (data === null) {
		return (
			<main className="mx-auto max-w-3xl px-4 py-6 sm:p-8">
				<h1 className="text-2xl font-bold">{messages.home.heading}</h1>
				<p className="mt-4">{messages.home.notPublished}</p>
			</main>
		);
	}

	return (
		<TariffPage
			edition={data.edition}
			name={messages.home.heading}
			listLabel={messages.home.sections}
		>
			<ul className="space-y-2">
				{data.sections.map((section) => (
					<li key={section.no}>
						<Link
							to="/bolum/$no"
							params={{ no: String(section.no) }}
							className="underline"
						>
							{messages.tariff.section} {section.no}: {section.name}
						</Link>
					</li>
				))}
			</ul>
		</TariffPage>
	);
}
