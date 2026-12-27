import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell page-heading">
      <p className="eyebrow">404</p>
      <h1>That page could not be found.</h1>
      <p className="lede">Check the address or return to the homepage.</p>
      <Link className="button" href="/">Return home</Link>
    </section>
  );
}
