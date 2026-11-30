"""Import finished, source-backed bilingual MP lessons from Mervive Browser message exports."""

from pathlib import Path
from html import escape
from urllib.parse import urlsplit, parse_qs
import argparse, json, re
from bs4 import BeautifulSoup
from markdown_it import MarkdownIt
from import_lesson import clean, safe_url
from mp_widgets import render_widget

repo = Path(__file__).resolve().parents[1]
md = MarkdownIt("commonmark", {"html": False, "breaks": True}).enable("table")


def gallery(widget, urls, images):
    queries = re.findall(r'"([^"]+)"', widget.split("aspectRatio")[0])
    name = queries[0] if queries else "Illustration"
    figures = []
    credit = ""
    for image in images:
        url = image.get("content_url") or image.get("original_content_url", "")
        credit = image.get("url", "")
        label = image.get("title") or image.get("image_search_query") or name
        if safe_url(url):
            anchor = (
                f'<a href="{escape(credit, quote=True)}">{escape(label)}</a>'
                if safe_url(credit)
                else escape(label)
            )
            figures.append(
                f'<figure><img alt="{escape(label, quote=True)}" src="{escape(url, quote=True)}"/><figcaption>{anchor}</figcaption></figure>'
            )
    if figures:
        return "<section data-gallery>" + "".join(figures) + "</section>"
    for url in urls:
        if not safe_url(url):
            continue
        parts = urlsplit(url)
        if parts.hostname != "images.openai.com":
            credit = url
        elif parse_qs(parts.query).get("purpose") == ["fullsize"]:
            alt = escape(name, quote=True)
            title = escape(urlsplit(credit).hostname or name)
            figures.append(
                f'<figure><img alt="{alt}" src="{escape(url, quote=True)}"/><figcaption><a href="{escape(credit, quote=True)}">{title}</a></figcaption></figure>'
            )
    if not figures:
        raise ValueError(f"Unresolved gallery {name}")
    return "<section data-gallery>" + "".join(figures) + "</section>"


def component_urls(message):
    s = "\n".join(x for x in message["content"]["parts"] if isinstance(x, str))
    media = []
    for c in sorted(
        message["metadata"].get("genui_components") or [],
        key=lambda r: -r["start_index"],
    ):
        ty = c["type"]
        if ty == "charts_widget_v2":
            continue
        i, j = c["start_index"], c["end_index"]
        raw = s[i:j]
        if not raw.startswith("<"):
            raise ValueError(f"Invalid source offset {i} for {ty}")
        urls = [v["url"] for v in c.get("safe_urls", []) if safe_url(v.get("url", ""))]
        urls = list(dict.fromkeys(urls))
        if ty in ("async_image", "async_image_group"):
            components = (
                message["metadata"]
                .get("model_dil_v2", {})
                .get("appData", {})
                .get("opGenui", {})
                .get("componentResults", {})
            )
            images = (
                components.get(c.get("component_resolution_id"), {})
                .get("state", {})
                .get("images", [])
            )
            html = gallery(raw, urls, images)
            isblock = True
        elif ty in ("link", "cite"):
            cites = [u for u in urls if urlsplit(u).hostname != "images.openai.com"]
            label = re.sub("<[^>]*>", "", raw).strip() if ty == "link" else ""
            html = " ".join(
                f'<a href="{escape(u, quote=True)}">{escape(label or urlsplit(u).hostname)}</a>'
                for u in (cites[:1] if ty == "link" else cites)
            )
            isblock = False
        else:
            raise ValueError(ty)
        key = f"MPRESOLVED{len(media):04d}X"
        media.append((key, html, isblock))
        s = s[:i] + key + s[j:]
    return s, media


def gather(lines, i):
    first = lines[i].lstrip()
    tag = re.match(r"<([\w-]+)", first)[1]
    if first.rstrip().endswith("/>") and ("</" + tag + ">") not in first:
        # A wrapper and a self-closing child can also share the opening line.
        if len(re.findall(r"<[\w-]+", first)) == 1:
            return first, i + 1
    if first.endswith(f"</{tag}>"):
        return first, i + 1
    for j in range(i + 1, len(lines)):
        if lines[j].startswith(f"</{tag}>"):
            return "\n".join(lines[i : j + 1]), j + 1
    raise ValueError(first[:150])


