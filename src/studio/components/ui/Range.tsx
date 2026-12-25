import type { CSSProperties } from "react";
import { focus } from "../../constants/styles";

interface RangeProps {
	value: number;
	min: number;
	max: number;
	step: number;
	label: string;
	onChange: (value: number) => void;
	disabled?: boolean;
	className?: string;
}

export function Range({
	value,
	min,
	max,
	step,
	label,
	onChange,
	disabled,
	className = "w-full",
}: RangeProps) {
	const fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
	return (
		<input
			type="range"
			aria-label={label}
			value={value}
			min={min}
			max={max}
			step={step}
			disabled={disabled}
			onChange={(e) => onChange(Number(e.target.value))}
			style={{ "--p": `${fill}%` } as CSSProperties}
			className={`h-1 cursor-pointer appearance-none rounded-full bg-[linear-gradient(to_right,#7c5cff_var(--p),rgba(255,255,255,0.14)_var(--p))] disabled:opacity-40 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white ${focus} ${className}`}
		/>
	);
}
