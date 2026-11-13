import os, re
from bs4 import BeautifulSoup, NavigableString, Tag

RAW = r"C:\Users\User\buffer-commit\.audit\buffer-dossier\raw"
OUT = r"C:\Users\User\buffer-commit\.audit\buffer-dossier\txt"
os.makedirs(OUT, exist_ok=True)

def txt(el):
    s = el.get_text(" ", strip=True)
    return re.sub(r"[ \t\u00a0]+", " ", s).strip()

def inline(el):
    parts = []
    def walk(n):
        if isinstance(n, NavigableString):
            parts.append(str(n))
        elif isinstance(n, Tag):
            if n.name == "code":
                parts.append("`" + n.get_text() + "`")
            elif n.name == "a" and n.get("href"):
                parts.append(n.get_text() + " <" + n["href"] + ">")
            elif n.name in ("strong", "b"):
                parts.append("**" + n.get_text() + "**")
            elif n.name == "br":
                parts.append("\n")
            elif n.name in ("script", "style"):
                return
            else:
                for c in n.children:
                    walk(c)
    for c in el.children:
        walk(c)
    s = "".join(parts)
    s = re.sub(r"[ \t\u00a0]+", " ", s)
    return s.strip()

def table_md(tb):
    rows = []
    for tr in tb.find_all("tr"):
        rows.append([txt(c) for c in tr.find_all(["th", "td"])])
    if not rows:
        return ""
    w = max(len(r) for r in rows)
    rows = [r + [""] * (w - len(r)) for r in rows]
    out = ["| " + " | ".join(rows[0]) + " |", "|" + "|".join(["---"] * w) + "|"]
    for r in rows[1:]:
        out.append("| " + " | ".join(r) + " |")
    return "\n".join(out)

def render(body):
    lines = []
    def emit(s):
        if s and s.strip():
            lines.append(s.rstrip())
    def handle(n, depth=0):
        if not isinstance(n, Tag):
            return
        nm = n.name
        if nm in ("script", "style", "nav"):
            return
        if nm in ("h1", "h2", "h3", "h4", "h5", "h6"):
            emit("#" * max(int(nm[1]), 2) + " " + txt(n))
            return
        if nm == "p":
            t = inline(n)
            if t:
                emit(t)
            return
        if nm == "pre":
            code = n.get_text()
            lang = ""
            cb = n.find("code")
            if cb and cb.get("class"):
                for c in cb["class"]:
                    if c.startswith("language-"):
                        lang = c[9:]
            emit("```" + lang + "\n" + code.strip("\n") + "\n```")
            return
        if nm == "table":
            emit(table_md(n))
            return
        if nm in ("ul", "ol"):
            for it in n.find_all("li", recursive=False):
                sub = it.find_all(["ul", "ol"], recursive=False)
                for s in sub:
                    s.extract()
                t = inline(it)
                if t:
                    emit(("  " * depth) + "- " + t)
                for s in sub:
                    handle(s, depth + 1)
            return
        if nm == "blockquote":
            t = inline(n)
            if t:
                emit("> " + t.replace("\n", "\n> "))
            return
        if nm == "hr":
            emit("---")
            return
        for c in n.children:
            handle(c, depth)
    for c in body.children:
        handle(c)
    return "\n\n".join(lines)

for f in sorted(os.listdir(RAW)):
    if not f.endswith(".html"):
        continue
    slug = f[:-5]
    html = open(os.path.join(RAW, f), encoding="utf-8", errors="replace").read()
    soup = BeautifulSoup(html, "lxml")
    body = soup.select_one("div.guide-body")
    h = soup.select_one("div.guide-header h1") or soup.select_one("main h1")
    title = txt(h) if h else ""
    container = "div.guide-body"
    if body is None:
        for sel in ["article.changelog", "div.changelog-body", "article.guide-content", "main .content"]:
            body = soup.select_one(sel)
            if body is not None:
                container = sel
                break
    if body is None:
        print(f"{slug}: NO BODY")
        continue
    md = render(body)
    open(os.path.join(OUT, slug + ".md"), "w", encoding="utf-8").write(
        f"# SOURCE: {slug}\nTITLE: {title}\nCONTAINER: {container}\n\n{md}\n")
    print(f"{slug}\t{len(md)}\t{title[:60]}")
