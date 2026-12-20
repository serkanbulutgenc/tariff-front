import { createFileRoute } from "@tanstack/react-router";
import { YaziList } from "#/components/panel/yazi-list";

export const Route = createFileRoute("/yonetim/_panel/yazilar/")({
	component: YaziList,
});
