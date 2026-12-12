export const round = (value: number, places = 2) =>
	Math.round(value * 10 ** places) / 10 ** places;

export const toEven = (value: number) => Math.max(2, Math.round(value / 2) * 2);

export const greatestCommonDivisor = (a: number, b: number): number =>
	b ? greatestCommonDivisor(b, a % b) : a;

export const sizeInMegabytes = (kilobitsPerSecond: number, seconds: number) =>
	(kilobitsPerSecond * seconds) / 8000;
