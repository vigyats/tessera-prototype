# Graffiti 2027: static website

Upload-ready HTML, CSS and JavaScript. No Python, Flask, Node.js, npm, database or build step is needed on your college server.

## Upload

1. Extract `graffiti-2027-static.zip` on your computer.
2. Upload **all the files and folders inside it**, including the hidden `.htaccess` file, into your hosting site's public folder, such as `public_html`, `www`, or `htdocs`. Upload asset files first and `index.html` last so visitors do not receive HTML referring to files that have not been uploaded yet.
3. If the server already has `.htaccess`, merge the supplied cache and redirect rules above its old page-routing rules. Preserve unrelated hosting, security and authentication settings.
4. Open the website URL. The server should serve `index.html` as the default page, so the homepage appears at `https://graffiti.scit.edu/`. The old `/home.html` address redirects to the root. On the first check after replacing an old release, use `https://graffiti.scit.edu/?release=20261017` to request a fresh HTML URL.

You can upload to the domain root or a subfolder, for example `/graffiti/`. All local paths are relative. Preserve the folder names and filename capitalization, especially on Linux hosting.

## Edit

```text
index.html       Page content, logos and dialogs
style.css        Styling and locally bundled font declarations
main.js          Page interactions and reduced-motion preferences
events.html      PR brochure lineup, event cards, and Tessera Arcade
events-games.js  Tessera Match game and browser-local top-five leaderboard
world.js         3D sculpture, motion and question-mark reveal
vendor/three.js  Locally bundled Three.js r170 runtime
images/          Original Graffiti and SCIT logos and favicon
fonts/           Original fonts and their licenses
```

The UI, larger mobile headline, scroll-to-sculpture layout, branding and 3D model are preserved. Clicking the blended question mark still accelerates the rings, shows the theme message for three seconds, then accelerates them again before returning to their natural motion. The event date stays confidential.

A full-screen loading screen uses the official Graffiti logo, a gentle breathing animation and a slim moving accent. It stays visible until the sculpture has rendered and the browser has had a chance to present it. If graphics initialization or the model script fails, the page opens with its fallback. After ten seconds, a Continue to site button lets visitors on very slow connections enter while loading continues. Reduced-motion preferences stop the loader animations.

The browser renders the model; your server only sends ordinary files. The fonts, 3D library and images are included locally, with no required CDN requests. The SCIT link intentionally opens its external website.

You may open `index.html` directly for a local preview in a modern browser. Use the uploaded HTTP/HTTPS website for the final check. A current browser with WebGL2/hardware acceleration displays the full sculpture; a static fallback is available otherwise. Reduced-motion preferences are respected.

The server should serve `.html` as `text/html`, `.css` as `text/css`, `.js` as `text/javascript` or `application/javascript`, `.png` as `image/png`, and `.woff2` as `font/woff2`. The page needs no application runtime. The Apache rules below provide caching and legacy-page redirects.

## Safari cache and future updates

The published HTML uses content-versioned asset filenames, for example `style.<hash>.css`. This prevents an older cached `style.css` from being mixed with a newly uploaded page. The source files above stay readable and editable. For a future update, edit those source files, then run `node prepare-release.cjs` **on your own computer** before uploading. The helper has no npm dependencies. It regenerates the versioned copies and updates `index.html`; the server still needs no Node.js or Python. If editing without Node, edit the linked release asset and give it a new filename in `index.html` before uploading.

Apache's `.htaccess` settings make HTML revalidate and allow versioned assets to cache safely. The current live server was observed serving CSS with the correct `text/css` type but no explicit cache policy. A stale regular-tab stylesheet is consistent with the reported Safari/private-tab difference; that device's exact cached response cannot be inspected from this workspace.

## Old Google search links

The included `.htaccess` sends old page URLs to `https://graffiti.scit.edu/` with HTTP **301** redirects. Both extensionless routes (`/event`, `/team`) and old filenames (`/event.html`, `/team.html`, `/gallery.html`, `/partners.html`) are covered, even if old HTML files remain on the server. Asset requests, `robots.txt` and `sitemap.xml` are excluded; missing assets remain 404 rather than receiving HTML.

These redirects are configured for the actual Graffiti domain. Change the destination and canonical/sitemap URLs if deploying to another site. Local file preview and subfolder asset loading still work, but this Apache rule intentionally sends former page routes to the production homepage.

The server administrator must allow `.htaccess` FileInfo overrides and enable `mod_rewrite` and `mod_headers`. If old links still redirect to `/event` instead of the homepage, an older rule is running first: put the supplied rules before it, or have the administrator apply them in the virtual host. The files are prepared locally; they do not change the live server until uploaded. Once previously hidden pages return, revise the catch-all redirect before publishing them.

The canonical URL and sitemap include only the current homepage. Search-result links and sitelinks are controlled by Google's recrawling; the server redirect handles visitors immediately after deployment.

Original logos: https://graffiti.scit.edu/ and its linked assets repository. Three.js is supplied under its MIT license in `vendor/THREE-LICENSE.txt`. Manrope, Permanent Marker and Space Mono font licenses are included in `fonts/`. The 3D library is the same revision as the Flask version, repackaged as a classic script; the sculpture retains the same design and adds readiness signals for the logo loading screen.
