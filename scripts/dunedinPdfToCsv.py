#!/usr/bin/env python3
"""
dunedinPdfToCsv.py — extract the Dunedin Marathon results PDFs to CSV, once.

    python3 scripts/dunedinPdfToCsv.py <pdf-dir> [<out-dir>]

Reads every "{Marathon|Half Marathon|10K} Results - YYYY.pdf" in <pdf-dir> and
writes "{Marathon|Half|10K} Results - YYYY.csv" to <out-dir> (default
"Race Files/Dunedin Marathon"). The CSVs are what the archive converts
(scripts/roadToJson.mjs, family `dunedin`); the PDFs stay on Drive as the
published source. See "Race Files/_sources/DATA-SOURCES.md".

WHY CSVs AND NOT A PDF READER IN THE BUILD. The layout changes between eras (and
inside the modern era: 2018, 2019, 2022 and 2023–25 all differ), so a reader
in the build would have to keep several fragile parsers working for ever. This
extracts each PDF once to a plain table that can be reviewed and diffed, and
from there Dunedin is an ordinary CSV family.

WHAT EACH PDF HOLDS (2018–2026, Emerson's / Dunedin Marathon):
  · the main list: every finisher in finish order, with gender place, prize
    division place (Senior U35 / 35–49 / 50+), age, club and city;
  · the same finishers again in age-group views, one per gender, with the
    published five-year band (<35, 35–39, … 70+) and the place within it;
  · from 2023, a clubs and teams view (ignored).
The main list is the source of every row. The age-group views supply the
published band (joined by bib) and are the cross-check: every finisher in the
main list must appear in exactly one age-group view, and nobody else may.

Nothing is computed that the PDF does not print, apart from Gender, which is
which of the Men / Women place columns is filled, and Name, first and last
joined. The columns keep the PDF's own content: the band as printed ("<35"),
the time as printed.

The 2018 and 2019 half marathons were combined with the Athletics NZ Half
Marathon Championships: the PDF carries a second set of places for the
championship field. Those are kept as "NZ Champs …" columns.
"""
import csv, re, sys
from pathlib import Path

import pdfplumber

REPO = Path(__file__).resolve().parent.parent
DIST_OUT = {'Marathon': 'Marathon', 'Half Marathon': 'Half', '10K': '10K'}

BAND_HEADS = {'<35', '35-39', '40-44', '45-49', '50-54', '55-59', '60-64', '65-69',
              '70-74', '75-79', '70+', '75+', '80+'}

# Header text → logical column. Matched after normalising (lowercase, letters
# and digits only). The first match wins; a repeated header (the 2018/19 half's
# championship block) is given the "champs_" prefix.
HEADER_MAP = {
    'firstname': 'first', 'lastname': 'last',
    'raceno': 'bib', 'no': 'bib', 'number': 'bib', 'racenumber': 'bib', 'bib': 'bib',
    'time': 'gun', 'guntime': 'gun', 'nettime': 'net',
    'club': 'club',
    'overallpos': 'pos', 'overall': 'pos', 'overallposition': 'pos', 'overallplace': 'pos', 'pos': 'pos',
    'men': 'men', 'women': 'women',
    'seniormen': 'div_smen', 'seniorwomen': 'div_swomen',
    'seniormenu35': 'div_smen', 'seniorwomenu35': 'div_swomen',
    'm3549': 'div_m35', 'w3549': 'div_w35', 'm50': 'div_m50', 'w50': 'div_w50',
    'mastersmen': 'masters_men', 'masterswomen': 'masters_women',
    'age': 'age', 'city': 'city', 'citytown': 'city', 'suburbtowncountry': 'city',
    'gender': 'gender_text',
    'cat': 'cat', 'catplace': 'catplace',
}
DIVISIONS = {'div_smen': 'Senior Men (U35)', 'div_swomen': 'Senior Women (U35)',
             'div_m35': 'M35-49', 'div_w35': 'W35-49', 'div_m50': 'M50+', 'div_w50': 'W50+'}

CAT_RE = re.compile(r'[MW](U\d+|\d+-\d+|\d+\+)')

norm = lambda s: re.sub(r'[^a-z0-9+<]', '', (s or '').lower())
clean = lambda s: re.sub(r'\s+', ' ', (s or '')).strip()
WRAPS = []
# Wrapped cells the rule cannot settle: a suburb written as two words.
WRAP_OVERRIDES = {'Andersons\nbay': 'Andersons bay'}
# Short words that start a wrapped line in their own right ("Another running|club").
WHOLE_WORDS = {'club', 'bay', 'city', 'run', 'team', 'up', 'inc', 'nz', 'and', 'the', 'of'}


