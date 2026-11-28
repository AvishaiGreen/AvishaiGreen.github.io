# Academic website: redesign and move to GitHub Pages

Date: 2026-11-28
Status: approved 2026-11-28
Current site: https://greenavishai.wordpress.com/ (it stays live and unchanged until you approve the switch)

## 1. Goals and ground rules

You want the site cleaned up, redesigned in the "Editorial" look (Design C), and easier to post to. The budget is $0: no paid hosting, plan, or domain. Claude builds the new site at its own address, and nothing on WordPress changes until you approve the new one.

Claude adds no wording of its own. Your text moves over as you wrote it, with only these edits:

- Spelling fixes: Quantitative, empirically, Machine, multilingual, platform, ubiquitous, collaboration, heterogeneous, Netanyahu, research, brilliant, and lowercase "i" to "I".
- Publication author lists use one format (commas throughout, "First Last" after the lead author). Stray quote marks and a stray "1" after "Digital Communication" are removed.
- The "test only hompeage" line on Updates is removed, and so is the bio block that repeats at the top of every inner page.

Awkward or outdated passages get a mark so you can fix them yourself (section 9). Claude doesn't rewrite them.

## 2. Platform

| Piece | Choice | Reason |
|---|---|---|
| Hosting | GitHub Pages | Free and fast, with no ads or banners |
| Site generator | Eleventy (Node.js), deployed by a GitHub Actions workflow | Builds from plain Markdown and data files, and runs on this computer so the site can be tested before it goes online. The workflow can run a step before each build, which the link previews need (section 5). (Changed from Jekyll on 2026-11-28 because Ruby isn't installed here; nothing visible changes.) |
| Address | `<github-username>.github.io` | Free. You can add a custom domain later (about $12 a year) without rebuilding anything |
| Editor | Pages CMS (free, sign in with GitHub) | A form-based editor that saves straight to the site's files |
| Visitor stats | GoatCounter (free, no cookies, no consent banner) | Shows page views, referrers, countries and devices. You create the account |

Claude copies the images WordPress currently serves (your photo and the publication covers) into the new site, so it doesn't depend on the old one.

The layout works on phones. There the homepage becomes a single column (band, then updates, then the side cards) and the menu folds into a menu button.

## 3. Look (Design C, "Editorial")

- A deep green (#18392b) title band with gold (#e9c46a) headings, a warm off-white (#f3f1ea) page background, and white cards.
- Fraunces (a serif) for headings and Inter (a sans-serif) for body text.
- The header has your name on the left and the menu on the right: About, Projects, Publications, Teaching, CV, Updates, Contact. The current page is underlined, and CV opens the PDF.
- The footer has your name and links to Google Scholar, Mail, Twitter, LinkedIn and Bluesky.
- Each inner page opens with a green band holding its title.

## 4. Pages

### Home

The band holds "Welcome!", the homepage bio, your photo, and links to Google Scholar, Mail, Twitter, LinkedIn and Bluesky.

Below it, the Updates column lists the 3 newest updates, one line each (date and title, plus a small square thumbnail when the update has a cover image), each linking to the full post, followed by "All updates →".
The right column has five cards, top to bottom:

- (Added 2026-11-28) The X and LinkedIn cards are capped in height: the tweet is cut at about 220px with a fade, LinkedIn's image is a small square beside the text, and each card ends with "Read post →" beside the profile link. Update thumbnails on the left are 96px squares.
- NYT Crossword Streak. It counts up by itself every day, calculated from a start date you keep in the editor. The start date is October 8, 2023 (confirmed). The count is the number of days since that date, which matches the current site's 1,082 days on September 24, 2026. If the streak breaks, you change the start date.
- 📚 Reading. This loads live from Goodreads' official shelf widget (user 151519050, "currently-reading" shelf), restyled to show the cover, title and author, with a link to the book. Goodreads has dropped its RSS feeds and now puts shelf pages behind a sign-in, so the widget is the only supported route. If it fails to load, the card hides.
- 📺 Watching. A text field in the editor.
- On X. The latest tweet link you pasted into the editor, shown with X's own tweet embed, followed by "@avishaigreen on X →". If X refuses the embed, the card shows the tweet's link instead of an empty box. Claude tested X's automatic timeline and X refused it ("Rate limit exceeded"), so the site doesn't use it.
- On LinkedIn. The latest LinkedIn post link you pasted into the editor, shown as a compact card the same size as the X one: LinkedIn logo, your name, the post date, the first four lines of the post, and its image, all linking to the post. Then "Avishai Green on LinkedIn →". LinkedIn's own embed needs about 500px of width, which is too big for this column, so the site builds the card itself from the post's public preview data (fetched before each build, like the link previews in section 5). If LinkedIn blocks that fetch from GitHub's servers, the card shows just the link; Claude checks this during the build.

### About

The current About text, unchanged apart from the marks in section 9, with your photo beside it.

### Projects

The current Projects text in its three sections: Populism & Truthfulness, "Values" in Social Media, and Hypocrisy Accusations. Paper titles link to the papers. You plan to rewrite this page yourself in the editor.

### Publications

The page is generated from one data file and grouped by year, newest first, with "*Indicates both authors contributed equally" at the top. Each entry has a cover thumbnail, the title, the authors (your name is bolded automatically), venue details, and "Link" and "Download" buttons.

Covers belong to journals, not to papers. You enter a journal's cover once and every paper in that journal uses it.

"Liking Without Borders?" appears once, under 2025, instead of twice. The "Broadcasting the Good Mom" Download button currently points to the New Media & Society file; the new site uses Taylor & Francis's PDF address for that paper (https://www.tandfonline.com/doi/pdf/10.1080/1369118X.2025.2581012), confirmed by the link check. Claude checks every Link and Download address during the build. The current New Media & Society "Download" points to a JCMC address; the new site uses https://journals.sagepub.com/doi/reader/10.1177/14614448241307035 instead (the address you supplied, without its tracking parameters).

### Teaching

A page for courses, edited in Pages CMS like About. It starts with your text: the course title, "Dartmouth College, Spring 2027, Government and QSS", and "Syllabus upcoming". (Added 2026-11-28.)

### Updates (archive)

Every update, newest first, with its full text. Each title links to that update's own page.

### Single update

The date and title sit in the band. Below them come the text, any image, any link preview cards, and "← All updates".

### Contact

One card each for Mail, ORCiD (0000-0003-1493-5088), Google Scholar, Academia.edu, LinkedIn, Twitter (@AvishaiGreen) and Bluesky. Each card shows the service's logo in its brand color: ORCiD #A6CE39, Google Scholar #4285F4, Academia.edu #41454A, LinkedIn #0A66C2, Twitter #1DA1F2 and Bluesky #1185FE. Mail has no brand, so it uses red (#C5221F). The logos are SVG files stored with the site.

## 5. Updates and link previews

Each update is a Markdown file with a title, a date, an optional cover image and the body text.

You can give an update any date, including a past one, and it falls into its place on the timeline. That covers the earlier updates you want to add.

A link on its own line becomes a preview card with the linked page's image, site name, headline and summary, like the Dartmouth card in the mockup. Before each build, a script fetches each link's preview data (its Open Graph tags) and saves it with the site, so the cards don't depend on the other site when someone visits. If a page has no preview data, the site shows a plain link button ("↗ site.com").

The 7 existing updates move over with their original dates.

## 6. Editing (Pages CMS)

You open the editor from one bookmarked link. It has these sections:

| Section | What you can do there |
|---|---|
| Updates | Add, edit or delete updates. Fields: title, date, image, text. Add images with a button or by dragging them in |
| Homepage | Set the crossword start date, Watching, the latest tweet link, and the latest LinkedIn post link |
| Publications | Add or edit papers: title, authors, year, venue, volume/issue/pages, Link address, Download address |
| Journals | Set each journal's name and cover image |
| Pages | Edit the About, Projects, Teaching and Contact text |
| CV | Upload a new PDF. The CV menu link always points to the newest one |

Changes go live about a minute after you save. Claude also writes a one-page how-to with screenshots and keeps it with the site's files.

## 7. Visitor stats

The GoatCounter script runs on every page. You create a free GoatCounter account and site code, and Claude adds the code to the site. You read the stats on the GoatCounter address you choose.

## 8. Content moved over

| From WordPress | To |
|---|---|
| Homepage bio | Home band |
| About, Projects and Contact pages | The matching new pages |
| The 7 posts on Updates | Updates, with original dates |
| Publications (10 distinct entries) | The publications data file |
| Cover images and your photo | The site's images folder |
| CV PDF (October 2026) | The CV file |

## 9. Marks for your own edits

Claude wraps each awkward or outdated passage in a review mark with a short note on what looks off. The marks show in yellow only when you open the site with `?review` at the end of the address, so visitors never see them. When you fix a passage, you delete its mark along with the old wording.

Claude hasn't yet seen how Pages CMS displays these marks in its editor and will check during the build. If they don't stand out there, each one gets a short bracketed note beside it so you can find it while editing.

These passages get a mark:

- About: "doctoral candidate"; "I'm a doctoral researcher in the ERC-funded project…"; "Next year, I will begin a postdoctoral research fellowship at Dartmouth."; and "regular user's … politician's" (the apostrophes).
- Projects: "a lack concern with the Truth"; "Tommaso Trillò and co-write"; "has been carried in conjunction with"; "is our shared preoccupation with hypocrisy is good or bad"; "My study … and my interest … has led me"; "“A Few Hypocrites” a methodological paper" (missing comma); "partisan accusation of hypocrisy"; the Instagram paper's title, which differs from the one on Publications; "currently under review" for the Twitter paper, which was published in 2026; and "As part of my PhD project, I am working on…".
- Updates: the Dartmouth post's opening ("Dartmouth's student newspaper about…" has no verb), and the empty "I have a website!" post (keep it or delete it).
- Publications: the missing year or volume on the ICS Keyword paper and on the New Media & Society, Good Mom, IJCS and Journal of Communication entries.

## 10. Switching over (only after you approve)

1. You review the finished site at its github.io address.
2. Once you approve it, a short notice on the WordPress homepage says the site has moved and gives the new address. Free WordPress.com can't send visitors to the new site automatically.
3. You update your links on Google Scholar, ORCID, your CV and your social profiles.
4. You decide whether the WordPress site stays up or goes private.

## 11. Checks before handover

- Every internal and external link opens a working page.
- Home, a single update, Publications and Contact display correctly on a phone and on a desktop.
- The crossword count matches the expected number for the day.
- The Goodreads card, the tweet embed, the LinkedIn card and the link preview cards load, and each one's fallback works when it's blocked.
- Claude creates a test update in Pages CMS, confirms it appears on the site, then deletes it.
- Review marks appear with `?review` and stay hidden without it.

## 12. Open items

- Your GitHub account and username, which set the address. If you don't have an account, you create one. Claude doesn't create accounts.
- The content of the earlier updates you want to add. You can enter them yourself, or send them to Claude to enter exactly as written.

## 13. Not included

- Rewriting About or Projects. You'll do that in the editor.
- A custom domain.
- Comments or email subscriptions.
- An automatic X feed, which X blocks unless you pay for access.
- An automatic LinkedIn feed. LinkedIn gives no free access to a personal profile's posts. Third-party feed widgets exist, but most are paid or only cover company pages, and they would need your LinkedIn login.
