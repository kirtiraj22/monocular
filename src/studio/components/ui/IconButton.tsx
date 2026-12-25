import type { ButtonHTMLAttributes } from "react";
import { focus } from "../../constants/styles";
import { Icon, type IconName } from "./Icon";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	icon: IconName;
	label: string;
	className?: string;
}

export function IconButton({
	icon,
	label,
	className = "",
	...props
}: IconButtonProps) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			className={`grid size-7 shrink-0 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30 ${focus} ${className}`}
			{...props}
		>
			<Icon name={icon} />
		</button>
	);
}
