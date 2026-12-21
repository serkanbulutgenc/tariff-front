import { createFileRoute } from "@tanstack/react-router";
import { TarifePanel } from "#/components/panel/tarife-panel";

export const Route = createFileRoute("/yonetim/_panel/tarife")({
	component: TarifePanel,
});
