interface SwitchProps {
	label: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}

export function Switch({ label, checked, onChange }: SwitchProps) {
	return (
		<label className="flex cursor-pointer items-center justify-between text-white/70">
			{label}
			<input
				type="checkbox"
				role="switch"
				className="peer sr-only"
				checked={checked}
				onChange={(e) => onChange(e.target.checked)}
			/>
			<span className="h-5 w-9 rounded-full bg-white/15 p-0.5 transition after:block after:size-4 after:rounded-full after:bg-white after:transition peer-checked:bg-violet-500 peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-300" />
		</label>
	);
}
