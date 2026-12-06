# Wordle Studio

A standalone custom Wordle builder and presentation app.

## GitHub Pages

In the repository, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. The included workflow checks the app and publishes `dist/` on pushes to `main`. After the first successful deployment, open https://jtorres12023.github.io/wordlestudio/.

## Local use

Run from this directory:

```sh
python3 -m http.server 4173 --directory dist
```

Open http://localhost:4173. No install or build is required.

Create a puzzle with a 3–10 letter answer, optional title and hint, 4–8 guesses, and classic or accessible colors. Save it to My puzzles or choose Play & display immediately. During play, use the keyboard or touch controls and choose Full screen to present to a group.

Saved puzzles and progress stay in this browser. Export/import the library to back it up or move it to another device. Copy link embeds a self-contained puzzle in the URL. Anyone with the link and access to the app can play it; URL encoding hides the word from casual view but is not encryption. A private hosted Site may require the owner to adjust Site sharing before others can open links.

Any letter combination is accepted as a guess to support names and custom vocabulary. There is no external dictionary. Restart clears progress for that puzzle in this browser. Result sharing includes only colored tiles, not the answer.

Run scoring and link-validation checks:

```sh
node --test tests/core.test.mjs
```
