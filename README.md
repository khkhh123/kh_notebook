# kh_notebook

English | [한국어](README.ko.md)

A web note app for outlining papers while you read them. It is a single file (`index.html`, plain HTML, CSS and JavaScript) that opens straight in the browser. The screen can be shown in English or Korean.

## Features

- **Outline editing:** Enter adds an item, Tab / Shift+Tab indents and outdents, Ctrl+. switches between bullet, pipe and plain text.
- **Quick markers:** start a line with `- ` for a bullet or `| ` for a pipe item (drawn with `├─` / `└─`).
- **Word memos:** put the cursor on a word and press Ctrl+M (or Alt+M, or Alt+click). An L-shaped arrow runs from under the word to the memo. Several memos on one line stack without overlapping, and each memo follows its word when the text changes.
- **Multi-line selection:** select several lines to bold, color or resize them, indent them, switch their kind, delete, copy or cut them.
- **Text styles:** bold (Ctrl+B), 7 colors and 6 sizes. A− / A+ (Ctrl+[ / Ctrl+]) make only the selected text one step smaller or larger, or the word under the cursor when nothing is selected.
- **Screen text size:** the size picker at the top (13 to 24 px) changes the whole page.
- **Undo / redo:** Ctrl+Z / Ctrl+Shift+Z.
- **Language:** the app opens in English. The `EN` / `한국어` button at the top switches the screen language, and the example note switches with it until you edit it.
- **Storage:** everything is saved in the browser's localStorage (key `gaejo-memo-v1`, kept for compatibility with older notes).

## Equations

- Open the equation box with the `∑ Equation` button or `Alt+=`, or type `$...$` directly in the text.
- Word-style input: `(a+b)/2` becomes a fraction, and `x^2`, `P_fc`, `sqrt(x)`, `\alpha`, `<=` are converted as you type. Turn on `Raw LaTeX` to keep the input as it is.
- Click an equation to edit it again. In Notion it becomes an inline `$...$` equation.

## Backup

- `Save backup` downloads all notes as one JSON file. `Load backup` restores notes from that file: a note that already exists is replaced only by a newer copy, and missing notes are added.
- When the storage format changes, `migrateDoc` converts older notes on load, so notes from earlier versions keep working.

## Sending to Notion

- When the app runs as a claude.ai artifact, it uses the Notion connector (`window.claude.use("mcp")`) to put your notes into a page of a Notion database. In any other browser only `Copy for Notion` works: it copies Markdown that you paste into Notion yourself.
- Open `Send to Notion`, press `Connect DB` (or `Change DB`) and paste the link of your Notion database. The database needs a title property. A number property (such as `No.` or `연번`) and a checkbox (such as `Done` or `정리 완료`) are used when they exist.
- Pick a page and press `Put in My notes`. The notes go under the page's `# My notes` heading (or `# 내 정리`), above the next `---` divider. If the page has no such section, one is added at the end of the page. Nothing else on the page is changed.
- Word memos are written below their line as `↳ word: memo`. Bold and colors carry over; text sizes do not, because Notion has no text size.

## Try it

- **No account needed:** https://khkhh123.github.io/kh_notebook/ (GitHub Pages). Everything works except sending straight to Notion; use `Copy for Notion` and paste instead.
- **With a Claude account:** open the app as a claude.ai artifact to send notes straight to Notion.
- Or download `index.html` and open it in a browser.

Notes are stored only in your own browser. Nothing is sent to a server.
