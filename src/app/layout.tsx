import type { ReactNode } from "react";
import { Instrument_Serif } from "next/font/google";
import "@fontsource-variable/inter-tight";
import "./globals.css";

const display = Instrument_Serif({
	subsets: ["latin"],
	weight: "400",
	style: ["normal", "italic"],
	variable: "--font-display",
});

export const metadata = {
	title: "Monocular",
	description:
		"Screen recordings that look like a launch video. Free, in your browser, nothing uploaded.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body className={display.variable}>{children}</body>
		</html>
	);
}
