import { Search } from "lucide-react";
import { useId } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { messages } from "#/lib/messages";
import { MAX_QUERY_LENGTH } from "#/lib/search";

/**
 * A plain GET form to /ara: it works on any page, also before hydration.
 *
 * The label names the search landmark too. A page with a second box gives it
 * its own, shown above the input.
 */
export function SearchForm({
	defaultValue = "",
	label,
}: {
	defaultValue?: string;
	label?: string;
}) {
	const id = useId();
	const name = label ?? messages.search.label;

	return (
		<search aria-label={name}>
			<form method="get" action="/ara" className="flex flex-wrap gap-2">
				<label
					htmlFor={id}
					className={label ? "w-full font-semibold" : "sr-only"}
				>
					{name}
				</label>
				<Input
					// A new query in the URL replaces what was typed.
					key={defaultValue}
					id={id}
					type="search"
					required
					name="q"
					className="flex-1"
					defaultValue={defaultValue}
					placeholder={messages.search.placeholder}
					maxLength={MAX_QUERY_LENGTH}
				/>
				<Button type="submit">
					<Search aria-hidden="true" />
					{messages.search.submit}
				</Button>
			</form>
		</search>
	);
}
