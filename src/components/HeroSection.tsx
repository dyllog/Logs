import { Link } from "react-router-dom";
import CourseRecordCard from "./CourseRecordCard";

const distanceTags = ["Road", "Trail", "Ultra", "Half Marathon", "10 km"];

const HeroSection = () => {
  return (
    <section
      className="border-b"
      style={{ borderColor: "var(--rule)" }}
    >
      <div className="max-w-6xl mx-auto px-6 py-20 md:py-28">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          {/* Left: Editorial */}
          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: "10px",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "var(--meta)",
                marginBottom: "24px",
              }}
            >
              New Zealand Competitive Running
            </div>

            <h1
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: "clamp(36px, 5vw, 56px)",
                lineHeight: 1.05,
                color: "var(--ink)",
                marginBottom: "24px",
                letterSpacing: "-0.01em",
              }}
            >
              The permanent archive for NZ competitive running.
            </h1>

            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: "14px",
                lineHeight: 1.7,
                color: "var(--meta)",
                marginBottom: "32px",
                maxWidth: "440px",
              }}
            >
              Results, records, and race intelligence that currently exists
              nowhere — built for the runners who actually care about the
              numbers.
            </p>

            {/* Distance filter tags */}
            <div className="flex flex-wrap gap-2 mb-10">
              {distanceTags.map((tag) => (
                <button
                  key={tag}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: "11px",
                    letterSpacing: "0.08em",
                    color: "var(--meta)",
                    border: "0.5px solid var(--rule)",
                    borderRadius: "4px",
                    padding: "5px 10px",
                    background: "transparent",
                    cursor: "pointer",
                    transition: "border-color 0.15s, color 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--ink)";
                    (e.currentTarget as HTMLElement).style.color = "var(--ink)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--rule)";
                    (e.currentTarget as HTMLElement).style.color = "var(--meta)";
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="flex gap-6 items-center">
              <Link
                to="/races"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: "11px",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--bg)",
                  backgroundColor: "var(--ink)",
                  padding: "10px 20px",
                  textDecoration: "none",
                  display: "inline-block",
                  transition: "opacity 0.15s",
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = "0.85")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = "1")}
              >
                Browse races
              </Link>
              <Link
                to="/results"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: "11px",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--meta)",
                  textDecoration: "none",
                  borderBottom: "0.5px solid var(--rule)",
                  paddingBottom: "1px",
                }}
              >
                Search results
              </Link>
            </div>
          </div>

          {/* Right: Course Record Card */}
          <div>
            <CourseRecordCard />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
