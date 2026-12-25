"use client";

import { useEffect, useRef, useState } from "react";

export function useObjectUrl() {
	const [url, setUrl] = useState<string | undefined>(undefined);
	const sourceUrl = useRef<string | undefined>(undefined);

	useEffect(
		() => () => {
			if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
		},
		[],
	);

	function setSource(file: File) {
		if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
		const source = URL.createObjectURL(file);
		sourceUrl.current = source;
		setUrl(source);
	}

	function clearSource() {
		if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
		sourceUrl.current = undefined;
		setUrl(undefined);
	}

	return { url, setSource, clearSource };
}
