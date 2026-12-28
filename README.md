# Personal Site

My personal website. Hand-written HTML and CSS, no frameworks, no build step.

## Pages

- **`index.html`** – Home: cherry blossom tree scene on the left, name, bio and contact links on the right (stacked on phones)
- **`pre-med-to-growth.html`** – Essay: From Pre-Med to Growth and Product Engineering (linked from the bio)

Other writing lives on [Substack](https://substack.com/@johnathanjp7) and is linked from the bio.

## Other files

- **`links.js`** – Opens the bio and contact links on click, so the browser doesn't show the URL in the corner on hover. Used by both pages.
- **`tree.js`** – The 3D cherry blossom tree. It grows when the page loads, spins when dragged, and drops petals (more when it spins fast). The `seed` number decides its shape.
- **`scene.js`** – Brings the home page banner to life: ink reveal, breathing characters, smoke, grass, falling petals, and reactions to the mouse and taps. No libraries.
- **`wallpaper.jpg`** – The banner drawing. `scene.js` uses positions measured on this exact image, so update them if the image changes.
- **`link-preview.jpg`** – The card people see when a page is shared (1200 x 630). It's a still picture, so remake it if the name, job or design changes.
- **`favicon.svg`** – Browser tab icon

## Design

- [Shippori Mincho](https://fonts.google.com/specimen/Shippori+Mincho) throughout, with a small [DM Mono](https://fonts.google.com/specimen/DM+Mono) label on the essay page
- White background with grey text, light mode only
- Black and white banner drawing that moves and fades into the page
- Motion can be paused from the footer, and the site stays still for visitors whose device is set to reduce motion
- Essay page has a thin line at the top that shows reading progress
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
