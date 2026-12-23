# Elite PMU site

- The live site is `option-3/`, published by GitHub Pages from `main`.
- The Hebrew pages in `option-3/` are the source. `option-3/en/`, `option-3/ru/` and `assets/*.en.js`, `assets/*.ru.js` are generated: never edit them by hand.
- Every change goes to all three languages: edit the Hebrew page, add new text to `i18n/strings.json` as `"Hebrew": ["English", "Russian"]`, then run `python3 i18n/build.py`. The build stops if a text has no translation.
- Left-to-right fixes for English and Russian go in `option-3/assets/ltr.css`.
- After changing a file in `assets/`, raise its `?v=` number (for `ltr.css`, in `i18n/build.py`).
