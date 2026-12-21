import { TanStackDevtools } from "@tanstack/react-devtools";
import { type QueryClient, useQuery } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Scripts,
	useRouterState,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import { yoneticiQuery } from "../lib/admin";
import { metaQuery } from "../lib/api/queries";
import { membershipQuery } from "../lib/membership";
import { messages } from "../lib/messages";
import { yaziEnabledQuery } from "../lib/public-yazi";
import { useSession } from "../lib/session";
import { readTheme } from "../lib/theme-store";
import appCss from "../styles.css?url";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{
				title: messages.app.title,
			},
		],
		links: [
			{
				rel: "stylesheet",
				href: appCss,
			},
		],
	}),
	// For the footer's disclaimer and the header's account links. Awaited, so that
	// the server and the first client render agree; prefetching never throws, so
	// no page fails on it.
	loader: ({ context }) =>
		Promise.all([
			context.queryClient.prefetchQuery(metaQuery()),
			context.queryClient.prefetchQuery(membershipQuery()),
			context.queryClient.prefetchQuery(yaziEnabledQuery()),
		]),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	const theme = readTheme();
	const path = useRouterState({ select: (state) => state.location.pathname });
	// Only read: the panel asks. Its Sidebar takes the whole window, in place of
	// the site's header and footer; anyone else gets the usual 404 page.
	const { data: yonetici } = useQuery({ ...yoneticiQuery(), enabled: false });
	const { session } = useSession();
	const panel =
		session?.status === "authenticated" &&
		yonetici?.email === session.email &&
		/^\/yonetim(?!\/kurulum)(\/|$)/.test(path);

	return (
		<html lang="tr" data-theme={theme ?? undefined}>
			<head>
				<HeadContent />
			</head>
			<body className="flex min-h-dvh flex-col">
				<a
					href="#icerik"
					className="sr-only focus:not-sr-only focus:block focus:px-4 focus:py-2 focus:underline"
				>
					{messages.app.skipToContent}
				</a>
				{!panel && <SiteHeader theme={theme} />}
				<div id="icerik" tabIndex={-1} className="flex-1">
					{children}
				</div>
				{!panel && <SiteFooter theme={theme} />}
				<TanStackDevtools
					config={{
						position: "bottom-right",
					}}
					plugins={[
						{
							name: "Tanstack Router",
							render: <TanStackRouterDevtoolsPanel />,
						},
						TanStackQueryDevtools,
					]}
				/>
				<Scripts />
			</body>
		</html>
	);
}
