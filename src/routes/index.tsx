import { createFileRoute } from "@tanstack/react-router";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="p-8">
			<h1 className="text-4xl font-bold">{messages.home.heading}</h1>
			<p className="mt-4 text-lg">{messages.home.intro}</p>
		</main>
	);
}
