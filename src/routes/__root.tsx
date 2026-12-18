import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import { metaQuery } from "../lib/api/queries";
import { membershipQuery } from "../lib/membership";
import { messages } from "../lib/messages";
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
		]),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	const theme = readTheme();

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
				<SiteHeader theme={theme} />
				<div id="icerik" tabIndex={-1} className="flex-1">
					{children}
				</div>
				<SiteFooter />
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