def render_message(message, context, locale="en"):
    # Two author-supplied widget declarations need equivalent expressions the renderer can parse.
    context = context.replace("refr28=Math.sin(angle28*Math.PI/180)*n28)}",
                              "refr28=Math.sin(angle28*Math.PI/180)*n28}")
    context = context.replace("{let r=1;for(let i=1;i<=k;i++)r=r*(n-i+1)/i;return Math.round(r)}",
                              "Math.round(Array.from({length:k},(_,i)=>i+1).reduce((r,i)=>r*(n-i+1)/i,1))")
    s, media = component_urls(message)
    s = re.sub(r"^\{@body[^\n]*\}\s*$", "", s, flags=re.M)
    blocks = []

    def marker(html, block=True):
        k = f"MPFRAGMENT{len(blocks):04d}X"
        blocks.append((k, html, block))
        return k

    lines = s.splitlines()
    out = []
    i = 0
    while i < len(lines):
        line = lines[i]
        part = re.match(r"^# Part [IVX]+ — (.*)", line)
        if part:
            title = part[1]
            locale = "en" if title.startswith("English") else "pl" if title.startswith(("Polish", "Polski")) else "shared"
        if not re.match(r"^<(?:[A-Za-z][\w-]*)(?=[\s>/])", line):
            out.append(line)
            i += 1
            continue
        raw, i = gather(lines, i)
        slots = []
        # Media offsets were resolved back to front. Slots follow reading order.
        for key, html, _ in reversed(media):
            if key in raw:
                slots.append(clean("<main>" + html + "</main>"))
                raw = raw.replace(key, f'<MerviveSlot slot="{len(slots) - 1}"/>')
        value = render_widget(raw, language=locale, source_context=context, slots=slots)
        out.extend(["", marker(value), ""])
    prose = "\n".join(out)

    def math(m):
        v = (m[1] if m[1] is not None else m[2]).strip()
        el = f'<span data-tex="{escape(v, quote=True)}">{escape(v)}</span>'
        return marker("<p>" + el + "</p>" if m[1] is not None else el, m[1] is not None)

    prose = re.sub(r"\\\[(.*?)\\\]|\\\((.*?)\\\)", math, prose, flags=re.S)
    h = md.render(prose)
    for k, output, block in media:
        if block:
            h = h.replace("<p>" + k + "</p>", output)
        h = h.replace(k, output)
    # Clean external Markdown and source links before inserting widgets built from allowlisted elements.
    h = clean("<main>" + h + "</main>")
    for k, output, block in blocks:
        if block:
            h = h.replace("<p>" + k + "</p>", output)
        h = h.replace(k, output)
    return h


def read_lesson(work, n):
    ms = json.loads((work / f"lesson-{n}-source.json").read_text("utf8"))
    raw = [
        "\n".join(x for x in m["content"]["parts"] if isinstance(x, str)) for m in ms
    ]
    ctx = "\n\n".join(raw)
    en = re.search(rf"^# (?:AES — )?Lesson {n}/33: (.+)", ctx, re.M)
    pl = re.search(rf"^# (?:AES — )?Lekcja {n}/33: (.+)", ctx, re.M)
    if n == 33 and not pl and en and "# Part III — Polski:" in ctx:
        pl = re.match(r"[^\n]+\n\s*\n([^\n]+)", ctx[en.start():])
    parts = re.findall(r"^# Part (I|II|III|IV|V|VI|VII|VIII|IX|X)\b", ctx, re.M)
    if (
        not en
        or not pl
        or parts != "I II III IV V VI VII VIII IX X".split()
        or not re.search(r"^# AES — ((?:Final )?Curriculum progress|Progress)", ctx, re.M | re.I)
    ):
        raise ValueError(
            f"Lesson {n} needs a complete numbered English and Polish source and progress section (found parts {parts})."
        )
    if n < 33 and not re.search(
        rf"^# Next lesson .*Lesson {n + 1}/33\b", ctx, re.M | re.I
    ):
        raise ValueError(f"Lesson {n} has no matching preview of lesson {n + 1}.")
    html = []
    for m in ms:
        html.append(render_message(m, ctx))
    h = "\n".join(html)
    soup = BeautifulSoup(h, "html.parser")
    for heading in soup.find_all(re.compile(r"^h[1-4]$")):
        if "terminolog" in heading.get_text(strip=True).lower() and heading.get_text(
            strip=True
        ).startswith("Part "):
            table = heading.find_next("table")
            if table:
                table.wrap(soup.new_tag("figure", attrs={"translate": "no"}))
    entry = dict(
        slug=f"lesson-{n}", en=f"Lesson {n} · " + en[1], pl=f"Lekcja {n} · " + pl[1]
    )
    return entry, str(soup)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "exports",
        type=Path,
        help="Directory with lesson-N-source.json message arrays in reading order",
    )
    parser.add_argument("numbers", type=int, nargs="+")
    args = parser.parse_args()
    lessons = [read_lesson(args.exports, n) for n in sorted(set(args.numbers))]
    directory = repo / "lessons/math-physics"
    index = directory / "index.json"
    rows = {r["slug"]: r for r in json.loads(index.read_text("utf8"))}
    for entry, html in lessons:
        slug = entry["slug"]
        (directory / f"{slug}.html").write_text(html, "utf8")
        rows[slug] = entry
        print(entry["en"])
    sequence = sorted(
        rows.values(),
        key=lambda row: (
            int(row["slug"].split("-")[-1]) if row["slug"].startswith("lesson-") else -1
        ),
    )
    index.write_text(json.dumps(sequence, indent=2, ensure_ascii=False) + "\n", "utf8")


if __name__ == "__main__":
    main()
