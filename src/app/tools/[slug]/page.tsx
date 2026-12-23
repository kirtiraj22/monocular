import { Workspace } from "../../components/Workspace";
import { SiteFooter, SiteHeader } from "../../components/SiteHeader";
import { NAME, entries } from "../../catalog";

export const dynamicParams = false;

export const generateStaticParams = () => entries.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
	const { slug } = await params;
	const entry = entries.find((item) => item.slug === slug)!;
	return {
		title: `${entry.title} | ${NAME}`,
		description: `${entry.blurb} Free, runs in your browser, no upload.`,
	};
}

export default async function ToolPage({ params }: Props) {
	const { slug } = await params;
	const entry = entries.find((item) => item.slug === slug)!;
	const related = entries
		.filter(
			(item) => item.group === entry.group && item.slug !== entry.slug,
		)
		.slice(0, 3);
	return (
		<div className="wrap">
			<SiteHeader />
			<h1 className="page-title">{entry.title}</h1>
			<p className="page-lede">
				{entry.blurb} Your files stay on your device.
			</p>
			<div className="sheet">
				<div className="work">
					<Workspace slug={entry.slug} />
				</div>
				{entry.notes && <p className="side-note">{entry.notes}</p>}
				{related.length > 0 && (
					<section className="dir">
						<h2>Related tools</h2>
						<div className="grid">
							{related.map((item) => (
								<a
									key={item.slug}
									className="card"
									href={`/tools/${item.slug}`}
								>
									<strong>{item.title}</strong>
									<span>{item.blurb}</span>
								</a>
							))}
						</div>
					</section>
				)}
			</div>
			<SiteFooter />
		</div>
	);
}
