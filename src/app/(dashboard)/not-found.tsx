import Link from "next/link";
export default function NotFound() {
  return (
    <div className="not-found">
      <h1>Page not found</h1>
      <Link href="/dashboard">Return to dashboard</Link>
    </div>
  );
}
