# ResEt AI homepage

The SIA homepage is a static site. All deployable HTML, CSS, JavaScript, fonts and artwork are in `dist/`. No dependency installation, build step or API keys are required.

## Cloudflare Pages

In [Workers & Pages](https://dash.cloudflare.com/), create a Pages application and import the GitHub repository `baibhavparida/reset-ai`.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | `exit 0` |
| Build output directory | `dist` |
| Root directory | Leave blank |

Test the generated Pages URL before connecting a custom domain. This repository contains only the homepage. The research, ScienceBench, insights, contact, terms and lab pages remain at their existing URLs. Preserve those routes if moving the main domain.

[Cloudflare static HTML guide](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)

## Local preview

From the repository root, run the following command and open [the local preview](http://127.0.0.1:5297/).

```sh
python3 -m http.server 5297 --bind 127.0.0.1 --directory dist
```

## Editing the page

- `dist/index.html` contains the page copy, links and [ScienceBench example](https://reset-ai.com/sciencebench/).
- `dist/site.css` defines the brand colors, typography and responsive layouts.
- `dist/field.js` renders three interactive particle shapes and handles automatic transitions, pause and reduced motion.
- `dist/site.js` handles the application scenarios, walkthrough and contact dialog. The interactive charts use fixed illustrative data. Contact opens a draft in the visitor’s email app.
- `dist/assets/` contains the brand artwork and the Manrope font with its [license](dist/assets/OFL.txt).
