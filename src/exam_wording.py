"""Use AES exam terminology in rendered copy and preserve cited destinations."""
import re

POLISH = {
    'matury': 'egzaminu końcowego', 'maturze': 'egzaminie końcowym',
    'maturę': 'egzamin końcowy', 'maturą': 'egzaminem końcowym',
    'matur': 'egzaminów końcowych', 'maturach': 'egzaminach końcowych',
    'maturzysty': 'zdającego', 'maturzystów': 'zdających',
    'maturalny': 'egzaminacyjny', 'maturalna': 'egzaminacyjna',
    'maturalne': 'egzaminacyjne', 'maturalnych': 'egzaminacyjnych',
    'maturalnym': 'egzaminacyjnym', 'maturalną': 'egzaminacyjną',
    'maturalnie': 'w stylu egzaminacyjnym',
    'matural': 'exam', 'maturastyle': 'w stylu egzaminu',
}
WORDS = {**POLISH, 'matura': 'exam', 'maturas': 'exams'}
TERMS = re.compile(r'\b(' + '|'.join(WORDS) + r')\b', re.IGNORECASE)
TAGS = re.compile(r'''(<!--.*?-->|<(?:[^<>"']|"[^"]*"|'[^']*')+>)''', re.DOTALL)
PROTECTED = re.compile(r'https?://[^\s<>]+|\b(?:Szkoła Maturzystów|MaturaTest|MaturaMinds)\b', re.I)

def exam_copy(text):
    def replace(match):
        word = match[0]
        replacement = WORDS[word.lower()]
        if word.isupper():
            return replacement.upper()
        return replacement[:1].upper() + replacement[1:] if word[0].isupper() else replacement

    # Polish phrases need the appropriate noun case, even when title-cased.
    text = re.sub(r'\bMatura\s+rozszerzona\b', 'Egzamin rozszerzony', text, flags=re.I)
    text = re.sub(r'\bMatura\s+z\b', 'Egzamin z', text, flags=re.I)
    text = re.sub(r'\bObie matury\b', 'Oba egzaminy', text)
    text = re.sub(r'\bMatura\s+examinations?\b',
                  lambda match: 'exams' if match[0].endswith('s') else 'exam', text, flags=re.I)

    return ''.join(
        part if PROTECTED.fullmatch(part) else TERMS.sub(replace, part)
        for part in re.split('(' + PROTECTED.pattern + ')', text, flags=re.I)
    )

def exam_html(markup):
    parts = TAGS.split(markup)
    inside_script = False
    for index, part in enumerate(parts):
        if index % 2:
            tag = re.match(r'<(/?)(script|style)\b', part, re.I)
            if tag:
                inside_script = not tag[1]
        elif not inside_script:
            parts[index] = exam_copy(part)
    return ''.join(parts)