def cell_text(s):
    """A table cell, its line breaks undone. The 2025 PDFs wrap long text inside
    a cell, sometimes mid-word ("Christchurc|h", "Bradbury-|Leather"). A break
    is rejoined with no space where it follows a hyphen that follows a letter,
    or where a long word is followed by a short lowercase fragment (the end of
    the word that did not fit). Everything else gets a space. Every rejoin is
    listed by the check in DATA-SOURCES; WRAP_OVERRIDES settles the ambiguous.
    """
    if not s or '\n' not in s:
        return clean(s)
    if s in WRAP_OVERRIDES:
        return WRAP_OVERRIDES[s]
    parts = [p.strip() for p in s.split('\n')]
    out = parts[0]
    for p in parts[1:]:
        last = out.split(' ')[-1]
        head = p.split(' ')[0]
        hyphen = re.search(r'[^\W\d_]-+$', out) is not None
        fragment = (head[:1].islower() and len(last) >= 5 and last[-1:].isalpha()
                    and len(head.rstrip(')')) <= 4 and head.lower() not in WHOLE_WORDS)
        out = out + p if (hyphen or fragment) else out + ' ' + p
    WRAPS.append((s.replace('\n', '|'), out))
    return clean(out)


def logical(head):
    n = norm(head)
    if n.startswith('clubor') or n.startswith('clubandor'):
        return 'club'
    # Age-group view bands: "<35", "35-39" (2018–19) or "M35-39" / "W40-\n44"
    # (2022–25), the gender letter dropped. From 2022 the youngest band is the
    # "Senior Men (U35)" column, which extract() reads as "<35" in those views.
    raw = re.sub(r'\s+', '', clean(head).replace('–', '-'))
    raw = re.sub(r'^[MW](?=\d)', '', raw)
    if raw in BAND_HEADS:
        return 'band:' + raw
    if re.fullmatch(r'\d+(\.\d+)?km', n):
        return 'split:' + clean(head).replace(' ', '')
    return HEADER_MAP.get(n.replace('<', '').replace('+', ''))


def section_of(page_text):
    """main | agegroup | skip, from the page's heading lines."""
    head = ' '.join(page_text.split('\n')[:6]).lower()
    if 'age group' in head:
        return 'agegroup'
    if 'teams' in head or 'clubs' in head:
        return 'skip'
    return 'main'


def header_row(table):
    """Index of the row holding the column names, and the column map."""
    for i, row in enumerate(table[:4]):
        cols = [logical(c) for c in row]
        if 'first' in cols and 'last' in cols:
            seen, out = set(), []
            for c in cols:
                if c and c in seen and not c.startswith('band:'):
                    out.append('champs_' + c)
                else:
                    out.append(c)
                    if c: seen.add(c)
            return i, out
    return None, None


def is_time(s):
    return bool(re.fullmatch(r'\d{1,2}:\d{2}(:\d{2})?\*?', s or ''))


