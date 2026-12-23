import "./tailwind.css";
import { LandingPage } from "../features/landing/components/landing-page";

export const metadata = {
	title: "Monocular: your product looks better than your demo",
	description:
		"Turn a rough screen recording into a demo worth posting. Backdrops, eased zooms, trims and any aspect ratio, exported in your browser. Free, nothing uploaded.",
};

export default function Home() {
	return <LandingPage />;
}
