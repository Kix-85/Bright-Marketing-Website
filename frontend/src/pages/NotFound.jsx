import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center bg-black">
      <p className="text-[#A50C0C] mb-3">404</p>
      <h1 className="text-white text-4xl font-bold">Page not found</h1>
      <p className="text-gray-300 mt-4">The page you requested is unavailable.</p>
      <Link to="/" className="mt-8 rounded-xl bg-[#A50C0C] px-6 py-3 text-white hover:opacity-90">
        Return Home
      </Link>
    </section>
  );
}
