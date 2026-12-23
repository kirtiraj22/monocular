"use client";

import { useState } from "react";
import { entries, groups, workflows, type Entry } from "../catalog";

const Card = ({ entry, task }: { entry: Entry; task?: string }) => (
	<a className={task ? "card task" : "card"} href={`/tools/${entry.slug}`}>
		<strong>{task ?? entry.title}</strong>
		<span>{task ? entry.title : entry.blurb}</span>
	</a>
);

export function Directory({ showTasks }: { showTasks?: boolean }) {
	const [query, setQuery] = useState("");
	const q = query.trim().toLowerCase();
	const found = entries.filter((entry) =>
		`${entry.title} ${entry.blurb} ${entry.keywords ?? ""}`
			.toLowerCase()
			.includes(q),
	);
	return (
		<div className="dir">
			<input
				className="search"
				type="search"
				aria-label="Search tools"
				placeholder="What do you need to do? Try subtitles, vertical, mp3"
				value={query}
				onChange={(e) => setQuery(e.target.value)}
			/>
			{q ? (
				found.length ? (
					<div className="grid" style={{ marginTop: 16 }}>
						{found.map((entry) => (
							<Card key={entry.slug} entry={entry} />
						))}
					</div>
				) : (
					<p>No tool matches “{query}”.</p>
				)
			) : (
				<>
					{showTasks && (
						<section>
							<h2>Start with a task</h2>
							<div className="grid">
								{workflows.map(({ slug, task }) => (
									<Card
										key={slug}
										entry={
											entries.find(
												(entry) => entry.slug === slug,
											)!
										}
										task={task}
									/>
								))}
							</div>
						</section>
					)}
					{groups.map((group) => (
						<section key={group}>
							<h2>{group}</h2>
							<div className="grid">
								{entries
									.filter((entry) => entry.group === group)
									.map((entry) => (
										<Card key={entry.slug} entry={entry} />
									))}
							</div>
						</section>
					))}
				</>
			)}
		</div>
	);
}
