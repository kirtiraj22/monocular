import { ToolError } from "../core/errors";

const table = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});

function crc32(bytes: Uint8Array) {
	let c = ~0;
	for (const byte of bytes) c = table[(c ^ byte) & 255]! ^ (c >>> 8);
	return ~c >>> 0;
}

type Bytes = Uint8Array<ArrayBuffer>;

const pack = (fields: [number, number][]) => {
	const view = new DataView(
		new ArrayBuffer(fields.reduce((sum, [width]) => sum + width, 0)),
	);
	let at = 0;
	for (const [width, value] of fields) {
		if (width === 2) view.setUint16(at, value, true);
		else view.setUint32(at, value, true);
		at += width;
	}
	return new Uint8Array(view.buffer as ArrayBuffer);
};

export async function createZip(
	files: { name: string; blob: Blob }[],
): Promise<Blob> {
	if (files.reduce((sum, file) => sum + file.blob.size, 0) > 3_500_000_000)
		throw new ToolError(
			"failed",
			"The files are too large to zip in the browser. Download them individually.",
		);
	const used = new Set<string>();
	const parts: BlobPart[] = [];
	const directory: Bytes[] = [];
	const encoder = new TextEncoder();
	let offset = 0;
	for (const { name: original, blob } of files) {
		let name = original;
		for (let n = 2; used.has(name); n++)
			name = original.replace(/(\.[^.]*)?$/, `-${n}$1`);
		used.add(name);
		const label = encoder.encode(name) as Bytes;
		const crc = crc32(new Uint8Array(await blob.arrayBuffer()));
		const shared: [number, number][] = [
			[2, 0x0800],
			[2, 0],
			[2, 0],
			[2, 0x21],
			[4, crc],
			[4, blob.size],
			[4, blob.size],
			[2, label.length],
			[2, 0],
		];
		parts.push(pack([[4, 0x04034b50], [2, 20], ...shared]), label, blob);
		directory.push(
			pack([
				[4, 0x02014b50],
				[2, 20],
				[2, 20],
				...shared,
				[2, 0],
				[2, 0],
				[2, 0],
				[4, 0],
				[4, offset],
			]),
			label,
		);
		offset += 30 + label.length + blob.size;
	}
	const size = directory.reduce((sum, part) => sum + part.length, 0);
	return new Blob(
		[
			...parts,
			...directory,
			pack([
				[4, 0x06054b50],
				[2, 0],
				[2, 0],
				[2, files.length],
				[2, files.length],
				[4, size],
				[4, offset],
				[2, 0],
			]),
		],
		{ type: "application/zip" },
	);
}

export function saveBlob(blob: Blob, name: string) {
	const url = URL.createObjectURL(blob);
	const link = Object.assign(document.createElement("a"), {
		href: url,
		download: name,
	});
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
