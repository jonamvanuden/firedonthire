import { auth, signOut } from "@/auth";
import { deleteComment } from "@/app/(frontend)/actions";
import { formatDate, getComments } from "@/lib/content";
import CommentForm from "./CommentForm";
import SignInButtons from "./SignInButtons";

export default async function CommentsSection({ postId, slug }: { postId: number | string; slug: string }) {
  const [session, comments] = await Promise.all([auth(), getComments(postId)]);
  const user = session?.user;

  return (
    <section id="comments" className="comments">
      <h2>
        Comments <span className="count-pill">{comments.length}</span>
      </h2>

      {user?.id ? (
        <div className="card comment-compose">
          <div className="comment-as">
            <Avatar name={user.name ?? "You"} image={user.image ?? null} />
            <span>
              Commenting as <strong>{user.name ?? "you"}</strong>
            </span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: `/blog/${slug}#comments` });
              }}
            >
              <button className="link-btn">Sign out</button>
            </form>
          </div>
          <CommentForm postId={postId} slug={slug} />
        </div>
      ) : (
        <div className="card comment-compose signin-prompt">
          <p>
            <strong>Join the conversation.</strong> Sign in to like and comment — we only use your name and
            profile picture.
          </p>
          <SignInButtons redirectTo={`/blog/${slug}#comments`} />
        </div>
      )}

      {comments.length === 0 ? (
        <p className="muted">No comments yet — be the first.</p>
      ) : (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="comment">
              <Avatar name={c.authorName} image={c.authorImage} />
              <div className="comment-main">
                <div className="comment-head">
                  <strong>{c.authorName}</strong>
                  <span className="muted">{formatDate(c.createdAt)}</span>
                  {user?.id === c.authorId && (
                    <form action={deleteComment.bind(null, c.id, slug)}>
                      <button className="link-btn">Delete</button>
                    </form>
                  )}
                </div>
                <p className="comment-body">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Avatar({ name, image }: { name: string; image: string | null }) {
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="avatar" src={image} alt="" referrerPolicy="no-referrer" />
  ) : (
    <span className="avatar avatar-fallback">{name.slice(0, 1).toUpperCase()}</span>
  );
}
