import { type AuthResult, authErrorMessage } from "#/lib/auth";
import { messages } from "#/lib/messages";

/** What to tell about a result that did not get the visitor further. */
export function problems(result: AuthResult): string[] {
	switch (result.status) {
		case "invalid":
			return [...new Set(result.errors.map(authErrorMessage))];
		case "rateLimited":
			return [messages.auth.rateLimited];
		case "error":
		case "gone":
			return [messages.auth.errors.other];
		default:
			return [];
	}
}

export function Problems({ list }: { list: string[] }) {
	return (
		<div role="alert" className="mt-3 text-sm font-medium">
			{list.map((problem) => (
				<p key={problem}>{problem}</p>
			))}
		</div>
	);
}
