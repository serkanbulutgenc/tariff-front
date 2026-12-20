import { createFileRoute } from "@tanstack/react-router";
import { UyeList } from "#/components/panel/uye-list";

export const Route = createFileRoute("/yonetim/_panel/uyeler")({
	component: UyeList,
});
