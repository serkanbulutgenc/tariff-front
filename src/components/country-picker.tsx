import { useCommandState } from "cmdk";
import { ChevronsUpDown, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { CountryFlag } from "#/components/country-flag";
import { Button } from "#/components/ui/button";
import {
	Command,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "#/components/ui/command";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "#/components/ui/dialog";
import { messages } from "#/lib/messages";
import { type Country, countryScore, offeredCountries } from "#/lib/ulke";

const text = messages.ulke;

/** A button that opens a searchable list of Ülke: full screen on a phone. */
export function CountryPicker({
	countries,
	chosen,
	onChange,
}: {
	countries: Country[];
	chosen?: Country;
	onChange: (code: string | undefined) => void;
}) {
	const id = useId();
	const [open, setOpen] = useState(false);
	const pick = (code: string | undefined) => {
		setOpen(false);
		onChange(code);
	};

	return (
		<div>
			<span id={`${id}-label`} className="mb-1 block text-sm font-semibold">
				{text.label}
			</span>
			<div className="flex flex-wrap gap-2">
				<Dialog open={open} onOpenChange={setOpen}>
					<DialogTrigger asChild>
						<Button
							id={`${id}-button`}
							type="button"
							variant="outline"
							aria-labelledby={`${id}-label ${id}-value`}
							className="h-auto min-h-10 min-w-0 flex-1 justify-between whitespace-normal sm:max-w-sm"
						>
							<span id={`${id}-value`} className="flex items-center gap-2">
								{chosen && <CountryFlag code={chosen.code} />}
								{chosen ? chosen.name : text.choose}
							</span>
							<ChevronsUpDown aria-hidden="true" />
						</Button>
					</DialogTrigger>
					<DialogContent
						// To the box, not to the close button, which comes first.
						onOpenAutoFocus={(event) => {
							event.preventDefault();
							const content = event.currentTarget as HTMLElement;
							content.querySelector("input")?.focus();
						}}
					>
						<div className="flex items-center justify-between gap-4 border-b px-4 py-3">
							<DialogTitle className="font-bold">{text.choose}</DialogTitle>
							<DialogClose className="flex size-9 items-center justify-center rounded-md border border-input outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50">
								<X aria-hidden="true" className="size-5" />
								<span className="sr-only">{text.close}</span>
							</DialogClose>
						</div>
						<DialogDescription className="sr-only">
							{text.pickerHint}
						</DialogDescription>
						<Command label={text.search} filter={countryScore} loop>
							<div className="border-b p-3">
								<CommandInput
									placeholder={text.search}
									className="h-11 w-full rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
								/>
							</div>
							<ActiveDescendant />
							<output className="block px-4 empty:hidden">
								<NoMatch />
							</output>
							<CommandList
								label={text.list}
								className="min-h-0 flex-1 overflow-y-auto sm:max-h-[50vh]"
							>
								<CommandGroup>
									{offeredCountries(countries).map((country) => (
										<CommandItem
											key={country.code}
											value={country.name}
											onSelect={() => pick(country.code)}
											className="flex items-center gap-3"
										>
											<CountryFlag code={country.code} />
											{country.name}
										</CommandItem>
									))}
								</CommandGroup>
							</CommandList>
						</Command>
					</DialogContent>
				</Dialog>
				{chosen && (
					<Button
						type="button"
						variant="ghost"
						onClick={() => {
							pick(undefined);
							// This button goes away: the focus must not.
							document.getElementById(`${id}-button`)?.focus();
						}}
					>
						{text.clear}
					</Button>
				)}
			</div>
		</div>
	);
}

/**
 * cmdk leaves the box's aria-activedescendant unset for the entry it highlights
 * by itself, on opening and on typing: a screen reader would not say what Enter
 * picks.
 */
function ActiveDescendant() {
	const value = useCommandState((state) => state.value);
	const here = useRef<HTMLSpanElement>(null);

	// biome-ignore lint/correctness/useExhaustiveDependencies: `value` is when
	useEffect(() => {
		// After cmdk has marked the entry.
		const timer = setTimeout(() => {
			const command = here.current?.closest("[cmdk-root]");
			const box = command?.querySelector("[cmdk-input]");
			const entry = command?.querySelector("[cmdk-item][data-selected=true]");
			if (entry) box?.setAttribute("aria-activedescendant", entry.id);
			else box?.removeAttribute("aria-activedescendant");
		});
		return () => clearTimeout(timer);
	}, [value]);

	return <span ref={here} hidden />;
}

function NoMatch() {
	const count = useCommandState((state) => state.filtered.count);
	return count === 0 ? <p className="py-3 text-sm">{text.noMatch}</p> : null;
}
