/**
 * The Yazı's text: the CodeMirror editor, and a button that swaps it for the
 * preview (the same renderer as the public page). Other features hook in
 * through `editorRef`, `slashCommands` and `extensions`.
 */
import { ClientOnly } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import {
	lazy,
	type ReactNode,
	Suspense,
	useDeferredValue,
	useId,
	useState,
} from "react";
import { Markdown, type Self } from "#/components/markdown/markdown";
import type { MarkdownEditorProps } from "#/components/panel/markdown-editor";
import { Button } from "#/components/ui/button";
import { Label } from "#/components/ui/label";
import { Skeleton } from "#/components/ui/skeleton";
import { useDebounced } from "#/hooks/use-debounced";
import { useAtiflar } from "#/lib/atif-query";
import { messages } from "#/lib/messages";

// The editor is not part of the server's render or the first script.
const MarkdownEditor = lazy(() => import("#/components/panel/markdown-editor"));

const editorHeight = "min-h-64";

type Props = Pick<
	MarkdownEditorProps,
	"value" | "onChange" | "onBlur" | "maxLength" | "slashCommands" | "extensions"
> & {
	label: string;
	hint: string;
	/** For the code that inserts into the editor; see `MarkdownEditorHandle`. */
	editorRef?: MarkdownEditorProps["ref"];
	/** Room for controls beside the preview button (an image picker, say). */
	toolbar?: ReactNode;
	/** The item being written about, whose mentions stay text. */
	self?: Self;
};

export function YaziBody({
	label,
	hint,
	editorRef,
	toolbar,
	self,
	...editor
}: Props) {
	const id = useId();
	const [preview, setPreview] = useState(false);
	const deferred = useDeferredValue(editor.value);
	// Asked of the API once the typing pauses, and only while previewing.
	const atiflar = useAtiflar(useDebounced(preview ? editor.value : "", 400));

	const fallback = (
		<Skeleton
			className={`${editorHeight} w-full`}
			role="status"
			aria-label={messages.markdown.editorLoading}
		/>
	);

	return (
		<div className="flex flex-col gap-2">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Label id={`${id}-label`}>{label}</Label>
				<div className="flex items-center gap-2">
					{toolbar}
					<Button
						type="button"
						variant="outline"
						size="sm"
						aria-pressed={preview}
						onClick={() => setPreview((on) => !on)}
					>
						<Eye aria-hidden="true" />
						{messages.markdown.preview}
					</Button>
				</div>
			</div>
			{/* Kept mounted while previewing, so the cursor and history stay. */}
			<div hidden={preview}>
				<ClientOnly fallback={fallback}>
					<Suspense fallback={fallback}>
						<MarkdownEditor
							{...editor}
							ref={editorRef}
							labelledBy={`${id}-label`}
							describedBy={`${id}-note`}
						/>
					</Suspense>
				</ClientOnly>
			</div>
			{preview && (
				<section
					aria-label={messages.markdown.preview}
					className={`${editorHeight} rounded-md border p-4`}
				>
					{deferred.trim() ? (
						<Markdown source={deferred} atiflar={atiflar} self={self} />
					) : (
						<p className="text-sm text-muted-foreground">
							{messages.markdown.previewEmpty}
						</p>
					)}
				</section>
			)}
			<p id={`${id}-note`} className="text-sm text-muted-foreground">
				{hint}
			</p>
		</div>
	);
}