def extract(pdf_path):
    main, bands, notes = [], {}, []
    band_count = 0
    with pdfplumber.open(pdf_path) as pdf:
        for pno, page in enumerate(pdf.pages, 1):
            text = page.extract_text() or ''
            sec = section_of(text)
            if sec == 'skip':
                continue
            # The tables have no rule under their last row, so pdfplumber's
            # default cut drops the last finisher on every page (positions
            # 36, 72, 108 … missing). The lowest shaded band or rule on the
            # page is given as an explicit bottom edge.
            edges = [r['bottom'] for r in page.rects] + [l['bottom'] for l in page.lines]
            settings = {'explicit_horizontal_lines': [max(edges)]} if edges else {}
            for table in page.extract_tables(settings):
                hi, cols = header_row(table)
                if hi is None:
                    continue
                for raw in table[hi + 1:]:
                    cell = {c: cell_text(v) for c, v in zip(cols, raw) if c}
                    if not (cell.get('first') or cell.get('last')):
                        continue
                    if sec == 'main':
                        cell['_page'] = pno
                        main.append(cell)
                    else:
                        for k in ('div_smen', 'div_swomen'):
                            if cell.get(k):
                                cell['band:<35'] = cell[k]
                        filled = [c[5:] for c in cols + ['band:<35'] if c and c.startswith('band:') and cell.get(c)]
                        filled = list(dict.fromkeys(filled))
                        # 2026: one "Cat" column holding the band ("MU14",
                        # "W20-24", "M80-84") and a "Cat place" beside it.
                        # The gender letter is dropped, as in earlier years.
                        if cell.get('cat'):
                            cat = cell['cat']
                            # A long club name overruns into the Cat cell and
                            # interleaves with it ("oWn7 C5l-u7b9" for W75-79,
                            # 2026 marathon). The band's own characters are
                            # kept; anything that still is not a band is fatal.
                            if not CAT_RE.fullmatch(cat):
                                fixed = re.sub(r'[^MWU0-9+-]', '', cat)
                                notes.append(f'p{pno}: Cat {cat!r} read as {fixed!r} (overrun)'
                                             if CAT_RE.fullmatch(fixed) else f'p{pno}: Cat {cat!r} unreadable')
                                cat = fixed
                            b = re.sub(r'^[MW](?=U?\d)', '', cat)
                            cell['band:' + b] = cell.get('catplace', '')
                            filled = [b]
                        band_count += 1
                        # Joined on bib and surname. The first names in an
                        # age-group view are not reliable: in the 2025 half they
                        # are printed against the wrong runners ("Rod Griffin",
                        # bib 768, is Logan Griffin in the main list).
                        key = (cell.get('bib'), cell.get('last'))
                        g = 'Male' if cell.get('men') else ('Female' if cell.get('women') else '')
                        if len(filled) > 1:
                            notes.append(f'p{pno}: age-group row {key} has {len(filled)} band places')
                            continue
                        # No band place: a DNF, or an age the view has no
                        # column for (75+ in some years). Present, unbanded.
                        band = (filled[0], cell['band:' + filled[0]]) if filled else ('', '')
                        # The 2018 half repeats its finishers in three sets of
                        # views: the combined field first (whose places match the
                        # main list's), then the championship and Dunedin-only
                        # fields, numbered on their own. The first is kept; a
                        # repeat must agree on the band.
                        if key in bands:
                            if bands[key][0] != band[0]:
                                notes.append(f'p{pno}: {key} has bands {bands[key][0]} and {band[0]}')
                            continue
                        bands[key] = (*band, g, cell.get('first'))
    return main, bands, band_count, notes


def time_note(t):
    """The 2024 and 2025 marathons mark a time with * ("Manually recorded" /
    "Manually timed") or ** ("Estimated"), per each PDF's footnote. The mark is
    moved to its own column so the time itself reads as a time."""
    if '**' in t:
        return 'Estimated'
    if '*' in t:
        return 'Manually recorded'
    return ''


OUT_COLS = ['Position', 'Bib', 'Name', 'First Name', 'Last Name', 'Gun Time', 'Net Time', 'Time Note',
            'Gender', 'Gender Position', 'Category', 'Category Position',
            'Prize Category', 'Prize Category Position', 'Age', 'Club', 'City']


def build(pdf_path):
    main, bands, band_count, notes = extract(pdf_path)
    rows, extra_cols = [], []
    used, first_mismatch, notes_fixed = set(), [], []
    for c in main:
        # 2026: a long surname overruns its cell in the main list, and the
        # split lands one letter early ("Urmeesha Pate" | "lNaginlal"). A
        # surname that starts lowercase-then-capital gives the letter back.
        m = re.match(r'^([a-z])([A-Z].*)$', c.get('last', ''))
        if m and c.get('first'):
            c['first'], c['last'] = c['first'] + m.group(1), m.group(2)
            notes_fixed.append(f"{c['first']} | {c['last']}")
        key = find_band(c, bands)
        gender = 'Male' if c.get('men') else ('Female' if c.get('women') else '')
        gpos = c.get('men') or c.get('women') or ''
        div = [(DIVISIONS[k], c[k]) for k in DIVISIONS if c.get(k)]
        band = bands.get(key) if key else None
        c['_banded'] = bool(band)
        if band:
            used.add(key)
            if band[2] and gender and band[2] != gender:
                notes.append(f'{key}: main list says {gender}, age-group view says {band[2]}')
            if band[3] != c.get('first'):
                first_mismatch.append((c.get('first'), band[3]))
        # 2024 prints DNF in the gender place column and leaves the overall
        # place blank, sometimes beside a time (2024 half, bib 821). The
        # status is carried into Position, where the converter reads it.
        pos = c.get('pos', '')
        if not pos and re.fullmatch(r'DNF|DNS|DQ|DSQ', gpos or ''):
            pos = gpos
        row = {
            'Position': pos,
            'Bib': c.get('bib', ''),
            'Name': clean(f"{c.get('first', '')} {c.get('last', '')}"),
            'First Name': c.get('first', ''),
            'Last Name': c.get('last', ''),
            'Gun Time': c.get('gun', '').rstrip('*'),
            'Net Time': c.get('net', '').rstrip('*'),
            'Time Note': time_note(c.get('gun', '') + c.get('net', '')),
            'Gender': gender,
            'Gender Position': gpos,
            'Category': band[0] if band else '',
            'Category Position': band[1] if band else '',
            'Prize Category': div[0][0] if div else '',
            'Prize Category Position': div[0][1] if div else '',
            'Age': c.get('age', ''),
            'Club': c.get('club', ''),
            'City': c.get('city', ''),
            '_banded': c['_banded'],
        }
        if len(div) > 1:
            notes.append(f'{key}: places in {len(div)} prize categories')
        for k, v in c.items():
            if k.startswith('split:') or k.startswith('champs_') or k.startswith('masters_'):
                name = (k.replace('split:', '')
                         .replace('champs_pos', 'NZ Champs Position')
                         .replace('champs_men', 'NZ Champs Men').replace('champs_women', 'NZ Champs Women')
                         .replace('masters_men', 'Masters Men').replace('masters_women', 'Masters Women'))
                if k.startswith('champs_div_'):
                    name = 'NZ Champs ' + DIVISIONS[k[7:]]
                if name not in extra_cols:
                    extra_cols.append(name)
                row[name] = v
        rows.append(row)

    missing = [k for k in bands if k not in used]
    stats = {
        'main': len(main), 'agegroup_rows': band_count, 'banded': len(used),
        'agegroup_not_in_main': missing,
        'no_band': [r['Name'] for r in rows if not r['_banded'] and r['Position'].isdigit()],
        'unbanded': [f"{r['Name']} ({r['Age']})" for r in rows if not r['Category'] and r['Position'].isdigit()
                     and r['_banded']],
        'name_fixed': notes_fixed,
        'first_mismatch': first_mismatch,
    }
    for r in rows:
        del r['_banded']
    return rows, extra_cols, stats, notes


