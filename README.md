# Windows 7 desktop portfolio

A portfolio that behaves like a Windows 7 (Aero Glass) desktop. Next.js App Router, strict TypeScript, Tailwind CSS, Zustand, react-rnd, Framer Motion and three.js (for the chess board).

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # lint, types and tests
npm run build    # production build
```

## Make it yours

Everything personal is in `src/config/portfolio.data.ts`. Replace anything in `[brackets]`.

- Photos and screenshots: put them in `public/` and reference them as `"/me.jpg"`.
- Music: put a Spotify or YouTube playlist link in `playlistUrl`, and it plays in Media Player's Music tab. The sticky note on the desktop is `desktopNote`.
- First-visit tour: the words and order are in `src/config/tour.ts`. It opens My Projects, the first project with a demo (maximized), Media, `portfolio.txt` and finally the Start menu with Shut down. It greets each visitor once; Getting Started in the Start menu replays it.
- Project briefs: each project's `brief` (what you did, highlights and tech tags) pops up above the tray whenever someone clicks or opens that project.
- Photos of me: put them in `public/photos/` and list them in `photosOfMe`. "Me" in the Media folder opens them in Windows Photo Viewer.
- Books: edit `public/books/books.json` on GitHub (the pencil icon on the file, or the GitHub app on your phone). Each shelf (`read`, `reading`, `queued`) is a list of books with a `title` and, optionally, `author`, `note`, `cover`, `file` and `link`. The Books folder reads this file straight from GitHub, so every visitor sees your change within about five minutes, with no rebuild. Covers and PDFs go in `public/books/` and are written as `"books/name.pdf"`. Only add a PDF you have the right to share, such as a public-domain book or your own notes.
- Resume: save it as `public/resume.pdf` and set `resume.pdfUrl` to `"/resume.pdf"`.
- YouTube: set `youtubeId` on a content item and it plays inside Media Player.
- Empty links open a Windows error dialog, never a dead page.

Link straight to a window with a hash: `/#resume`, `/#projects`, `/#contact`.

## Deploy on Vercel

Import the repository and accept the defaults. No environment variables are needed. With a custom domain, set `siteUrl` in `portfolio.data.ts` so link previews point to it.

## How it is organised

| Path | What it does |
|---|---|
| `src/config/portfolio.data.ts` | All words and links |
| `src/config/apps.registry.ts` | Each app's component, icon, title and size |
| `src/store/useWindowStore.ts` | Open windows, focus, stacking, position |
| `src/store/useSystemStore.ts` | Boot phase, theme, sound, screen size |
| `src/lib/geometry.ts` | Window maths, each rule with its guarantee |
| `src/lib/soundManager.ts` | HTML5 Audio singleton |
| `src/components/os/` | The shell: boot, desktop, window frame, taskbar, menus |
| `src/components/apps/` | What is inside each window |
| `src/lib/browser.ts` | Address and history rules of the desktop browser |
| `src/lib/demos/` | Invented data and rules of each project demo |
| `src/components/apps/browser/demos/` | The demo screens |
| `src/lib/games/` | The rules of every game, with no UI in them |
| `src/components/apps/games/` | The game windows |
| `src/config/themes.ts` | Wallpapers and window colours |

To add an app: create a component in `components/apps/` with a default export, then add its id, loader and entry in `apps.registry.ts`. A crash in an app is caught by `WindowErrorBoundary` and stays in its own window.

To add a wallpaper: save `name.jpg` (about 1920 pixels wide) in `public/wallpapers/` and a 320 pixel copy in `public/wallpapers/thumbs/`, then list it in `themes.ts`.

## The browser and the project demos

Project links open in the desktop's own browser. A button beside the address opens the real site on the visitor's device. `/#browser` links straight to it.

| What you open | What you see |
|---|---|
| Nerve, Nerve Signal, Curo, Finclusion | A working demo with its own login |
| NextGoa, ThriveX | The real site, in a frame |
| GitHub, LinkedIn, Google Play and others that refuse frames | A short notice with the "Open on my device" button |

