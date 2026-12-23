import { ToolError } from "../core/errors";
import type { MediaEngine, MediaProvider } from "./types";

export type ProviderLoader = () => Promise<MediaProvider & MediaEngine>;

export function createMediaService(
	loaders: readonly ProviderLoader[],
): MediaEngine {
	const cache = new Map<ProviderLoader, ReturnType<ProviderLoader>>();
	const load = (loader: ProviderLoader) => {
		let provider = cache.get(loader);
		if (!provider) {
			provider = loader().catch((error) => {
				cache.delete(loader);
				throw error;
			});
			cache.set(loader, provider);
		}
		return provider;
	};
	const readerFor = async (source: Blob) => {
		for (const loader of loaders) {
			const provider = await load(loader);
			if (await provider.canProbe(source)) return provider;
		}
		throw new ToolError("unsupported", "This file format is not supported");
	};
	return {
		probe: async (source, controls) =>
			(await readerFor(source)).probe(source, controls),
		frameRate: async (source, controls) =>
			(await readerFor(source)).frameRate(source, controls),
		extractFrames: async (request, controls) =>
			(await readerFor(request.source)).extractFrames(request, controls),
		edit: async (request, controls) =>
			(await readerFor(request.source)).edit(request, controls),
		renderGif: async (request, controls) =>
			(await readerFor(request.source)).renderGif(request, controls),
		convertAudio: async (request, controls) =>
			(await readerFor(request.source)).convertAudio(request, controls),
		async convert(request, controls) {
			let reason = "No media engine is available";
			for (const loader of loaders) {
				const provider = await load(loader);
				const problem = await provider.findProblem(request);
				if (!problem) return provider.convert(request, controls);
				reason = problem;
			}
			throw new ToolError("unsupported", reason);
		},
	};
}
