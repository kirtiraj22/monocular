import type { ProviderLoader } from "./service";

export const providers: readonly ProviderLoader[] = [
	async () => {
		const [
			{ mediabunnyProvider },
			{ frameOperations },
			{ effectOperations },
			{ audioOperations },
		] = await Promise.all([
			import("./mediabunny"),
			import("./mediabunnyFrames"),
			import("./mediabunnyEffects"),
			import("./mediabunnyAudio"),
		]);
		return {
			...mediabunnyProvider,
			...frameOperations,
			...effectOperations,
			...audioOperations,
		};
	},
];
