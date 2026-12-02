"""Import one finished film per course segment from the Mervive Learn archive."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import subprocess
import time
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
REPO = 'vettive8/mervive-learn'
API = f'https://api.github.com/repos/{REPO}'
LIMIT = 25 * 1024 * 1024
COURSES = {'math-physics': 'MP', 'biology-chemistry': 'BC'}
ALTERNATE = re.compile(r'(^|[-_.])(study|portrait|vertical|preview|trailer|rough|draft)([-_.]|$)', re.I)


def git_blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


def read(url, accept='application/vnd.github+json'):
    headers = {'Authorization': f'Bearer {TOKEN}', 'Accept': accept, 'User-Agent': 'Mervive AES film importer'}
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers=headers), timeout=80) as response:
                return response.read()
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def choose_films(tree, course, prefix):
    valid = re.compile(rf'^films/{course}/({prefix}-\d{{2}}\.\d{{2}})/([^/]+)\.mp4$', re.I)
    groups = {}
    for item in tree:
        match = valid.match(item['path'])
        if match and item.get('size', 0) > 1024:
            groups.setdefault(match[1], []).append((match[2], item))
    for code, candidates in sorted(groups.items()):
        title, film = max(candidates, key=lambda pair: (
            not ALTERNATE.search(pair[0]), not pair[0].startswith('module-'), pair[1]['size']
        ))
        yield code, title, film


def import_film(job):
    course, code, title, film = job
    folder = ROOT / 'dist' / 'aes' / 'course-films' / course
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f'{code.lower()}.mp4'
    cache = ROOT / '.wrangler' / 'course-film-receipts' / course
    cache.mkdir(parents=True, exist_ok=True)
    receipt = cache / f'{code.lower()}.sha'
    if not (target.is_file() and receipt.is_file() and receipt.read_text() == film['sha']):
        data = read(f"{API}/git/blobs/{film['sha']}", 'application/vnd.github.raw+json')
        if git_blob(data) != film['sha']:
            raise ValueError(f'GitHub returned invalid media bytes for {film["path"]}')
        temporary = target.with_suffix('.part.mp4')
        if len(data) >= LIMIT:
            original = target.with_suffix('.source.mp4')
            original.write_bytes(data)
            try:
                subprocess.run([
                    'ffmpeg', '-loglevel', 'error', '-y', '-i', str(original),
                    '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2',
                    '-c:v', 'libx264', '-preset', 'fast', '-crf', '25',
                    '-maxrate', '1800k', '-bufsize', '3600k', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-strict', 'experimental', '-b:a', '96k',
                    '-movflags', '+faststart', str(temporary)
                ], check=True)
            finally:
                original.unlink(missing_ok=True)
        else:
            temporary.write_bytes(data)
        if temporary.stat().st_size >= LIMIT:
            raise ValueError(f'{code} still exceeds the static asset limit')
        temporary.replace(target)
        receipt.write_text(film['sha'])
    lesson = int(code[3:5])
    return {
        'id': code,
        'title': '' if title in {'movie', 'study', 'vertical'} else title.replace('-', ' '),
        'lesson': lesson,
        'url': f'/aes/course-films/{course}/{target.name}',
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('revision', help='Mervive Learn Git commit SHA')
    args = parser.parse_args()
    global TOKEN
    TOKEN = subprocess.check_output(['gh', 'auth', 'token'], text=True).strip()
    tree = json.loads(read(f'{API}/git/trees/{args.revision}?recursive=1'))
    if tree.get('truncated'):
        raise ValueError('GitHub returned a partial film inventory')
    selected = [(course, *film) for course, prefix in COURSES.items()
                for film in choose_films(tree['tree'], course, prefix)]
    if not all(any(item[0] == course for item in selected) for course in COURSES):
        raise ValueError('Expected finished films from both courses')
    catalogs = {key: [] for key in COURSES}
    print(f'Importing {len(selected)} curriculum films', flush=True)
    with ThreadPoolExecutor(max_workers=10) as pool:
        for index, (job, entry) in enumerate(zip(selected, pool.map(import_film, selected)), 1):
            catalogs[job[0]].append(entry)
            if index % 20 == 0:
                print(f'{index}/{len(selected)} ready', flush=True)
    destination = ROOT / 'dist' / 'aes' / 'course-films'
    for course, items in catalogs.items():
        (destination / f'{course}.json').write_text(json.dumps(items, indent=2) + '\n', 'utf8')
        print(f'{course}: {len(items)} ready', flush=True)


if __name__ == '__main__':
    main()

