import { Directory } from "../components/Directory";
import { SiteFooter, SiteHeader } from "../components/SiteHeader";
import { NAME } from "../catalog";

export const metadata = { title: `All tools | ${NAME}` };

export default function Tools() {
	return (
		<div className="wrap">
			<SiteHeader />
			<h1 className="page-title">Every tool on the bench</h1>
			<p className="page-lede">
				Trim, caption, reformat and convert. Each one runs in your
				browser and none of them upload your files.
			</p>
			<div className="sheet">
				<Directory />
			</div>
			<SiteFooter />
		</div>
	);
}
