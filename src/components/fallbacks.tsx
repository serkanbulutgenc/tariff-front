import { Link, useRouter } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";

/**
 * Where the 404 page takes the search box, so that a visitor with a vanished
 * code can look for the new one. #27 puts the box here.
 */
function NotFoundSearch() {
	return <div data-slot="not-found-search" />;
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
