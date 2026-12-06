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

Guesses must appear in the bundled English dictionary and match the answer's length. The creator's answer is always accepted, including custom names and vocabulary. Invalid guesses leave the row editable and do not use an attempt. Existing saved guesses remain intact. Restart clears progress for that puzzle in this browser. Result sharing includes only colored tiles, not the answer.

The word lists cover every supported length (3–10 letters), including over 15,000 five-letter guesses. They are bundled with the app, loaded by length, and require no external API. They come from [dwyl/english-words](https://github.com/dwyl/english-words), published under the Unlicense; attribution and license are in `dist/dictionaries/`. This broad dictionary includes uncommon words and inflections and is not the official Wordle word list. If the local dictionary file fails to load, Enter retries without using an attempt.

Run scoring and link-validation checks:

```sh
npm test
```
