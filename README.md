# kh_notebook

English | [한국어](README.ko.md)

A web notebook for outlining papers as you read them. **Memos hang right under the word they are about.**

![Adding a memo to a word, then editing the line while the memo follows its word](docs/note_en.gif)

**[Try it now](https://khkhh123.github.io/kh_notebook/)** · **[With a PDF beside it](https://khkhh123.github.io/kh_notebook/desk/)** · **[Tree version (linked notes, PDF pairs)](https://khkhh123.github.io/kh_notebook/tree/)**

> **Made for a computer.** The layout is designed for a wide 16:9 monitor (1920×1080 or larger). On laptop screens the menus fold away to make room. A phone screen is too narrow to use it properly, so watch the demo above and open it on a computer.

Nothing to install and no sign-up. Notes stay in your own browser, and in your own Google Drive if you turn that on.

## Why it exists

When you take notes on a paper, the remark is often about one word, not the whole sentence: "where does this number come from?", "is this assumption right?" On paper you draw an arrow under the word and write there. In a note app the remark ends up in a margin comment or in brackets. This app brings the paper way back.

## How it differs from a usual note app

| | Usual note app | kh_notebook |
|---|---|---|
| A memo on a word | Comment in the margin or a separate panel | Right under the word, joined by an arrow. It follows the word when you edit the line |
| How items relate | Indentation only | Indentation plus `├─` `└─` branches |
| Reading beside the paper | Arrange two windows yourself | Note and PDF on one screen |

## With a PDF beside it

This notebook is on the left. On the right is [Flipback](https://github.com/khkhh123/kh_flipback_pdf), a PDF viewer you flip through like paper.

![Notes on the left, the paper on the right](docs/desk_en.png)

## Tree version

One paper often belongs to several topics, but a folder can hold it in only one place. In the tree version you write a paper's note once and link it from every topic it belongs to. When you open a note below, the notes above stay visible on the left and notes on the same level become tabs. Pair a PDF with its note, and opening one opens the other.

![Going from a topic note to a paper note, switching tabs and viewing the whole structure](docs/tree_en.gif)

### Link a line of your note to a place in the paper

Drag over a sentence in the paper, or draw a box around a figure, and a link is added to that line of your note. Hold the link to see the place; let go and you are back on the page you were reading. Click the mark on the paper to go to the note line.

![Linking a sentence and a figure to note lines, then holding a link to see the place](docs/spot_en.gif)

Notes in the tree version are kept apart from the plain version.

## Try it

- **Notes only:** https://khkhh123.github.io/kh_notebook/
- **With a PDF beside it:** https://khkhh123.github.io/kh_notebook/desk/
- **Tree version:** https://khkhh123.github.io/kh_notebook/tree/

Three keys are enough to start: `Enter` for a new item, `Tab` to indent, `Ctrl+M` for a memo on the word at the cursor. Everything else is below.

---

## Details

### Features

- **Outline editing:** Enter adds an item, Tab / Shift+Tab indents and outdents, Ctrl+. switches between bullet, pipe and plain text.
- **Numbered lists:** Type `1. `, `1) `, `(1) ` or `① ` at the start of a line, or press `1. Number` (Ctrl+/). Pressing again changes the style of the whole list: 1. → 1) → (1) → ①. Numbers follow as you add and remove lines.
- **Folding:** click the triangle that appears in place of the bullet, or press Ctrl+↑ / Ctrl+↓ (with Shift: everything). Folded items stay in backups and in what you send to Notion.
- **Quick markers:** start a line with `- ` for a bullet or `| ` for a pipe item (drawn with `├─` / `└─`).
- **Word memos:** put the cursor on a word and press Ctrl+M (or Alt+M, or Alt+click). An L-shaped arrow runs from under the word to the memo. Several memos on one line stack without overlapping, and each memo follows its word when the text changes.
- **Multi-line selection:** select several lines to bold or color them, indent them, switch their kind, delete, copy or cut them.
- **Text styles:** bold (Ctrl+B) and 7 colors.
- **Text size:** set by the outline level, as in LaTeX. Type the body size (8 to 60 px) and the ratio between one level and the next (70 to 100 %, default 90 %) at the top. The size under the cursor is shown at the bottom right of the page.
- **Indent:** pick the indent width (24 to 60 px) at the top.
- **Copy and paste:** copied lines keep their word memos, bold, colors, tables, images and columns when pasted in the app. Other apps get plain text, with each memo below its line as `↳ word: memo`.
- **Columns:** put the cursor on any bullet, at any level, and pick 2 or 3 in the Columns menu. It gets panes side by side, each written on its own. "Whole note" in the same menu splits the top level as well. Drag a border to change the widths (double-click for equal widths). Ctrl+Enter goes to the next pane, and from the last pane to a new line below; Backspace in an empty pane removes it. Notion gets the panes one after another as an ordinary list.
- **Pages instead of scrolling:** the note is shown as a fixed-size page. Turn pages with PageUp / PageDown, the mouse wheel or the ◀ ▶ buttons. Drag the left or right edge of the page to change its width (double-click to reset).
- **Handwriting (claude.ai artifact only):** the `Handwriting` button opens a pen canvas. Write with a pen or stylus and press `Convert`; Claude reads the page and adds it as bullets (`-`), pipes (`|`) and word memos (an underlined word linked by an L-shaped line to a note). It is hidden where Claude is not available, such as the GitHub Pages copy.
- **Images and tables:** paste a screenshot or a table copied from Excel or the web with Ctrl+V, or use `Image` and `Table`. Tables and images can be centered. In a table, drag or Shift+click to select several cells, then copy, cut or clear them. Images are not copied as Notion text; use the app-view send mode for them.
- **One side only:** beside a PDF, `Ctrl+\` shows only the side you are on. Press it again to go back.
- **Place links (tree version):** put the caret on a note line, drag over text in the paper or Alt+drag to draw a box, then press the button that appears to link it. A short click on the link stays at the place; then Backspace returns and Delete removes the link.
- **Links on words (tree version):** select words in your note and press `Ctrl+K` to link them to another note, or link from the paper to tie them to that place. With nothing selected, the link is added to the line.
- **Undo / redo:** Ctrl+Z / Ctrl+Shift+Z.
- **Language:** the app opens in Korean in a Korean browser and in English everywhere else. The `EN` / `한국어` button at the top switches the screen language, and the example note switches with it until you edit it.
- **Storage:** everything is saved in the browser's localStorage (key `gaejo-memo-v1`, kept for compatibility with older notes).

### Equations

- Open the equation box with the `∑ Equation` button or `Alt+=`, or type `$...$` directly in the text.
- Word-style input: `(a+b)/2` becomes a fraction, and `x^2`, `P_fc`, `sqrt(x)`, `\alpha`, `<=` are converted as you type. Turn on `Raw LaTeX` to keep the input as it is.
- Click an equation to edit it again. In Notion it becomes an inline `$...$` equation.

### Backup

- `Backup` downloads all notes as one JSON file. `Restore` restores notes from that file: a note that already exists is replaced only by a newer copy, and missing notes are added.
- When the storage format changes, `migrateDoc` converts older notes on load, so notes from earlier versions keep working.

### Saving to Google Drive (optional)

- Click the notebook name at the top left to open another notebook or make a new one. Each is saved on its own, and `Open from Drive` lists the notebooks saved in Drive.
- `Save to Drive` keeps all notes in your own Google Drive and merges them on every computer where you turn it on. After that it saves by itself, about 45 seconds after an edit and when you leave the tab. Nobody is asked for Drive access until they press the button.
- The first time, you choose the Drive folder to save in (or make a new one). The 📁 button shows the folder and changes it; other computers follow. With your own client ID, Google only lets the app see folders it made itself, so make a new one there.
- If the same note was changed on two computers, the newer version stays and the older one is kept as a `(copy)`. Deleted notes are deleted everywhere.
- Drive holds files named `kh_notebook-sync-….json`. The newest three are kept and older ones go to the trash. Each one also works with `Restore`.
- **In Claude:** it uses the Google Drive connector.
- **On your own site:** the button is hidden until you add a client ID. In Google Cloud Console, enable the Google Drive API, set up the OAuth consent screen with the `drive.file` scope (only files this app made), create an OAuth client ID (web application) with your site (such as `https://USER.github.io`) as an authorized JavaScript origin, and put it in `GOOGLE_CLIENT_ID` in `index.html`. Never put a client secret there. Files saved this way and files saved from Claude are not shared with each other.
- Not available in the Android app; use a backup file there.

### Sending to Notion

- When the app runs as a claude.ai artifact, it uses the Notion connector (`window.claude.use("mcp")`) to put your notes into a page of a Notion database. In any other browser, sign in to Notion first; requests go through a relay that stores nothing (`worker/notion.js`). On your own site, set up your own relay and put its address in `RELAY` in `index.html`. There is also `PDF`.
- Open `Send to Notion`, press `Connect DB` (or `Change DB`) and paste the link of your Notion database. The database needs a title property. A number property (such as `No.` or `연번`) and a checkbox (such as `Done` or `정리 완료`) are used when they exist.
- Pick a page and press `Put in My notes`. The notes go under the page's `# My notes` heading (or `# 내 정리`), above the next `---` divider. If the page has no such section, one is added at the end of the page. Nothing else on the page is changed.
- Word memos are written below their line as `↳ word: memo`. Bold and colors carry over.

### Android app (Galaxy Tab and other Android tablets)

- `android-app/` wraps this same `index.html` in an Android app (Capacitor). The `Handwriting` button there uses Google ML Kit Digital Ink Recognition, which runs on the device and needs no Claude account. The app reads the text; bullets (dots), tree branches (`├` / `└`) and word memos (an underlined word linked by an L-shaped line to a note) are found by shape rules in the app.
- GitHub Actions builds `kh_notebook.apk` and attaches it to the `apk-latest` release (Actions tab, workflow `Build Android APK`; run it by hand with `Run workflow`). Download it on the tablet and install it (allow installs from the browser).
- `apk-latest` builds are signed with one private key, so a new APK installs over the old one. The key is kept in GitHub Actions secrets, not in this repository. APKs from before 2026-12-24 used another key: save a backup in the app, uninstall it, then install the new APK.
- You write directly over the note. The text goes in after the note line just above the writing, and the starting position sets the indent. `+ Blank page` gives an empty page to write on, and `Undo` right after converting brings the handwriting back.
- Hold the pen's side button while writing to erase.
- Signs found by shape: `+`, `=`, and arrows drawn as a straight shaft with a head (`→`, `←`).
- Each written word is read by the Korean and the English model with the preceding text as context. The app then picks among the candidates, preferring dictionary words and words already in your notes. The English list (`words-en.txt`) comes from SCOWL; its notice is in `android-app/web-extra/`.
- The first conversion downloads the Korean and English handwriting models, so it needs an internet connection once.

### What is in this repository

- The app is a single file, `index.html`. You can also download it and open it in a browser.
- `desk/` is the side-by-side page, `tree/` the tree version, `worker/` the Notion relay and `android-app/` the Android app.
- Opened as a claude.ai artifact, it uses Claude's Notion and Google Drive connectors.

## Privacy

[Privacy policy](https://khkhh123.github.io/kh_notebook/privacy.html) · Feature use is counted anonymously and can be turned off in the app.

## License

All rights reserved. Free to use for your own work; copying, modifying or redistributing the code needs permission. See [LICENSE](LICENSE) and [third-party notices](THIRD-PARTY-NOTICES.md).
