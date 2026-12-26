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

Everything personal is in `content/site.json`. The easiest way to change it is on the site itself (see "Edit the site live" below), but editing the file by hand works too.

- Media: albums of photos, each photo with its story (what happened, what you built, what you learned), shown in a panel in the corner of Windows Photo Viewer. Folders can hold more folders and text files.
- Music: put a Spotify or YouTube playlist link in `playlistUrl`, and it plays in Media Player's Music tab. The sticky note on the desktop is `desktopNote`.
- First-visit tour: the words and order are in `src/config/tour.ts`. It opens My Projects, the first project with a demo (maximized), Media, `portfolio.txt` and finally the Start menu with Shut down. It greets each visitor once; Getting Started in the Start menu replays it.
- Project briefs: each project's `brief` (what you did, highlights and tech tags) pops up above the tray whenever someone clicks or opens that project.
- Books: three shelves (Read, Currently reading, Queued). Each book opens with what it's about and your take on it. Only attach a PDF you have the right to share, such as a public-domain book or your own notes.
- Resume: save it as `public/resume.pdf` and set `resume.pdfUrl` to `"/resume.pdf"`, or upload it in Site Content.
- YouTube: set `youtubeId` on a content item and it plays inside Media Player.
- Empty links open a Windows error dialog, never a dead page.

Link straight to a window with a hash: `/#resume`, `/#projects`, `/#contact`.

## Edit the site live

Once it's set up, you sign in on the live site and change anything: Media albums, photos and their stories, books and your reviews, the text files, projects, your journey, skills and the rest. Each Save is one commit to `content/site.json` (and `content/media/` for photos) in this repository, and everyone sees it within about ten seconds. No rebuild or redeploy happens: `vercel.json` tells Vercel to skip builds for commits that only change `content/`.

To sign in: Start menu → the arrow next to Shut down → Switch user. A pencil appears by the clock, with Save, Discard, Site Content (every other part of the site) and Sign out. Ctrl+S saves from anywhere.

While developing (`npm run dev`) with none of the settings below, Switch user signs you straight in and saves go to the files on your computer, so you can try it all locally and commit the result.

Setting it up for the live site (once):

1. **A token that can change this repository.** On GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Repository access: "Only select repositories" → this one. Permissions: Contents → Read and write. Copy it into `GITHUB_CONTENT_TOKEN`. These tokens expire (you choose when, up to a year); when it does, saving stops with an error until you make a new one and update it on Vercel.
2. **A sign-in app.** On GitHub: Settings → Developer settings → OAuth Apps → New OAuth App. Homepage URL: your site, e.g. `https://yourname.com`. Authorization callback URL: `https://yourname.com/api/auth/callback`. Copy the Client ID into `GITHUB_CLIENT_ID`, then generate a client secret and copy it into `GITHUB_CLIENT_SECRET`.
3. **The rest.** `GITHUB_REPO` is `your-github-name/Portfolio`, `GITHUB_BRANCH` is `main`, `OWNER_GITHUB_LOGIN` is your GitHub username (only that account can sign in), and `SESSION_SECRET` is at least 32 random characters (`openssl rand -hex 32`).
4. Add all seven on Vercel: Project → Settings → Environment Variables, then redeploy once.

The site never stores the sign-in app's token: it checks who you are and throws it away. Your session is a signed cookie that lasts seven days. Uploads are checked for type and limited to 4 MB; photos are shrunk in your browser before they're sent.

## Deploy on Vercel

Import the repository and accept the defaults. Without the settings above, the site works and shows `content/site.json`, but can't be edited online.

**A custom domain (for example from GoDaddy).** Buy only the domain; the site stays on Vercel, because a GoDaddy shared-hosting plan can't run the server parts this site needs (sending mail, signing in, saving). Then:

1. Vercel: Project → Settings → Domains → add `yourname.com` and `www.yourname.com`. Vercel shows the DNS records it wants.
2. GoDaddy: My Products → your domain → DNS → Manage DNS. Change the `A` record for `@` to the address Vercel shows (at the time of writing `76.76.21.21`), and set a `CNAME` for `www` to the value Vercel shows (such as `cname.vercel-dns.com`). Delete any other `A` record for `@`, including GoDaddy's parked page.
3. Wait for Vercel to show both as valid; it adds HTTPS by itself. This usually takes minutes, sometimes a few hours.
4. Set `siteUrl` in Site Content (Profile) to `https://yourname.com`, and use that address in the GitHub OAuth app's two URLs.

## How it is organised

| Path | What it does |
|---|---|
| `content/site.json` | All words, links, albums and books (`content/media/` holds uploads) |
| `src/lib/content.ts` | The shape and limits of that content; every save is cleaned with it |
| `src/store/useContent.ts` | Live content in the browser, and the owner's unsaved edits |
| `src/lib/server/` and `src/app/api/` | Reading and saving content (GitHub or local files), signing in |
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

To add a demo: put its starting data and rules in `src/lib/demos/`, its screens in a folder under `src/components/apps/browser/demos/`, its address and logins in `src/config/demos.ts`, and its loader in `browser/demos/index.ts`. Then set `demo` on the project in `content/site.json`.

## Contact messages

The Contact window writes to the `email` in `content/site.json` (Site Content → Profile). With a `RESEND_API_KEY` the message goes straight to that inbox, and replying answers the visitor. Without one, Gmail opens in a new tab with the message filled in, under the account the visitor is signed in to. `.env.example` has the steps for the key. The code is in `src/app/api/mail/route.ts` and `src/lib/mail.ts`.

## Games

Chess (3D or flat), FreeCell, Hearts, Backgammon, Checkers, Spades, Mahjong, Minesweeper, Purple Palace, Solitaire, Spider Solitaire and Ping Pong. They load only when someone opens the Games folder or a game. `tests/games.test.ts` checks the rules: no card can be lost, the first Minesweeper click is safe, every Mahjong deal can be cleared, and chess move counts match the published totals.

The pictures in `public/games` are 3D renders made for this site. `scripts/art/README.md` explains how to redraw them.

## Credits and trademarks

This is a fan-made tribute for a personal portfolio. It is not affiliated with or endorsed by Microsoft. Windows, Internet Explorer and their logos, which are redrawn here, are trademarks of the Microsoft group of companies.

The boot chime uses [Windows 7 Startup on Myinstants](https://www.myinstants.com/en/instant/windows-7-startup-76288/) (`public/sounds/windows-7-startup.mp3`). Other sounds are generated by `npm run sounds`. The nature wallpaper photos are public domain or CC0 (see `public/wallpapers/CREDITS.txt`). The court cards are the English pattern set by Dmitry Fomin (Wikimedia Commons) and the Mahjong faces are by FluffyStuff; both are CC0. The interface font is Selawik; the demos also use Inter, Manrope, Plus Jakarta Sans, Orbitron and League Spartan. All are under the SIL Open Font License. Demo icons are from Lucide (ISC).
