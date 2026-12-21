import { createFileRoute, redirect } from "@tanstack/react-router";

// The members list moved to /yonetim/uyeler; keep the old address working.
export const Route = createFileRoute("/yonetim/kullanicilar")({
	beforeLoad: () => {
		throw redirect({ to: "/yonetim/uyeler", statusCode: 301 });
	},
});
