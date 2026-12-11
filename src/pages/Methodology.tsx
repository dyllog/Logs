import { Link } from 'react-router-dom';

import '../styles/methodology.css';
import WMA from '../data/wmaRoad2025.json';

/**
 * /methodology — the archive's standing decisions, in one place.
 *
 * Everything here is an existing decision, not new policy. The page exists
 * because each of these is something a serious runner might reasonably
 * question, and answering them openly is what separates an archive from a
 * results aggregator.
 *
 * Figures that could drift (the age-grade revision, its approval date) are
 * read from the derived data file rather than typed into the copy.
 */

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="meth-section" id={id}>
      <div className="section-rule-bar">
        <div className="line" />
        <h2 className="title">{title}</h2>
        <div className="line" />
      </div>
      {children}
    </section>
  );
}

export default function Methodology() {
  const { revision, approval, url, licence, compiler } = WMA.source;

  return (
    <main className="methodology">
      <div className="page">
        <header className="meth-head">
          <div className="eyebrow mb-16">The archive · How it works</div>
          <h1>Methodology</h1>
          <p className="lede">
            LOGS is a record of what happened, compiled by hand from published results. Where the
            archive makes a judgement — how a time is graded, when two results can be compared,
            whether a name belongs to one runner — that judgement is written down here rather than
            left implicit in the page.
          </p>
          <p className="lede">
            The governing rule is that absence beats invention. Where the archive does not know
            something, it shows nothing: no estimate, no interpolation, no placeholder standing in
            for a fact.
          </p>
        </header>

        <nav className="meth-toc" aria-label="On this page">
          {[
            ['colours', 'Reading the colours'],
            ['age-grading', 'Age grading'],
            ['trail', 'Trail and ultra'],
            ['identity', 'Categories and identity'],
            ['results', 'Results handling'],
            ['courses', 'Course profiles'],
            ['sources', 'Sources and corrections'],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`}>{label}</a>
          ))}
        </nav>

        <Section id="colours" title="Reading the colours">
          <p>
            The four bars of the LOGS mark are the whole palette. Colour is kept for meaning and
            never used for decoration, so once you know the key, every results table, profile and
            chart shows what matters at a glance.
          </p>
          <div className="ckey">
            <div className="ckey-mark" aria-hidden="true"><i /><i /><i /><i /></div>
            <ul className="ckey-list">
              <li>
                <span className="ckey-sw t" />
                <div>
                  <h3>Terracotta</h3>
                  <p>Personal bests, course records and the page you are on. The marks worth noticing.</p>
                  <div className="ex"><span className="ex-time t">2:19:55</span><span className="ex-pb">PB</span></div>
                </div>
              </li>
              <li>
                <span className="ckey-sw s" />
                <div>
                  <h3>Sage</h3>
                  <p>Podium places, trail courses, and the first athlete in a comparison.</p>
                  <div className="ex"><span className="ex-sq" />2nd of 2,775<span className="ex-trail">Trail</span></div>
                </div>
              </li>
              <li>
                <span className="ckey-sw i" />
                <div>
                  <h3>Ink</h3>
                  <p>The record itself: every name, time and place, as each event published it.</p>
                  <div className="ex"><span className="ex-name">Michael Voss</span><span className="ex-time">2:21:01</span></div>
                </div>
              </li>
              <li>
                <span className="ckey-sw m" />
                <div>
                  <h3>Grey</h3>
                  <p>The context around a result: dates, categories, field sizes and the rules between them.</p>
                  <div className="ex ex-meta">Sunday 2 November 2025 · M Elite</div>
                </div>
              </li>
            </ul>
          </div>
        </Section>

        <Section id="age-grading" title="Age grading">
          <p>
            An age grade expresses a time as a percentage of the standard for that age and gender.
            100% is a world-best-equivalent run; above 80% is broadly national class. It is the
            only way to compare a 3:10 marathon run at 34 with one run at 62 and say something
            true about both.
          </p>
          <p>
            LOGS uses the <strong>WMA/USATF road running age standards, {revision} revision</strong>,
            compiled by {compiler} and published under {licence}. {approval}. The tables are read
            directly from the published workbooks by a committed script; no value is transcribed
            by hand.
          </p>
          <p>
            The standards are natively developed for 5 km, 10 km, half-marathon and marathon, with
            every other distance in the tables interpolated from those four. LOGS records exactly
            those four road distances, so no interpolated value is ever used.
          </p>

          <div className="meth-callout">
            <div className="k">Male and female tables are independent</div>
            <p>
              An earlier version of this site approximated female standards as the male ones
              multiplied by a constant. That was wrong in shape, not merely in precision: the real
              ratio between the female and male standards varies from 1.07 to 1.36 across the
              table. The female tables were re-fitted against real data in 2010 for exactly this
              reason — the previous set was too soft for older women at longer distances, and
              produced grades above 100% for runs that did not merit them. Both tables are now
              taken as published, and no approximation remains in the code.
            </p>
          </div>

          <h3>How age is determined</h3>
          <p>
            The tables are keyed to single years of age. Published results almost never give a
            birth date — they give the age band the runner competed in. The archive therefore
            estimates, and is explicit about it:
          </p>
          <ul className="meth-list">
            <li>
              <span className="k">Exact age</span>
              <span>Used wherever the source publishes one.</span>
            </li>
            <li>
              <span className="k">Band midpoint</span>
              <span>
                Otherwise. <em>M 40–44</em> grades at 42. The midpoint distributes the error
                symmetrically — roughly ±2 years on a five-year band — where taking the band's
                lower bound would bias every estimate the same way, by up to four years, and worst
                at older ages where the curve is steepest.
              </span>
            </li>
            <li>
              <span className="k">Open-ended bands</span>
              <span>
                <em>M 70+</em> has no midpoint. The convention is the lower bound plus three, so
                it grades at 73. Bands written as a catch-all range — <em>M 70–99</em> — are the
                same thing and are treated the same way.
              </span>
            </li>
            <li>
              <span className="k">Unusable bands</span>
              <span>
                Some sources carry bands that cannot be read as an age at all: inverted ranges,
                zero-width ranges, or labels like <em>Open</em> and <em>Elite</em> that record no
                age. These produce no age grade. The figure is simply absent.
              </span>
            </li>
          </ul>
          <p>
            Because most grades rest on a ±2-year estimate, they are shown to whole numbers. A
            grade is quoted to one decimal place only where the source published a real age.
          </p>

          <div className="meth-callout accent">
            <div className="k">Trail results are never age-graded</div>
            <p>
              The tables model road running. They account for neither terrain nor vertical gain,
              so a normalised trail time would systematically flatter the easier course. No trail
              result on this site carries an age grade, and no trail figure is combined with a
              road one.
            </p>
          </div>
        </Section>

        <Section id="trail" title="Trail and ultra">
          <p>
            Road's model — one race, a fixed distance, once a year — does not survive contact with
            trail. Courses are re-measured, rerouted around slips and fire risk, renamed, split and
            merged. The archive models trail as{' '}
            <strong>event family → edition → sub-event → course instance</strong>, and stores the
            real measured distance for each year rather than rounding it to a nominal one.
          </p>
          <ul className="meth-list">
            <li>
              <span className="k">Never a personal best</span>
              <span>
                A trail time is a result in context, not a best. Because the course changes between
                editions, two times at the same event are not measuring the same thing. The only
                honest time comparison on trail is the same course instance, run again — and that
                is the only comparison the site draws.
              </span>
            </li>
            <li>
              <span className="k">Never summed with road</span>
              <span>
                Road and trail totals are kept apart everywhere: no combined career distance, no
                blended ranking, no shared progression line.
              </span>
            </li>
            <li>
              <span className="k">Altered editions are shown as altered</span>
              <span>
                A cancelled year is shown cancelled rather than skipped — 2022 Tarawera. Contingency
                courses are marked and excluded from course-era records: the 2014 cyclone
                replacements, and the altered courses of 2013 and 2023.
              </span>
            </li>
            <li>
              <span className="k">Vertical gain is not published</span>
              <span>
                Not until surveyed figures exist per course instance. An estimated climb would be
                indistinguishable from a measured one on the page, so the slot is left visibly
                empty instead.
              </span>
            </li>
          </ul>
        </Section>

        <Section id="identity" title="Categories and identity">
          <p>
            The category a race printed is preserved exactly as <code>catRaw</code>. A normalised
            World Athletics-style band is stored alongside it for comparison across events. Neither
            overwrites the other, so a normalisation decision can always be re-examined against
            what the source actually said.
          </p>
          <p>
            Athletes are grouped by name matching. New Zealand is small, but it is not small enough
            for that to be safe: there is more than one Dave Wilson, and the archive cannot always
            tell them apart from a results file.
          </p>
          <div className="meth-callout accent">
            <div className="k">Where a profile may combine several runners</div>
            <p>
              It says so, and it withholds everything that assumes one person: career totals, wins
              and podiums, progression lines, age grades. What remains is the results table, because
              every individual result in it is accurate and correctly recorded. Only the grouping is
              uncertain. Runners will be able to claim their own records.
            </p>
          </div>
          <p>
            The flag is derived, not curated. It is recomputed from the evidence on every build —
            two finishes in one edition, or two incompatible age bands in one year — so a profile
            that is genuinely resolved stops being flagged automatically, and one that is not stays
            flagged whatever anyone believes about it.
          </p>
        </Section>

        <Section id="results" title="Results handling">
          <ul className="meth-list">
            <li>
              <span className="k">Individual finishers only</span>
              <span>
                Relay legs and team entries are excluded — this is an archive of individual
                performances. Because official placings are drawn from the source, positions may
                skip where a team occupied one.
              </span>
            </li>
            <li>
              <span className="k">Times as published</span>
              <span>
                The archive stores the time the published finishing positions were scored on. For
                most races that is <strong>gun time</strong>; where the organiser ranked on net
                time (Saint Clair, Hamilton, Queenstown 2023), it is net time. This is a consistency
                requirement, not a preference: showing one time against positions scored on the
                other would let a results table contradict itself — showing a runner as faster than
                the person recorded ahead of them. Where a source publishes the other time as well,
                it is kept and shown when you hover over the time. Where nearly every finisher has
                both, a results table can be switched to chip-time order. That order is ours, not
                the organiser&rsquo;s: the official position stays beside each runner, and personal
                bests, records and podiums always use the official time.
              </span>
            </li>
            <li>
              <span className="k">Repairs must be provable</span>
              <span>
                A known source defect is corrected only where the correction follows from the data
                itself. Some ultra exports store elapsed time modulo 24 hours, so a 25-hour finish
                appears as one hour; this is repaired using finish order, which determines the
                answer unambiguously. Implausible values that cannot be repaired that way are
                preserved as published rather than guessed at.
              </span>
            </li>
            <li>
              <span className="k">Unverified results</span>
              <span>
                A time faster than the world best for the distance, or one that age-grades above
                100%, is marked <strong>unverified</strong> until it has been checked against the
                organiser or another source. It stays in the results table and still counts for
                placings and field size, because it is what was published; it is not counted as a
                course record, a masters mark, a top performance or a personal best. The next
                verified result stands in its place.
              </span>
            </li>
            <li>
              <span className="k">Withheld names</span>
              <span>
                Where a source published an email address in the name field, or a timer's
                placeholder for a finisher it had no name for, the name is withheld and the result
                is shown by bib number. It is still a result and still counted; it has no athlete
                profile and is not searchable.
              </span>
            </li>
            <li>
              <span className="k">Corrections</span>
              <span>
                The stored results are never edited. A correction (a name split by the
                conversion, a gender the source did not record) is kept separately with its reason
                and its source, and the page shows the published value when you hover over the
                corrected one. A gender the source did not record is shown as unknown, never
                assumed.
              </span>
            </li>
            <li>
              <span className="k">Results with no recorded gender</span>
              <span>
                Some results files record no gender. Such a result joins the one athlete of the
                same name only when the evidence fits: no one else shares that name, they did not
                already finish that race, the time is within 15% of their other times at that
                distance, and the year is within three years of their other races. Otherwise it
                stays in a separate profile. Either way it keeps its unknown gender and never
                counts in men&rsquo;s or women&rsquo;s rankings.
              </span>
            </li>
            <li>
              <span className="k">One code per country</span>
              <span>
                Nationality is shown as a three-letter ISO code. Sources also use Olympic codes
                (GER, NED, SUI) and home-nation codes (ENG, SCO, WAL), which are shown as the ISO
                code for the same country, with the home nations as GBR. A value that names no
                country is shown as not recorded.
              </span>
            </li>
            <li>
              <span className="k">Field percentile</span>
              <span>
                Computed as finishing position over the number of finishers in that event and year.
                For a top-three finish the placing is shown instead — a percentile understates a
                win.
              </span>
            </li>
          </ul>
        </Section>

        <Section id="courses" title="Course profiles">
          <p>
            Elevation profiles on race pages are <strong>indicative</strong>. They are drawn from
            known route characteristics to convey the shape of a course — where the climbing sits,
            roughly how much there is — and they are not surveyed or GPS-derived. They should be
            read as illustration, not measurement, and no figure on the site is calculated from
            them.
          </p>
        </Section>

        <Section id="sources" title="Sources and corrections">
          <p>
            Results are compiled from published race results, timing-provider records, official
            PDFs and files supplied by organisers. Sources are logged per race-year, and external
            reference data is archived in the repository alongside what derives from it — the
            age-grade workbooks are kept as files rather than as a link, on the same principle that
            keeps the original results PDFs.
          </p>
          <p>
            The archive is maintained by hand and it will contain errors. Corrections are genuinely
            welcome — a wrong time, a missing finish, two people merged into one, a course distance
            that was never right.
          </p>
          <div className="meth-actions">
            <a className="btn" href="mailto:dyl.logannz@gmail.com?subject=LOGS%20correction">
              Submit a correction →
            </a>
            <Link className="btn" to="/races">Browse the archive →</Link>
          </div>
          <p className="meth-credit">
            Age-grading tables compiled by {compiler} for World Masters Athletics and USATF,{' '}
            <a href={url} target="_blank" rel="noreferrer noopener">
              published on GitHub
            </a>{' '}
            under {licence}. Used with thanks.
          </p>
        </Section>
      </div>
    </main>
  );
}
