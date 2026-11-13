import os, urllib.request, gzip, io

RAW = r"C:\Users\User\buffer-commit\.audit\buffer-dossier\raw"
os.makedirs(RAW, exist_ok=True)

slugs = ["introduction","getting-started","authentication","your-first-post","graphql-intro",
         "rest-migration","data-model","posts-and-scheduling","ideas","content-items","notes",
         "team-members","hosting-media","tags","post-metrics","api-standards","character-limits",
         "error-handling","pagination","efficient-api-usage","cli","integrations"]
urls = [(s, f"https://developers.buffer.com/guides/{s}.html") for s in slugs]
urls += [("changelog", "https://developers.buffer.com/changelog.html"),
         ("roadmap", "https://developers.buffer.com/roadmap.html")]

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36"

for slug, url in urls:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            status = r.status
            ctype = r.headers.get("Content-Type", "")
            if r.headers.get("Content-Encoding") == "gzip":
                raw = gzip.decompress(raw)
        text = raw.decode("utf-8", errors="strict")
        open(os.path.join(RAW, slug + ".html"), "w", encoding="utf-8", newline="").write(text)
        print(f"{slug}\t{status}\t{len(text)}\t{ctype}")
    except Exception as e:
        print(f"{slug}\tFAIL\t{e}")
