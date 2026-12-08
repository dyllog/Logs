import { useNavigate } from 'react-router-dom';
import { fmtTime } from '@/lib/formatTime';
import { titleCaseName } from '@/lib/nameCase';
import '../styles/race-results.css';

const records = [
  { race: 'Auckland Marathon',      href: '/races/auckland-marathon',  distance: '42.2 km', gender: 'M', holder: 'Stephen Kogo',       time: '2:08:31', year: 2023, nationality: 'KEN' },
  { race: 'Auckland Marathon',      href: '/races/auckland-marathon',  distance: '42.2 km', gender: 'F', holder: 'Contestina Mwangi',   time: '2:33:34', year: 2019, nationality: 'KEN' },
  { race: 'Rotorua Marathon',       href: '/races/rotorua-marathon',   distance: '42.2 km', gender: 'M', holder: 'Gideon Chirchir',     time: '2:14:08', year: 2018, nationality: 'KEN' },
  { race: 'Rotorua Marathon',       href: '/races/rotorua-marathon',   distance: '42.2 km', gender: 'F', holder: 'Naomi Muhia',         time: '2:38:44', year: 2017, nationality: 'KEN' },
  { race: 'Christchurch Marathon',  href: '/races/christchurch-marathon', distance: '42.2 km', gender: 'M', holder: 'Samuel Wreford',      time: '2:16:28', year: 2014, nationality: 'NZL' },
  { race: 'Christchurch Marathon',  href: '/races/christchurch-marathon', distance: '42.2 km', gender: 'F', holder: 'Becky Aitkenhead',    time: '2:38:14', year: 2026, nationality: 'NZL' },
  { race: 'Christchurch Marathon',  href: '/races/christchurch-marathon', distance: '21.1 km', gender: 'M', holder: 'Toby Gualter',        time: '1:03:15', year: 2026, nationality: 'NZL' },
  { race: 'Christchurch Marathon',  href: '/races/christchurch-marathon', distance: '21.1 km', gender: 'F', holder: 'Lisa Weightman',      time: '1:12:28', year: 2009, nationality: 'AUS' },
  { race: 'Queenstown Marathon',    href: '/races/queenstown-marathon',   distance: '42.2 km', gender: 'M', holder: 'Hamish Carson',       time: '2:19:52', year: 2022, nationality: 'NZL' },
  { race: 'Queenstown Marathon',    href: '/races/queenstown-marathon',   distance: '42.2 km', gender: 'F', holder: 'Alana Sherburn',      time: '2:43:17', year: 2022, nationality: 'NZL' },
  { race: "Hawke's Bay Marathon",   href: '/races/hawkes-bay-marathon',   distance: '42.2 km', gender: 'M', holder: 'Michael Voss',        time: '2:24:02', year: 2022, nationality: 'NZL' },
  { race: "Hawke's Bay Marathon",   href: '/races/hawkes-bay-marathon',   distance: '42.2 km', gender: 'F', holder: 'Ingrid Cree',         time: '2:46:47', year: 2024, nationality: 'NZL' },
  { race: "Hawke's Bay Marathon",   href: '/races/hawkes-bay-marathon',   distance: '21.1 km', gender: 'M', holder: 'Cameron Graves',      time: '1:05:34', year: 2025, nationality: 'NZL' },
  { race: "Hawke's Bay Marathon",   href: '/races/hawkes-bay-marathon',   distance: '21.1 km', gender: 'F', holder: 'Camille French',      time: '1:14:43', year: 2023, nationality: 'NZL' },
  { race: 'Wellington Marathon',    href: null,                        distance: '42.2 km', gender: 'M', holder: 'Tom Walsh',           time: '2:22:41', year: 2019, nationality: 'NZL' },
  { race: 'Wellington Marathon',    href: null,                        distance: '42.2 km', gender: 'F', holder: 'Kim Smith',           time: '2:31:05', year: 2016, nationality: 'NZL' },
  { race: 'Tarawera Ultramarathon', href: null,                        distance: '102 km',  gender: 'M', holder: 'Vajin Armstrong',     time: '7:44:21', year: 2020, nationality: 'NZL' },
  { race: 'Tarawera Ultramarathon', href: null,                        distance: '102 km',  gender: 'F', holder: 'Nikki Wynd',          time: '9:02:14', year: 2019, nationality: 'NZL' },
  { race: 'Round the Bays',         href: null,                        distance: '8.4 km',  gender: 'M', holder: 'Zane Robertson',      time: '24:01',   year: 2015, nationality: 'NZL' },
  { race: 'Round the Bays',         href: null,                        distance: '8.4 km',  gender: 'F', holder: 'Kim Smith',           time: '27:44',   year: 2010, nationality: 'NZL' },
];

export default function Records() {
  const navigate = useNavigate();

  return (
    <main>
      <section style={{ padding: '48px 0 32px', borderBottom: '0.5px solid var(--rule)' }}>
        <div className="page">
          <div className="eyebrow mb-16">Archive · NZ competitive running</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
            <h1 className="serif" style={{ fontSize: 48, lineHeight: 1, margin: 0, letterSpacing: '-0.025em' }}>Course Records</h1>
            <div className="dimmed" style={{ fontSize: 13, fontStyle: 'italic', fontFamily: "'DM Serif Display', Georgia, serif" }}>
              Current marks · all events on record
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '32px 0 80px' }}>
        <div className="page res-block">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Race</th>
                  <th className="hide-mobile">Distance</th>
                  <th style={{ width: 40 }}>Cat.</th>
                  <th>Holder</th>
                  <th className="hide-mobile">Nationality</th>
                  <th className="num">Time</th>
                  <th className="hide-mobile" style={{ width: 60 }}>Year</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec, i) => (
                  <tr key={i} className="row"
                      style={{ cursor: rec.href ? 'pointer' : 'default' }}
                      onClick={() => rec.href && navigate(rec.href)}>
                    <td>
                      <span className="res-text">{rec.race}</span>
                    </td>
                    <td className="dimmed hide-mobile">{rec.distance}</td>
                    <td className="dimmed">{rec.gender}</td>
                    <td><span className="res-name">{titleCaseName(rec.holder)}</span></td>
                    <td className="dimmed hide-mobile">{rec.nationality}</td>
                    <td className="num time">{fmtTime(rec.time)}</td>
                    <td className="dimmed hide-mobile">{rec.year}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="dimmed mt-16" style={{ fontSize: 11, lineHeight: 1.6 }}>
            Records reflect times as published in official race results. Click any race with a live page to view full history.
          </div>
        </div>
      </section>
    </main>
  );
}
