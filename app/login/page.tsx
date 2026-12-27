import type { Metadata } from "next";
import Link from "next/link";
import { requestMagicLink } from "@/app/login/actions";

export const metadata: Metadata = {
  title: "Client and team sign in",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ sent?: string; error?: string; next?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const query = await searchParams;
  return (
    <section className="shell auth-page">
      <div className="card">
        <p className="eyebrow">Secure access</p>
        <h1>Sign in to your project.</h1>
        <p className="helper-text">Enter the email address linked to your client or team account.</p>
        {query.sent && (
          <p className="notice notice-success" role="status">
            If an account exists for that email, a sign-in link has been sent. Check your inbox.
          </p>
        )}
        {query.error && (
          <p className="notice notice-error" role="alert">
            {query.error === "invalid" ? "Enter a valid email address." : "We could not send a sign-in link. Try again or contact the project team."}
          </p>
        )}
        <form action={requestMagicLink} className="form">
          <input type="hidden" name="next" value={query.next ?? "/portal"} />
          <div className="field">
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" name="email" autoComplete="email" required maxLength={254} />
          </div>
          <button className="button" type="submit">Email me a sign-in link</button>
        </form>
        <p className="helper-text"><Link href="/contact">Need an account? Contact the project team.</Link></p>
      </div>
    </section>
  );
}
