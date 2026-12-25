import Link from "next/link";
import { Mark } from "../../components/brand";
import { focus } from "../constants/styles";

export function EditorLogo() {
	return (
		<Link
			href="/"
			aria-label="Monocular home"
			className={`flex items-center gap-2 rounded-lg text-lg font-bold tracking-tight ${focus}`}
		>
			<span className="text-violet-400">
				<Mark size={24} />
			</span>{" "}
			Monocular
		</Link>
	);
}
