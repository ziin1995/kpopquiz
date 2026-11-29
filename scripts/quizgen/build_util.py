import re, unicodedata

def norm(s):
    s = unicodedata.normalize("NFC", s).lower()
    return re.sub(r"[^\w]|_", "", s)

def validate(q, min_answers=5):
    errs = []
    if len(q["answers"]) < min_answers: errs.append(f"answers {len(q['answers'])} < {min_answers}")
    seen = {}
    for a in q["answers"]:
        for x in dict.fromkeys(norm(v) for v in a):
            if not x: continue
            if x in seen and seen[x] != a[0]: errs.append(f"collision '{x}': {seen[x]} / {a[0]}")
            seen[x] = a[0]
    labels = [norm(a[0]) for a in q["answers"]]
    if len(labels) != len(set(labels)): errs.append("duplicate label")
    return errs

