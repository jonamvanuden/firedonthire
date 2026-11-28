import Link from "next/link";
import { Flame } from "./icons";

export default function Logo() {
  return (
    <Link href="/" className="logo" aria-label="FireDontHire home">
      <Flame size={44} />
      <span className="logo-text">
        <span className="logo-fire">Fire</span>
        <span className="logo-rest">DontHire</span>
      </span>
    </Link>
  );
}
