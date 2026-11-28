"""Build the private NCERT book pack (books.json) from the textbook PDFs.
Pages with little extractable text are OCR'd with tesseract."""
import json, re, subprocess, sys, os, tempfile
from concurrent.futures import ThreadPoolExecutor

RAW = sys.argv[1]           # folder with the unzipped PDFs
OUT = sys.argv[2]           # output books.json

CHAPTERS = {
 "physics": [
  ("keph101", "Ch 1 Units and Measurement"), ("keph102", "Ch 2 Motion in a Straight Line"),
  ("keph103", "Ch 3 Motion in a Plane"), ("keph104", "Ch 4 Laws of Motion"),
  ("keph105", "Ch 5 Work, Energy and Power"), ("keph106", "Ch 6 Systems of Particles and Rotational Motion"),
  ("keph107", "Ch 7 Gravitation"), ("keph201", "Ch 8 Mechanical Properties of Solids"),
  ("keph202", "Ch 9 Mechanical Properties of Fluids"), ("keph203", "Ch 10 Thermal Properties of Matter"),
  ("keph204", "Ch 11 Thermodynamics"), ("keph205", "Ch 12 Kinetic Theory"),
  ("keph206", "Ch 13 Oscillations"), ("keph207", "Ch 14 Waves")],
 "chemistry": [
  ("kech101", "Unit 1 Some Basic Concepts of Chemistry"), ("kech102", "Unit 2 Structure of Atom"),
  ("kech103", "Unit 3 Classification of Elements and Periodicity in Properties"),
  ("kech104", "Unit 4 Chemical Bonding and Molecular Structure"), ("kech105", "Unit 5 Thermodynamics"),
  ("kech106", "Unit 6 Equilibrium"), ("kech201", "Unit 7 Redox Reactions"),
  ("kech202", "Unit 8 Organic Chemistry: Some Basic Principles and Techniques"),
  ("kech203", "Unit 9 Hydrocarbons")],
 "maths": [
  ("kemh101", "Ch 1 Sets"), ("kemh102", "Ch 2 Relations and Functions"),
  ("kemh103", "Ch 3 Trigonometric Functions"), ("kemh104", "Ch 4 Complex Numbers and Quadratic Equations"),
  ("kemh105", "Ch 5 Linear Inequalities"), ("kemh106", "Ch 6 Permutations and Combinations"),
  ("kemh107", "Ch 7 Binomial Theorem"), ("kemh108", "Ch 8 Sequences and Series"),
  ("kemh109", "Ch 9 Straight Lines"), ("kemh110", "Ch 10 Conic Sections"),
  ("kemh111", "Ch 11 Introduction to Three Dimensional Geometry"), ("kemh112", "Ch 12 Limits and Derivatives"),
  ("kemh113", "Ch 13 Statistics"), ("kemh114", "Ch 14 Probability")],
 "cs": [
  ("kecs101", "Ch 1 Computer System"), ("kecs102", "Ch 2 Encoding Schemes and Number System"),
  ("kecs103", "Ch 3 Emerging Trends"), ("kecs104", "Ch 4 Introduction to Problem Solving"),
  ("kecs105", "Ch 5 Getting Started with Python"), ("kecs106", "Ch 6 Flow of Control"),
  ("kecs107", "Ch 7 Functions"), ("kecs108", "Ch 8 Strings"), ("kecs109", "Ch 9 Lists"),
  ("kecs110", "Ch 10 Tuples and Dictionaries"), ("kecs111", "Ch 11 Societal Impact")],
}

def find_pdf(cid):
    for root, _, files in os.walk(RAW):
        if cid + ".pdf" in files: return os.path.join(root, cid + ".pdf")
    raise FileNotFoundError(cid)

def page_count(pdf):
    out = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout
    return int(re.search(r"Pages:\s+(\d+)", out).group(1))

def words(t): return len(re.findall(r"[A-Za-z]{3,}", t))

def page_text(pdf, i):
    t = subprocess.run(["pdftotext", "-enc", "UTF-8", "-f", str(i), "-l", str(i), pdf, "-"],
                       capture_output=True, text=True, errors="replace").stdout
    if words(t) >= 80: return t, False
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["pdftoppm", "-r", "200", "-gray", "-f", str(i), "-l", str(i), "-png", pdf, f"{d}/p"], check=True)
        png = [f for f in os.listdir(d) if f.endswith(".png")][0]
        o = subprocess.run(["tesseract", f"{d}/{png}", "-", "--psm", "3"], capture_output=True, text=True).stdout
    return (o, True) if words(o) > words(t) else (t, False)

def clean(t):
    t = t.replace("­", "").replace("\x0c", "\n")
    t = re.sub(r"Reprint 20\d\d-\d\d", "", t)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r"[^\S\n]*\n[^\S\n]*", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()

def build_chapter(cid):
    pdf = find_pdf(cid); n = page_count(pdf)
    with ThreadPoolExecutor(4) as ex:
        res = list(ex.map(lambda i: page_text(pdf, i), range(1, n + 1)))
    ocr = sum(1 for _, o in res if o)
    text = clean("\n\n".join(f"[Page {i}]\n{t}" for i, (t, _) in enumerate(res, 1)))
    return text, n, ocr

pack = {"format": "plusone-books-v1", "source": "NCERT Class XI textbooks (2026-27 reprint)", "subjects": {}}
for subj, chs in CHAPTERS.items():
    pack["subjects"][subj] = []
    for cid, title in chs:
        text, n, ocr = build_chapter(cid)
        pack["subjects"][subj].append({"id": cid, "title": title, "text": text})
        print(f"{cid} {title[:40]:40} pages={n:3} ocr={ocr:2} chars={len(text)}", flush=True)
json.dump(pack, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
print("wrote", OUT, os.path.getsize(OUT) // 1024, "KB")