The home page shows a quote on a photo, chosen at random each time the page loads, above the projects. The bar of favorites holds only the projects too. Quotes are in `src/config/quotes.ts`.

Anything typed that is not an address is searched for with Lookabout, a made-up search engine with real results from Wikipedia, Wikimedia Commons and [Mwmbl](https://mwmbl.org), a non-profit web index. None of them needs a key. The visitor's browser asks them directly, and the results page says so. Matches from this portfolio come first. Wikipedia pages open in the window; other sites open in a new tab, because many refuse frames, and "Old copy" opens the Internet Archive's copy nearest to 2012, which can take half a minute. The code is `src/lib/search.ts`, checked by `tests/search.test.ts`.

The demos copy the real apps' screens, menus, tabs and wording, but have no link to them, and every person and number in them is invented. Anything the real app would send out (an email, a payment, a call) only shows a message saying so. Changes a visitor makes stay in the page's memory until it is refreshed.

| Demo | Logins (password `demo1234`) |
|---|---|
| Nerve | Super Admin `superadmin@nerve.demo`, Brand User `brand@nerve.demo`, Media Admin `admin@nerve.demo`, Content Lead `content@nerve.demo`, Outreach Manager `outreach@nerve.demo`, Branding Admin `branding@nerve.demo`, Branding Member `brander@nerve.demo`, Brand Operations `brandops@nerve.demo`, Design Admin `design@nerve.demo`, Designer `designer@nerve.demo`, Content Head `contenthead@nerve.demo`, Content Writer `writer@nerve.demo` |
| Nerve Signal | `seo@nervesignal.demo` opens the SEO workspace, `cx@nervesignal.demo` opens CX as manager, `superadmin@nervesignal.demo` opens CX as Super Admin |
| Curo | `rider@curo.demo`, `driver@curo.demo`, `admin@curo.demo` |
| Finclusion | `user@finclusion.demo` |

The logins are in `src/config/demos.ts`, which visitors can read, so never put a real password there.

To add a demo: put its starting data and rules in `src/lib/demos/`, its screens in a folder under `src/components/apps/browser/demos/`, its address and logins in `src/config/demos.ts`, and its loader in `browser/demos/index.ts`. Then set `demo` on the project in `portfolio.data.ts`.

## Contact messages

The Contact window writes to the `email` in `portfolio.data.ts`. With a `RESEND_API_KEY` the message goes straight to that inbox, and replying answers the visitor. Without one, Gmail opens in a new tab with the message filled in, under the account the visitor is signed in to. `.env.example` has the steps for the key. The code is in `src/app/api/mail/route.ts` and `src/lib/mail.ts`.

## Games

Chess (3D or flat), FreeCell, Hearts, Backgammon, Checkers, Spades, Mahjong, Minesweeper, Purple Palace, Solitaire, Spider Solitaire and Ping Pong. They load only when someone opens the Games folder or a game. `tests/games.test.ts` checks the rules: no card can be lost, the first Minesweeper click is safe, every Mahjong deal can be cleared, and chess move counts match the published totals.

The pictures in `public/games` are 3D renders made for this site. `scripts/art/README.md` explains how to redraw them.

## Credits and trademarks

This is a fan-made tribute for a personal portfolio. It is not affiliated with or endorsed by Microsoft. Windows, Internet Explorer and their logos, which are redrawn here, are trademarks of the Microsoft group of companies.

The boot chime uses [Windows 7 Startup on Myinstants](https://www.myinstants.com/en/instant/windows-7-startup-76288/) (`public/sounds/windows-7-startup.mp3`). Other sounds are generated by `npm run sounds`. The nature wallpaper photos are public domain or CC0 (see `public/wallpapers/CREDITS.txt`). The court cards are the English pattern set by Dmitry Fomin (Wikimedia Commons) and the Mahjong faces are by FluffyStuff; both are CC0. The interface font is Selawik; the demos also use Inter, Manrope, Plus Jakarta Sans, Orbitron and League Spartan. All are under the SIL Open Font License. Demo icons are from Lucide (ISC).
