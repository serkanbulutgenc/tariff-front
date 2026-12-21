import { createFileRoute } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/yonetim/_panel/")({
	component: () => (
		<>
			<h1 className="text-2xl font-extrabold">{messages.panel.overview}</h1>
			<Sheet id="welcome" label={messages.panel.title} className="mt-4">
				<p>{messages.panel.welcome}</p>
			</Sheet>
		</>
	),
});
