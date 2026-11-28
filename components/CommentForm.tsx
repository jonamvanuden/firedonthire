"use client";

import { useActionState } from "react";
import { addComment, type CommentState } from "@/app/(frontend)/actions";

const initial: CommentState = { ok: false, error: null, n: 0 };

export default function CommentForm({ postId, slug }: { postId: number | string; slug: string }) {
  const [state, formAction, pending] = useActionState(addComment, initial);

  return (
    <form action={formAction} className="comment-form">
      <input type="hidden" name="postId" value={String(postId)} />
      <input type="hidden" name="slug" value={slug} />
      {/* key resets the textarea after a successful post */}
      <textarea
        key={state.n}
        name="body"
        rows={3}
        maxLength={2000}
        required
        placeholder="Share your thoughts…"
        aria-label="Your comment"
      />
      <div className="comment-form-row">
        {state.error ? <p className="form-msg error">{state.error}</p> : <span />}
        <button className="btn btn-primary btn-sm" disabled={pending}>
          {pending ? "Posting…" : "Post comment"}
        </button>
      </div>
    </form>
  );
}
