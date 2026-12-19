# wplay-site

The public pages for WristPlay, an Apple Watch game hub. They are published with GitHub
Pages from the `main` branch:

- <https://amgence26.github.io/wplay-site/> — the support and overview page
- <https://amgence26.github.io/wplay-site/privacy.html> — the privacy policy

App Store Connect needs a public URL for the privacy policy and for the support page, and
the app itself has no server, so these are two static pages. The contact address on both
of them is amgence@gmail.com.

## Publishing a change

Pages deploy from the `main` branch, root folder. To publish:

1. Edit `index.html` or `privacy.html` and commit.
2. `git push origin main`
3. GitHub Pages rebuilds the site, usually within a minute.

## Files

- `index.html` — the support page: what the app is, how to reach support.
- `privacy.html` — the privacy policy: the app collects no data and makes no network
  requests.
