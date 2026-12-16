import { Link, useRouter } from "@tanstack/react-router";
import { SearchForm } from "#/components/search-form";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";

/**
 * Where the 404 page takes the search box, so that a visitor with a vanished
 * code can look for the new one. It is labelled apart from the header's box.
 */
function NotFoundSearch() {
	return (
		<div data-slot="not-found-search" className="mt-4 max-w-md">
			<SearchForm label={messages.notFound.searchLabel} />
		</div>
	);
}

export function NotFound() {
	return (
		<div className="p-8">
			<h1 className="text-2xl font-bold">{messages.notFound.heading}</h1>
			<NotFoundSearch />
			<Link to="/" className="mt-4 inline-block underline">
				{messages.notFound.homeLink}
			</Link>
		</div>
	);
}

export function ErrorFallback() {
	const router = useRouter();

	return (
		<div className="p-8" role="alert">
			<h1 className="text-2xl font-bold">{messages.error.heading}</h1>
			<Button
				className="mt-4"
				variant="outline"
				onClick={() => router.invalidate()}
			>
				{messages.error.retry}
			</Button>
		</div>
	);
}
