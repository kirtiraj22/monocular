export const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const press = { type: "spring", stiffness: 400, damping: 17 } as const;

export const hoverSpring = {
	type: "spring",
	stiffness: 300,
	damping: 25,
} as const;

export const heroContainer = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08, delayChildren: 0.12 } },
};

export const heroItem = {
	hidden: { opacity: 0, y: 16 },
	show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};

export const ctaRow = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08 } },
};

export const railContainer = {
	hidden: {},
	show: { transition: { staggerChildren: 0.1, delayChildren: 0.18 } },
};

export const railCard = {
	hidden: { opacity: 0, y: 24, scale: 0.98 },
	show: {
		opacity: 1,
		y: 0,
		scale: 1,
		transition: { duration: 0.6, ease },
	},
};

export const listContainer = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08 } },
};

export const listItem = {
	hidden: { opacity: 0, y: 20 },
	show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};
