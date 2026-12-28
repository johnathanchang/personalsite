# Personal Site

My personal website. Hand-written HTML and CSS, no frameworks, no build step.

## Pages

- **`index.html`** – Home: banner, short bio, Writing section, and contact links
- **`pre-med-to-growth.html`** – Essay: From Pre-Med to Growth and Product Engineering (linked from the Writing section)

Other writing lives on [Substack](https://substack.com/@johnathanjp7) and is linked from the Writing section.

## Other files

- **`links.js`** – Opens the Writing and contact links on click, so the browser doesn't show the URL in the corner on hover. Used by both pages.
- **`wallpaper.jpg`** – Home page banner
- **`favicon.svg`** – Browser tab icon

## Design

- [Shippori Mincho](https://fonts.google.com/specimen/Shippori+Mincho) throughout, with a small [DM Mono](https://fonts.google.com/specimen/DM+Mono) label on the essay page
- White background with grey text, light mode only
- Black and white banner drawing that fades into the page
- Bio and Writing entries slide slightly to the right on hover
- Styles live in a `<style>` block in each page

## Running locally

No dependencies. Serve the folder with any static server:

```sh
python3 -m http.server 8743
```

Then open [http://localhost:8743](http://localhost:8743).

## Deployment

Deployed on [Vercel](https://vercel.com). Pushes to `main` deploy automatically.

> Note: Vercel's build runs on Linux, so image filename case matters. Reference image files with their exact casing.
