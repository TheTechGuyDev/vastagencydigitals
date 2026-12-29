# Vast Agency Digitals website

Static website for vastagencydigitals.com.ng. No WordPress and no database.

- `content/content.json`: all text, page sections, projects, prices and contact details
- `static/`: images, fonts, styles, scripts and the contact form handler
- `render.mjs`: turns the content into pages. The build and the admin preview both use it
- `build.mjs`: writes the finished site into `dist/`
- `static/admin/`: the admin at vastagencydigitals.com.ng/admin

## Build

    node build.mjs

Every push to `main` updates the live site and the GitHub Pages copy. The upload removes pages that were deleted from the content. Anything else on the server that is not part of the site, such as a subdomain folder, is left alone (`.github/protect.mjs`).

hosting.vastagencydigitals.com.ng loads its logo, icon and one picture from `static/wp-content/`. Keep those files at the same addresses.

## Contact form

The host has PHP `mail()` switched off, so the form sends through the mailbox `website@vastagencydigitals.com.ng`. Messages go to the address in the `CONTACT_TO` repository secret, and `SMTP_PASSWORD` holds the mailbox password. The deploy writes them into `config.php` on the server. Never commit `config.php`.

## Admin

`/admin` edits everything on the site and shows a live preview. Publishing makes one commit in this repository, which then deploys. Three repository secrets switch it on:

- `CONTENT_TOKEN`: a fine-grained GitHub token for this repository only, with Contents set to Read and write
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the first login. After the first sign-in, people and passwords are managed in the admin

Logins are stored on the server in `vad-admin-data`, next to `public_html` and outside the web folder. If everyone is locked out, delete `users.json` there and the first login works again.
