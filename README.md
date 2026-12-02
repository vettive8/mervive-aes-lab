# Mervive AES Lab

A Windows WebView2 browser and a static lesson reader for students using ChatGPT. The browser UI, clipboard exporter, regression fixture and reader in this repository are the Mervive project. ChatGPT is an external service operated by OpenAI.

[Open the learning directory](https://mervive.com/aes/) · [Watch the recordings](https://github.com/vettive8/mervive-aes-lab/releases/tag/experiment-01)

## Read a lesson

Open the four-subject track. Each entry preserves a learner prompt and the corresponding reply. A gallery presents up to three previews. Select one to browse the original sequence and its source links. Equations render with KaTeX. The PL/EN button selects the author's language sections and switches shared paragraphs, practice, and tables using src/english-polish.json. The initial translation of shared text used the Argos English–Polish model. Preserve equations and original source credits when reviewing translations. The biology/chemistry and maths/physics tracks have their own directories.

## Build the browser on Windows

Install the Microsoft Edge WebView2 Runtime and .NET Framework 4.x development/compiler tools. From PowerShell run these commands:

```powershell
cd browser
.\Build.ps1
.\bin\Mervive.exe
```

Sign into ChatGPT in your own browser profile. The overlapping-squares button under a reply copies an HTML lesson into both rich and plain clipboard formats, so a text-only paste can retain image and source URLs. The download icon saves HTML. The header copy icon collects a conversation. Online image availability depends on the original hosts. A low-memory benchmark is available in the browser directory; this experiment did not measure performance against another browser.

## Build the reader

Requires Node.js, Python 3 and Beautiful Soup. For verification install Playwright and Chrome as well.

```sh
npm ci
python -m pip install beautifulsoup4 playwright
python src/build.py
python -m http.server 8000 --directory dist
```

Open http://localhost:8000/aes/. To add a reply, run `python src/import_lesson.py "paste.txt" lesson-7`, add its original prompt and bilingual navigation titles to `lessons/index.json`, then rebuild. The importer retains safe formatting and HTTP(S) links. It removes scripts, event handlers and embedded documents.

### Import a maths and physics lesson

For the numbered MP track, import the original message arrays from the Mervive Browser export. Keep the replies for one lesson in reading order in `lesson-N-source.json`, including their media metadata. When a lesson is split across replies, both language sections and the progress section must be present. The importer can process a batch:

```sh
python -m pip install markdown-it-py tree-sitter tree-sitter-javascript
python src/import_mp.py PATH_TO_EXPORTS 18 19
```

Add any new shared Polish or English text to `src/english-polish.json` before building. The committed HTML contains the original equations, gallery credits and declarative widget models. The static reader interprets the supported model operations locally.

## Education videos

Add each published film to `src/videos.json` with its title and URL. Use a public X
post URL, a direct HTTPS MP4 or WebM, or place a web-ready file in
`src/video-media/` and reference it at `/aes/video-media/FILENAME`. Rebuild before
deploying. X posts display inline with a link back to the original post.

### Curriculum film catalogs

The catalogs use one finished film per course segment. The existing copies in
Mervive Learn are the source. Import them before deploying from a fresh checkout.

```sh
python src/build.py
python src/import_course_films.py 7739ec1c71b32917fcc988f612c9bb6ba9a286ad
```

The import requires GitHub CLI access to Mervive Learn. FFmpeg prepares any film
above the static asset size limit. The script writes the playable files and
catalogs under the generated `dist/aes/course-films/` directory.

## The export experiment

The two supplied copies contained three galleries of seven items and six galleries of 6, 6, 4, 6, 8 and 7 items. The regression fixture demonstrates a distinct failure: advancing the viewer to a new numbered slide with the same image URL could time out. The old implementation rejected the repeated URL regardless of its new source. The fix uses the displayed position as the slide identity. On the real Lesson 1, a second trace showed the viewer open on the DNA double-helix slide while the old code kept walking up the page in search of a publisher link. The fix scopes the search to the image viewer and makes the publisher link optional. The regression test now also covers a middle slide without a credit. The exact cause of the learner’s earlier, unlogged click cannot be established retrospectively. Export start, completion and exceptions are reported in the browser console.

```sh
python experiment/test_gallery.py browser/LessonExport.js
```

The terminal recording shows the failing test, the code change and the successful retest. Browser captures show real browsing and copy activity. The build recording shows the reader generated from the captured replies. These silent clips are separate takes intended for later editing. The GitHub release includes individually downloadable MP4s. The experiment documents observable agent actions, source changes and tool results. It does not expose model internals.

## License

MIT applies to the first-party software. The lesson examples, trademarks, third-party images, source pages and dependencies retain their respective rights and licenses. Source-page attribution is preserved with each credited image. The browser uses Microsoft's WebView2 SDK under its own terms.
