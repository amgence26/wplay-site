# wplay-site

The public pages for WristPlay: the support page (`index.html`) and the privacy policy
(`privacy.html`). App Store Connect needs a public HTTPS URL for both, and the app itself
has no server, so these are static pages.

## Publishing

1. Create a public repository named `wplay-site` under the account that owns WristPlay.
2. Push this folder to `main`.
3. In the repository, Settings → Pages → Source: Deploy from a branch, branch `main`,
   folder `/ (root)`. The site is then at `https://<account>.github.io/wplay-site/`.

## Before publishing

Replace `replace-this-with-your-email@example.com` in both pages with a real address, and
check the app's name in the copy: the policy and the landing page name the app, so they
have to match whatever name is used in the App Store listing.
