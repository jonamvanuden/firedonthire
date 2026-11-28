import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container page narrow">
      <h1 className="page-title">Page not found</h1>
      <p className="lead">This page got automated away.</p>
      <Link href="/" className="btn btn-primary">
        Back to the blog
      </Link>
    </section>
  );
}
