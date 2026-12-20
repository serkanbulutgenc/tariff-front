import { createFileRoute } from "@tanstack/react-router";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/yonetim/_panel/")({
	component: () => (
		<>
			<h1 className="text-2xl font-bold">{messages.panel.overview}</h1>
			<p className="mt-4">{messages.panel.welcome}</p>
		</>
	),
});
