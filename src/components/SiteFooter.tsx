import { Link } from 'react-router-dom';

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div>
        <div className="wordmark-title">LOGS</div>
        <div className="footer-blurb">
          {/* Not "field-verified" — the archive records results as published by
              each event; it runs no verification process of its own. */}
          A reference for New Zealand competitive running. Published results, course records, and athlete progression across the country's major events.
        </div>
      </div>
      <div>
        <div className="label mb-8">Archive</div>
        {([['Races', '/races'], ['Results', '/results'], ['Records', '/records'], ['Athletes', '/athletes']] as [string, string][]).map(([l, to]) => (
          <Link key={l} to={to} className="footer-link">{l}</Link>
        ))}
      </div>
      <div>
        <div className="label mb-8">Tools</div>
        <Link to="/calculator" className="footer-link">Pace Calculator</Link>
        <Link to="/compare" className="footer-link">Compare</Link>
      </div>
      <div>
        <div className="label mb-8">About</div>
        <Link to="/methodology" className="footer-link">Methodology</Link>
        <a href="mailto:dyl.logannz@gmail.com?subject=LOGS%20correction" className="footer-link">Submit a correction</a>
        <a href="mailto:dyl.logannz@gmail.com" className="footer-link">Contact</a>
        <div className="mt-16 dimmed" style={{ fontSize: 11 }}>© 2026 LOGS</div>
      </div>
    </footer>
  );
}
