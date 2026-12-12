// Race day for each road edition on file, shown under the results heading
// ("Sunday 2 November 2025").
//
// Dates are ISO (YYYY-MM-DD), keyed by race page slug and year. Every date has
// a source: an organiser, timing or results page, or the published results
// file itself. An edition whose date could not be confirmed is left out, and
// the page shows no date rather than a guess.
//
// Where distances ran on different days, `byDist` overrides by distance label.
//
// Not yet confirmed: Auckland 2022 and 2024; Rotorua 2024–25; Christchurch 2019
// and 2021–26; Wellington 1996–2004 (the timing host shows a placeholder date);
// all of Queenstown, Hawke's Bay, Cambridge, Nelson, South Island, Kaikōura,
// Buller Gorge and North Shore; and some single years elsewhere.

export interface RaceDay {
  date: string;
  source: string;
  byDist?: Record<string, string>;
}

export const RACE_DATES: Record<string, Record<number, RaceDay>> = {
  'auckland-marathon': {
    2014: { date: '2014-11-02', source: "https://marathonguide.com/races/run/auckland-marathon-13/2014/details/" },
    2015: { date: '2015-11-01', source: "https://marathonguide.com/races/run/auckland-marathon-14/2015/details/" },
    2016: { date: '2016-10-30', source: "https://marathonguide.com/races/run/auckland-marathon-15/2016/details/" },
    2017: { date: '2017-10-29', source: "https://marathonguide.com/races/run/auckland-marathon-16/2017/details/" },
    2018: { date: '2018-10-28', source: "https://marathonguide.com/races/run/auckland-marathon-18/2018/details/" },
    2019: { date: '2019-10-20', source: "https://marathonguide.com/races/run/auckland-marathon-19/2019/details/" },
    2020: { date: '2020-11-01', source: "https://marathonguide.com/races/run/auckland-marathon-20/2020/details/" },
    2021: { date: '2022-01-23', source: "https://marathonguide.com/races/run/auckland-marathon-21/2022/details/ (2021 edition, delayed by Covid-19)" },
    2023: { date: '2023-10-29', source: "https://marathonguide.com/races/run/auckland-marathon-22/2023/details/" },
    2025: { date: '2025-11-02', source: "https://marathonguide.com/races/run/auckland-marathon-24/2025/details/" },
    2026: { date: '2026-11-01', source: "Race Info sheet, Auckland Marathon workbook (organiser's published date, aucklandmarathon.co.nz)" },
  },
  'rotorua-marathon': {
    2014: { date: '2014-05-03', source: "https://thetimingteamresults.co.nz/pages/event_summary/144/" },
    2015: { date: '2015-05-02', source: "https://thetimingteamresults.co.nz/pages/event_summary/145/" },
    2016: { date: '2016-04-30', source: "https://thetimingteamresults.co.nz/pages/event_summary/146/" },
    2017: { date: '2017-05-06', source: "https://thetimingteamresults.co.nz/pages/event_summary/122/" },
    2018: { date: '2018-05-05', source: "https://thetimingteamresults.co.nz/pages/event_summary/99/" },
    2019: { date: '2019-05-04', source: "https://thetimingteamresults.co.nz/pages/event_summary/49/" },
    2020: { date: '2020-09-26', source: "https://thetimingteamresults.co.nz/pages/event_summary/225/ (postponed from May, Covid-19)" },
    2021: { date: '2021-05-08', source: "https://thetimingteamresults.co.nz/pages/event_summary/313/" },
    2022: { date: '2022-09-17', source: "https://thetimingteamresults.co.nz/pages/event_summary/496/" },
    2023: { date: '2023-05-06', source: "https://thetimingteamresults.co.nz/pages/event_summary/564/" },
  },
  'christchurch-marathon': {
    2007: { date: '2007-06-03', source: "https://results.timingsports.com/christchurchmarathon/2007" },
    2008: { date: '2008-06-01', source: "https://results.timingsports.com/christchurchmarathon/2008" },
    2009: { date: '2009-05-31', source: "https://results.timingsports.com/christchurchmarathon/2009" },
    2010: { date: '2010-06-06', source: "https://results.timingsports.com/christchurchmarathon/2010" },
    2011: { date: '2011-06-05', source: "https://results.timingsports.com/christchurchmarathon/2011" },
    2012: { date: '2012-06-03', source: "https://results.timingsports.com/christchurchmarathon/2012" },
    2013: { date: '2013-06-02', source: "https://results.timingsports.com/christchurchmarathon/2013" },
    2014: { date: '2014-06-01', source: "https://results.timingsports.com/christchurchmarathon/2014" },
    2015: { date: '2015-05-31', source: "https://results.timingsports.com/christchurchmarathon/2015" },
    2016: { date: '2016-06-05', source: "https://results.timingsports.com/christchurchmarathon/2016" },
    2017: { date: '2017-06-04', source: "https://results.timingsports.com/christchurchmarathon/2017" },
    2018: { date: '2018-06-03', source: "https://results.timingsports.com/christchurchmarathon/2018" },
  },
  'wellington-marathon': {
    2005: { date: '2005-06-26', source: "https://results.timingsports.com/wellingtonmarathon/2005" },
    2006: { date: '2006-06-25', source: "https://results.timingsports.com/wellingtonmarathon/2006" },
    2007: { date: '2007-06-24', source: "https://results.timingsports.com/wellingtonmarathon/2007" },
    2008: { date: '2008-06-22', source: "https://results.timingsports.com/wellingtonmarathon/2008" },
    2009: { date: '2009-06-28', source: "https://results.timingsports.com/wellingtonmarathon/2009" },
    2010: { date: '2010-06-27', source: "https://results.timingsports.com/wellingtonmarathon/2010" },
    2011: { date: '2011-06-19', source: "https://results.timingsports.com/wellingtonmarathon/2011" },
    2012: { date: '2012-06-24', source: "https://results.timingsports.com/wellingtonmarathon/2012" },
    2013: { date: '2013-06-23', source: "https://results.timingsports.com/wellingtonmarathon/2013" },
    2014: { date: '2014-06-22', source: "https://results.timingsports.com/wellingtonmarathon/2014" },
    2015: { date: '2015-07-05', source: "https://results.timingsports.com/wellingtonmarathon/2015" },
    2016: { date: '2016-06-26', source: "https://results.timingsports.com/wellingtonmarathon/2016" },
    2017: { date: '2017-06-18', source: "https://results.timingsports.com/wellingtonmarathon/2017" },
    2018: { date: '2018-07-01', source: "https://results.timingsports.com/wellingtonmarathon/2018" },
    2019: { date: '2019-06-30', source: "https://results.timingsports.com/wellingtonmarathon/2019" },
    2022: { date: '2022-06-19', source: "https://results.timingsports.com/wellingtonmarathon/2022" },
    2023: { date: '2023-06-25', source: "https://results.timingsports.com/wellingtonmarathon/2023" },
    2024: { date: '2024-06-23', source: "https://results.timingsports.com/wellingtonmarathon/2024" },
    2025: { date: '2025-06-29', source: "https://www.marathonguide.com/races/run/wellington-marathon-17/2025/details/" },
  },
  'devonport-half-marathon': {
    2014: { date: '2014-09-21', source: "https://devonport.werun.nz/results/" },
    2016: { date: '2016-09-25', source: "https://devonport.werun.nz/results/" },
    2017: { date: '2017-09-24', source: "https://devonport.werun.nz/results/" },
    2018: { date: '2018-09-30', source: "https://devonport.werun.nz/results/" },
    2019: { date: '2019-09-29', source: "https://devonport.werun.nz/results/" },
    2020: { date: '2020-10-04', source: "https://devonport.werun.nz/results/" },
    2021: { date: '2022-02-27', source: "https://devonport.werun.nz/results/ (2021 edition, held February 2022)" },
    2022: { date: '2022-10-02', source: "https://devonport.werun.nz/results/" },
    2023: { date: '2023-10-01', source: "https://devonport.werun.nz/results/" },
    2024: { date: '2024-10-06', source: "https://devonport.werun.nz/results/" },
    2025: { date: '2025-10-05', source: "https://devonport.werun.nz/results/" },
  },
  'coatesville-half-marathon': {
    2011: { date: '2011-03-20', source: "https://coatesville.werun.nz/results/" },
    2012: { date: '2012-03-18', source: "https://coatesville.werun.nz/results/" },
    2013: { date: '2013-03-17', source: "https://coatesville.werun.nz/results/" },
    2014: { date: '2014-03-23', source: "https://coatesville.werun.nz/results/" },
    2015: { date: '2015-03-15', source: "https://coatesville.werun.nz/results/" },
    2016: { date: '2016-03-20', source: "https://coatesville.werun.nz/results/" },
    2017: { date: '2017-03-19', source: "https://coatesville.werun.nz/results/" },
    2018: { date: '2018-03-18', source: "https://coatesville.werun.nz/results/" },
    2019: { date: '2019-02-10', source: "https://coatesville.werun.nz/results/" },
    2020: { date: '2020-02-09', source: "https://coatesville.werun.nz/results/" },
    2021: { date: '2021-02-14', source: "https://coatesville.werun.nz/results/" },
    2022: { date: '2022-02-13', source: "https://coatesville.werun.nz/results/" },
    2023: { date: '2023-02-19', source: "https://coatesville.werun.nz/results/" },
    2024: { date: '2024-02-11', source: "https://coatesville.werun.nz/results/" },
    2025: { date: '2025-02-09', source: "https://coatesville.werun.nz/results/" },
    2026: { date: '2026-02-08', source: "https://coatesville.werun.nz/results/" },
  },
  'omaha-half-marathon': {
    2017: { date: '2017-12-10', source: "https://omaha.werun.nz/results/" },
    2018: { date: '2018-12-02', source: "https://omaha.werun.nz/results/" },
    2019: { date: '2019-12-01', source: "https://omaha.werun.nz/results/" },
    2020: { date: '2020-12-06', source: "https://omaha.werun.nz/results/" },
    2021: { date: '2022-03-27', source: "https://omaha.werun.nz/results/ (2021 edition, held March 2022)" },
    2022: { date: '2022-12-04', source: "https://omaha.werun.nz/results/" },
    2023: { date: '2023-12-03', source: "https://omaha.werun.nz/results/" },
    2024: { date: '2024-12-08', source: "https://omaha.werun.nz/results/" },
    2025: { date: '2025-11-30', source: "https://omaha.werun.nz/results/" },
  },
  'maraetai-half-marathon': {
    2019: { date: '2019-03-17', source: "https://maraetai.werun.nz/results/" },
    2020: { date: '2020-03-15', source: "https://maraetai.werun.nz/results/" },
    2021: { date: '2021-03-14', source: "https://maraetai.werun.nz/results/" },
    2022: { date: '2022-03-13', source: "https://maraetai.werun.nz/results/" },
    2023: { date: '2023-03-12', source: "https://maraetai.werun.nz/results/" },
    2024: { date: '2024-03-10', source: "https://maraetai.werun.nz/results/" },
    2025: { date: '2025-03-09', source: "https://maraetai.werun.nz/results/" },
    2026: { date: '2026-03-01', source: "https://maraetai.werun.nz/results/" },
  },
  'waterfront-half-marathon': {
    2018: { date: '2018-04-08', source: "https://waterfront.werun.nz/results/" },
    2019: { date: '2019-04-14', source: "https://waterfront.werun.nz/results/" },
    2021: { date: '2021-04-11', source: "https://waterfront.werun.nz/results/" },
    2022: { date: '2022-04-10', source: "https://waterfront.werun.nz/results/" },
    2023: { date: '2023-04-02', source: "https://waterfront.werun.nz/results/" },
    2024: { date: '2024-04-07', source: "https://waterfront.werun.nz/results/" },
    2025: { date: '2025-04-06', source: "https://waterfront.werun.nz/results/" },
    2026: { date: '2026-04-12', source: "https://waterfront.werun.nz/results/" },
  },
  'orewa-half-marathon': {
    2021: { date: '2021-07-25', source: "https://results.timingsports.com/run21/2021ORE" },
    2022: { date: '2022-06-05', source: "https://results.timingsports.com/run21/2022" },
    2023: { date: '2023-07-23', source: "https://results.timingsports.com/run21/2023ORE" },
    2024: { date: '2024-06-09', source: "https://results.timingsports.com/highbrookrun/2024ORE/" },
    2025: { date: '2025-06-15', source: "https://results.timingsports.com/RUN21/2025/" },
  },
  'onehunga-half-marathon': {
    2021: { date: '2021-08-08', source: "https://results.timingsports.com/run21/2021ONE" },
    2022: { date: '2022-06-26', source: "https://results.timingsports.com/run21/2022r2" },
    2023: { date: '2023-06-17', source: "https://results.timingsports.com/run21/2023ONE" },
    2024: { date: '2024-07-21', source: "http://results.timingsports.com/kerikerihalfmarathon/2024ONE" },
    2025: { date: '2025-08-03', source: "https://results.timingsports.com/RUN21/2025ONE" },
  },
  'tamaki-river-half-marathon': {
    2021: { date: '2021-12-12', source: "https://results.timingsports.com/run21/2021TAM" },
    2022: { date: '2022-07-17', source: "https://results.timingsports.com/run21/2022r3" },
    2023: { date: '2023-08-06', source: "https://results.timingsports.com/run21/2023TAM/" },
    2024: { date: '2024-08-04', source: "https://results.timingsports.com/boirunwalk/2024TAM/" },
    2025: { date: '2025-07-13', source: "https://results.timingsports.com/RUN21/2025TAM" },
  },
  'taupo-marathon': {
    2020: { date: '2020-08-02', source: "https://my.raceresult.com/155816/results" },
    2021: { date: '2021-07-31', source: "https://my.raceresult.com/175475/results" },
    2022: { date: '2022-08-06', source: "https://my.raceresult.com/213627/results" },
    2023: { date: '2023-08-05', source: "https://my.raceresult.com/252804/results" },
    2024: { date: '2024-08-03', source: "https://my.raceresult.com/300607/results" },
  },
  'whanganui-three-bridges-marathon': {
    2017: { date: '2017-12-09', source: "https://thetimingteamresults.co.nz/pages/event_summary/343/" },
    2018: { date: '2018-12-08', source: "http://www.thetimingteamresults.co.nz/pages/event_summary/22/6" },
    2019: { date: '2019-12-14', source: "https://thetimingteamresults.co.nz/pages/event_summary/97/" },
    2020: { date: '2020-12-12', source: "https://thetimingteamresults.co.nz/pages/event_summary/255/" },
    2022: { date: '2022-12-11', source: "https://thetimingteamresults.co.nz/pages/event_summary/552/" },
    2023: { date: '2023-12-10', source: "https://thetimingteamresults.co.nz/pages/event_summary/589/" },
    2024: { date: '2024-12-01', source: "https://thetimingteamresults.co.nz/pages/event_summary/619/" },
    2025: { date: '2025-11-30', source: "https://thetimingteamresults.co.nz/pages/event_summary/631/" },
  },
  'huntly-half-marathon': {
    2026: { date: '2026-05-17', source: "https://huntlyhalf.co.nz/" },
  },
  // Dates as printed on each year's results PDF (Drive, Dunedin Marathon).
  'dunedin-marathon': {
    2018: { date: '2018-09-09', source: 'Results PDF, 2018 40th Dunedin Marathon' },
    2019: { date: '2019-09-01', source: 'Results PDF, 41st Dunedin Marathon' },
    2022: { date: '2022-09-11', source: "Results PDF, 2022 Emerson's Dunedin Marathon" },
    2023: { date: '2023-09-10', source: "Results PDF, 2023 Emerson's Dunedin Marathon" },
    2024: { date: '2024-09-15', source: "Results PDF, 2024 Emerson's Dunedin Marathon" },
    2025: { date: '2025-09-14', source: "Results PDF, 2025 Emerson's Dunedin Marathon" },
    2026: { date: '2026-09-13', source: "Results PDF, 2026 Emerson's Dunedin Marathon (46th)" },
  },
  'hamilton-half-marathon': {
    2024: { date: '2024-03-17', source: "https://my.raceresult.com/280469/results" },
    2025: { date: '2025-03-16', source: "https://my.raceresult.com/330199/results" },
    2026: { date: '2026-03-15', source: "https://my.raceresult.com/385130/" },
  },
  'saint-clair-vineyard-half-marathon': {
    2008: { date: '2008-05-10', source: "https://thetimingteamresults.co.nz/pages/event_summary/196/" },
    2009: { date: '2009-05-09', source: "https://thetimingteamresults.co.nz/pages/event_summary/185/" },
    2010: { date: '2010-05-08', source: "https://thetimingteamresults.co.nz/pages/event_summary/180/" },
    2012: { date: '2012-05-12', source: "https://thetimingteamresults.co.nz/pages/event_summary/178/" },
    2013: { date: '2013-05-11', source: "https://thetimingteamresults.co.nz/pages/event_summary/177/" },
    2014: { date: '2014-05-10', source: "https://thetimingteamresults.co.nz/pages/event_summary/173/" },
    2015: { date: '2015-05-09', source: "https://thetimingteamresults.co.nz/pages/event_summary/168/" },
    2016: { date: '2016-05-14', source: "https://thetimingteamresults.co.nz/pages/event_summary/166/" },
    2017: { date: '2017-05-13', source: "https://thetimingteamresults.co.nz/pages/event_summary/164/" },
    2018: { date: '2018-05-12', source: "https://thetimingteamresults.co.nz/pages/event_summary/163/" },
    2019: { date: '2019-05-11', source: "https://thetimingteamresults.co.nz/pages/event_summary/45/" },
  },
  'mount-maunganui-half-marathon': {
    2018: { date: '2018-08-25', source: "https://my.raceresult.com/105593/results" },
    2019: { date: '2019-08-24', source: "https://my.raceresult.com/134581/results" },
    2020: { date: '2020-11-28', source: "https://my.raceresult.com/162511/results" },
    2022: { date: '2022-08-27', source: "https://my.raceresult.com/177678/results" },
    2023: { date: '2023-08-26', source: "https://my.raceresult.com/252817/results" },
    2024: { date: '2024-08-24', source: "https://my.raceresult.com/302777/results" },
    2025: { date: '2025-08-23', source: "https://my.raceresult.com/350346/" },
  },
  'kerikeri-half-marathon': {
    2013: { date: '2013-11-16', source: "https://results.timingsports.com/kerikerihalfmarathon/2013" },
    2014: { date: '2014-11-15', source: "https://results.timingsports.com/kerikerihalfmarathon/2014" },
    2015: { date: '2015-11-21', source: "https://results.timingsports.com/kerikerihalfmarathon/2015" },
    2016: { date: '2016-11-19', source: "https://results.timingsports.com/kerikerihalfmarathon/2016" },
    2017: { date: '2017-11-18', source: "https://results.timingsports.com/kerikerihalfmarathon/2017" },
    2018: { date: '2018-11-17', source: "https://results.timingsports.com/kerikerihalfmarathon/2018" },
    2019: { date: '2019-11-23', source: "https://results.timingsports.com/kerikerihalfmarathon/2019" },
    2022: { date: '2022-11-19', source: "https://results.timingsports.com/kerikerihalfmarathon/2022" },
    2023: { date: '2023-11-18', source: "https://results.timingsports.com/kerikerihalfmarathon/2023" },
    2024: { date: '2024-11-16', source: "https://results.timingsports.com/kerikerihalfmarathon/2024" },
  },
  // 2026 race days: Queenstown from the site's own next-edition date before
  // the 2026 results arrived; Cambridge and South Island from the Race
  // Register's Next Date column (read 2026-12-12).
  'queenstown-marathon': {
    2026: { date: '2026-11-21', source: '/races next-edition date, before the 2026 results' },
  },
  'cambridge-half-marathon': {
    2026: { date: '2026-09-20', source: 'Race Register (Drive), Next Date' },
  },
  'south-island-half-marathon': {
    2026: { date: '2026-08-02', source: 'Race Register (Drive), Next Date' },
  },
  'kirikiriroa-marathon': {
    2019: { date: '2019-03-09', source: "https://results.timingsports.com/kirikiriroamarathon/2019" },
    2020: { date: '2020-03-07', source: "https://results.timingsports.com/kirikiriroamarathon/2020" },
    2023: { date: '2023-06-10', source: "https://results.timingsports.com/kirikiriroamarathon/2023" },
    2024: { date: '2024-06-09', source: "https://results.timingsports.com/kirikiriroamarathon/2024" },
    2025: { date: '2025-06-07', source: "https://results.timingsports.com/kirikiriroamarathon/2025" },
    2026: { date: '2026-06-06', source: "https://results.timingsports.com/kirikiriroamarathon/2026" },
  },
};

const LONG = new Intl.DateTimeFormat('en-NZ', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

/** Long-form race day, e.g. "Sunday 2 November 2025", or undefined if not on file. */
export function raceDayLong(slug: string | undefined, year: number, dist?: string): string | undefined {
  if (!slug) return undefined;
  const d = RACE_DATES[slug]?.[year];
  if (!d) return undefined;
  const iso = (dist && d.byDist?.[dist]) || d.date;
  const [y, m, day] = iso.split('-').map(Number);
  // en-NZ puts a comma after the weekday; the archive's style has none.
  return LONG.format(new Date(Date.UTC(y, m - 1, day))).replace(',', '');
}
