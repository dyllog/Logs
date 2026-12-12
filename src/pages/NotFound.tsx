import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404:", location.pathname);
    track("404", { path: location.pathname });
  }, [location.pathname]);

  return (
    <main>
      <section className="page-head" style={{ borderBottom: 0 }}>
        <div className="page">
          <div className="eyebrow mb-16">404</div>
          <h1 className="page-title">Page not found.</h1>
          <p className="page-lede-mono">
            The record you're looking for doesn't exist in the archive.
          </p>
          <div className="mt-32">
            <Link to="/" className="btn">Back to archive</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default NotFound;