def find_band(c, bands):
    """The age-group view entry for a main-list row: by bib and surname, or,
    where the view's text overruns its cells (2026: "t2839" / "Schmidt-Gran"
    for 2839 Schmidt-Grant), by the bib's digits and a surname that is a
    prefix of the main list's, ignoring case ("edwards" / "Edwards")."""
    key = (c.get('bib'), c.get('last'))
    if key in bands:
        return key
    bib, last = c.get('bib', ''), (c.get('last') or '').lower()
    hits = [k for k in bands if re.sub(r'\D', '', k[0] or '') == bib
            and k[1] and last.startswith(k[1].lower())]
    return hits[0] if len(hits) == 1 else None


def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    src = Path(sys.argv[1])
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else REPO / 'Race Files' / 'Dunedin Marathon'
    out.mkdir(parents=True, exist_ok=True)
    ok = True
    for pdf in sorted(src.glob('*Results - *.pdf')):
        m = re.match(r'^(Marathon|Half Marathon|10K) Results - ?(\d{4})\.pdf$', pdf.name)
        if not m:
            print(f'skip {pdf.name}: not a modern-era name this reader handles'); continue
        rows, extra, st, notes = build(pdf)
        target = out / f'{DIST_OUT[m.group(1)]} Results - {m.group(2)}.csv'
        with open(target, 'w', newline='', encoding='utf-8') as f:
            w = csv.DictWriter(f, fieldnames=OUT_COLS + extra, extrasaction='raise')
            w.writeheader(); w.writerows(rows)
        finishers = sum(1 for r in rows if r['Position'].isdigit())
        print(f'{target.name}: {len(rows)} rows ({finishers} placed) · age-group rows {st["agegroup_rows"]}, '
              f'joined {st["banded"]} · placed but in no view {len(st["no_band"])} · '
              f'age-group only {len(st["agegroup_not_in_main"])}'
              + (f' · first names differ in the age-group view: {len(st["first_mismatch"])}' if st['first_mismatch'] else ''))
        for n in st['name_fixed']:
            print('   name split moved one letter:', n)
        if st['unbanded']:
            print('   in a view with no band printed:', ', '.join(st['unbanded']))
        for n in notes[:8]:
            print('   note:', n)
        if len(notes) > 8:
            print(f'   … {len(notes) - 8} more notes')
        # A repeat view disagreeing on a band is reported, not fatal: the first
        # (combined) set is used, and in the 2018 half it is the championship
        # women's view that sits one column left (age 60–63 under 55–59).
        if st['agegroup_not_in_main'] or st['no_band'] or [n for n in notes if ' has bands ' not in n and '(overrun)' not in n]:
            ok = False
            for k in st['agegroup_not_in_main'][:5]:
                print('   in an age-group view but not the main list:', k)
            for n in st['no_band'][:5]:
                print('   placed but in no age-group view:', n)
    sys.exit(0 if ok else 2)


if __name__ == '__main__':
    main()
