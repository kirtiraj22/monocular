"use client";

import { useEffect, useRef, useState } from "react";
import { runBatch, type Job, type ToolDefinition } from "../..";
import { createObjectUrlScope } from "../../files/objectUrls";
import { toolkit } from "./toolkit";
import { createZip, saveBlob } from "../../files/zip";

function Preview({
	type,
	url,
	name,
}: {
	type: string;
	url: string;
	name: string;
}) {
	if (type.startsWith("image/")) return <img src={url} alt={name} />;
	if (type.startsWith("video/")) return <video src={url} controls />;
	if (type.startsWith("audio/")) return <audio src={url} controls />;
	return null;
}

export function ToolPanel({ tool }: { tool: ToolDefinition }) {
	const [values, setValues] = useState(() =>
		Object.fromEntries(tool.fields.map((f) => [f.key, String(f.default)])),
	);
	const [files, setFiles] = useState<File[]>([]);
	const [jobs, setJobs] = useState<
		Record<string, Job & { links?: { name: string; url: string }[] }>
	>({});
	const [running, setRunning] = useState(false);
	const controller = useRef<AbortController>(null);
	const urls = useRef(createObjectUrlScope());

	useEffect(() => {
		const scope = urls.current;
		return () => {
			controller.current?.abort();
			scope.dispose();
		};
	}, []);

	async function run() {
		urls.current.dispose();
		setJobs({});
		setRunning(true);
		controller.current = new AbortController();
		const options = Object.fromEntries(
			tool.fields.map((f) => {
				const value = values[f.key]!;
				return [
					f.key,
					f.type === "number"
						? value === ""
							? NaN
							: Number(value)
						: f.type === "boolean"
							? value === "true"
							: value,
				];
			}),
		);
		await runBatch(tool, files, options, toolkit.execute, {
			signal: controller.current.signal,
			onChange: (job) => {
				const links = job.result?.files.map((file) => ({
					name: file.name,
					url: urls.current.create(file.blob),
				}));
				setJobs((current) => ({
					...current,
					[job.id]: { ...job, links },
				}));
			},
		});
		setRunning(false);
	}

	async function downloadZip() {
		const files = Object.values(jobs).flatMap(
			(job) => job.result?.files ?? [],
		);
		saveBlob(await createZip(files), "cutbench-results.zip");
	}

	const outputCount = Object.values(jobs).reduce(
		(total, job) => total + (job.result?.files.length ?? 0),
		0,
	);
	const needsFiles = tool.input.mode !== "none";

	return (
		<section>
			<h2>{tool.name}</h2>
			<p>{tool.description}</p>
			{needsFiles && (
				<label
					className="drop"
					onDragOver={(e) => e.preventDefault()}
					onDrop={(e) => {
						e.preventDefault();
						setFiles([...e.dataTransfer.files]);
					}}
				>
					{files.length
						? files.map((file) => file.name).join(", ")
						: "Drop files here or choose them. They stay on your device."}
					<input
						type="file"
						multiple
						accept={tool.input.extensions
							.map((e) => `.${e}`)
							.join(",")}
						onChange={(e) => setFiles([...(e.target.files ?? [])])}
					/>
				</label>
			)}
			<div className="fields">
				{tool.fields.map((field) => (
					<div key={field.key}>
						<label>
							{field.label}
							{field.type === "select" ||
							field.type === "boolean" ? (
								<select
									value={values[field.key]}
									onChange={(e) =>
										setValues({
											...values,
											[field.key]: e.target.value,
										})
									}
								>
									{(field.type === "select"
										? field.choices
										: ["true", "false"]
									).map((choice) => (
										<option key={choice}>{choice}</option>
									))}
								</select>
							) : (
								<input
									type={field.type}
									value={values[field.key]}
									onChange={(e) =>
										setValues({
											...values,
											[field.key]: e.target.value,
										})
									}
								/>
							)}
						</label>
					</div>
				))}
			</div>
			<button
				className="primary"
				onClick={run}
				disabled={running || (needsFiles && !files.length)}
			>
				Run
			</button>
			{running && (
				<button onClick={() => controller.current?.abort()}>
					Cancel
				</button>
			)}
			{outputCount > 1 && !running && (
				<p>
					<button onClick={downloadZip}>
						Download all {outputCount} files as ZIP
					</button>
				</p>
			)}
			{Object.values(jobs).map((job) => (
				<article key={job.id}>
					<p>
						{job.files[0]?.name} {job.status}{" "}
						{job.status === "running" && (
							<progress value={job.progress} />
						)}
					</p>
					{job.error && <p role="alert">{job.error.message}</p>}
					{job.links?.map((link, i) => (
						<div key={link.url}>
							{i < 6 && (
								<Preview
									type={job.result!.files[i]!.blob.type}
									url={link.url}
									name={link.name}
								/>
							)}
							<a href={link.url} download={link.name}>
								Download {link.name}
							</a>
						</div>
					))}
					{job.result?.data !== undefined && (
						<pre>{JSON.stringify(job.result.data, null, 2)}</pre>
					)}
				</article>
			))}
		</section>
	);
}
