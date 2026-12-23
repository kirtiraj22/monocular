import type { ReactNode } from "react";
import "@fontsource-variable/inter-tight";
import "./globals.css";

export const metadata = {
	title: "Monocular",
	description:
		"Screen recordings that look like a launch video. Free, in your browser, nothing uploaded.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body>{children}</body>
		</html>
	);
}
