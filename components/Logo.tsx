import Link from "next/link";
import { Flame } from "./icons";

export default function Logo() {
  return (
    <Link href="/" className="logo" aria-label="FireDontHire home">
      <Flame size={44} />
      <span className="logo-text">FireDontHire</span>
    </Link>
  );
}
