# Recording notes

The release has eight silent clips. The source captures show the supplied HTML pastes. The browser clips show navigation and copy attempts in the live Windows application. The terminal clip captures an actual controlled failure and the edit and verification that followed. The build clip captures CSS editing, import and static generation. The final clip tests the deployed reader.

| File | Length | What to look for |
| --- | ---: | --- |
| 01-source-pastes.mp4 | 12 s | The two supplied replies and their embedded galleries |
| 02-browser-diagnosis.mp4 | 110 s | Locating the relevant lesson in a virtualized conversation |
| 03-terminal-live-fix.mp4 | 30 s | The failed clipboard check, source diff and successful retest |
| 04-copy-followup.mp4 | 150 s | Navigating the chat and copying additional replies |
| 05-build-reader.mp4 | 16 s | Applying the reader style, importing replies and building pages |
| 06-live-reader.mp4 | 18 s | Public routes, full-screen image navigation, original credits and equations |
| 07-real-gallery-retest.mp4 | 95 s | Following the real chat while isolating a gallery timeout |
| 08-missing-credit-fix.mp4 | 24 s | Regression failure and fix for an image without a publisher link |

All times are rounded. To reproduce the two technical checks:

```sh
python experiment/test_gallery.py browser/LessonExport.js
python experiment/check_site.py
```

The browser verification requires Chrome, Playwright and Beautiful Soup. The site check writes a browser recording under Downloads/Mervive AES build experiment. It uses public lesson pages only. The release does not include a logged-in browser profile, chat account credentials or the surrounding private conversation.

Clip 09 opens Lesson 0 on the public site. It shows the three Beyond Matura thumbnails and all nine full-size images in order with publisher links.
