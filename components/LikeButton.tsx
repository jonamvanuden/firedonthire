"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toggleLike } from "@/app/(frontend)/actions";

export default function LikeButton({
  postId,
  initialCount,
  initialLiked,
  signedIn,
}: {
  postId: number | string;
  initialCount: number;
  initialLiked: boolean;
  signedIn: boolean;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function onClick() {
    if (!signedIn) {
      router.push(`/signin?callbackUrl=${encodeURIComponent(pathname + "#comments")}`);
      return;
    }
    // optimistic
    setLiked(!liked);
    setCount((c) => c + (liked ? -1 : 1));
    startTransition(async () => {
      const res = await toggleLike(postId);
      if ("error" in res) return;
      setLiked(res.liked);
      setCount(res.count);
    });
  }

  return (
    <button
      className={`like-btn ${liked ? "liked" : ""}`}
      onClick={onClick}
      disabled={pending}
      aria-pressed={liked}
      aria-label={liked ? "Unlike this article" : "Like this article"}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <path
          d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 4.5 7 4.5c2.1 0 3.6 1.1 5 3 1.4-1.9 2.9-3 5-3 3.8 0 5.9 3.9 4.5 7.3C19.5 16.4 12 21 12 21Z"
          fill={liked ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span>{count}</span>
    </button>
  );
}
