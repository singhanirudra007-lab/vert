# Vert

Vert is a browser-based file converter for documents, slide decks, PDFs and images. Drop a file into the hero, choose an output, then convert and download it. File processing happens on the device.

![Vert landing page with a blue pixel-wave backdrop, animated headline and file converter](docs/hero.png)

## Run the included website

The ready-to-serve site is in `dist/`. From the root of this repository, run the following command with Python 3 installed.

```sh
python -m http.server 5173 --directory dist
```

Open **http://localhost:5173/** in a modern desktop browser. Use a local HTTP server so the JavaScript modules, PDF worker and service worker load correctly. The same site also works on a static HTTPS host.

## What you can convert

| Input | Available results | Behavior |
| --- | --- | --- |
| Word and text documents (.doc, .docx, .odt) | PDF, PNG, JPEG | The office engine renders the document to PDF first. |
| Presentations (.ppt, .pptx, .odp) | PDF, PNG, JPEG | Export the deck or render each slide as an image. |
| PDF | Word (.docx), PNG, JPEG | The main converter defaults to Word. Multi-page image exports download as a ZIP. |
| PNG, JPEG, WebP | PDF, PNG or JPEG | Supported choices depend on the input. JPEG exports flatten transparency onto white. |
| PNG, JPEG, WebP | 2× or 4× PNG | The dimensions grow along both axes. The before-and-after slider compares the source with the actual downloadable result. |

**PDF to Word.** Text-based pages are rebuilt as editable paragraphs in a DOCX. Pages without extractable text are rendered as images. Scanned pages therefore retain their appearance. Complex columns, mixed graphics and original typography may change during extraction.

**Image upscaling.** Vert detects repeated flat colors for pixel-art interpolation and sharpens local edges in other images before resizing. The detail view opens at the output image’s intrinsic width. Drag right to reveal the original and left to reveal the result. The range control also supports keyboard input. The converter caps output at 80 megapixels.

## Develop and build

Use Node.js 22 or later and npm. From the repository root:

```sh
npm ci
npm run build
python -m http.server 5173 --directory dist
```

The build checks TypeScript, bundles the React entry point with esbuild and compiles Tailwind CSS. It generates **dist/hero.js** and **dist/hero.css**. Edit their source files and rebuild when changing the React hero. The HTML, converter modules and main stylesheet are maintained directly in **dist/**. Keep that directory in Git.

| Path | What to edit |
| --- | --- |
| `hero.tsx` | React mounts for the navbar, text slider and blue wave |
| `components/`, `components/ui/` | Interactive components and shader wrapper |
| `styles/globals.css`, `lib/utils.ts`, `components.json` | Tailwind input, class utilities and shadcn configuration |
| `dist/index.html`, `dist/services.html`, `dist/style.css` | Landing page, services page, layout and responsive styles |
| `dist/app.js` | File selection, validation, format choices, progress, comparison and downloads |
| `dist/pdf-word.mjs`, `dist/office.js`, `dist/upscale.js` | DOCX creation, office-engine loading and image enhancement |
| `dist/sw.js`, `dist/_headers` | Office asset caching and cross-origin isolation |
| `dist/lib/` | Bundled PDF.js worker, jsPDF, JSZip, office loader and fonts |
| `dist/motion.js`, `dist/walkthrough.mp4` | Page motion and the How it works demonstration |
| `docs/hero.png` | Hero screenshot displayed in this README |

## Upload to GitHub

Extract the ZIP, then open a terminal **inside the vert folder**. Create an empty repository in your GitHub account and copy its HTTPS or SSH URL. Run the commands below, replacing the example remote URL with yours.

```sh
git init -b main
git add .
git commit -m "Add Vert file converter"
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git push -u origin main
```

The README and its image use a relative path, so GitHub displays the screenshot automatically. If using GitHub’s browser upload, upload the extracted contents with their folder structure intact.

## Deploy

Set the **publish directory** to `dist`. For a Git-connected static host, use `npm ci && npm run build` as the build command. A host that accepts prebuilt files can serve the contents of `dist/` directly.

Use HTTPS in production. Office conversions use a worker and shared memory. On hosts supporting a Netlify-style headers file, the bundled `dist/_headers` supplies the settings below. On other hosts, configure these response headers through the hosting platform.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

The service worker also applies isolation headers to eligible same-origin responses once it controls the tab. Open the site in its own tab when testing office conversion. Uploading the source to GitHub and deploying a running website are separate steps.

## Runtime downloads and local processing

PDF.js, jsPDF, JSZip and the interface assets ship with the project. On the first office-document or presentation conversion, Vert fetches the pinned **@matbee/libreoffice-converter 2.7.2** archive from the npm registry (approximately 76 MB). The browser extracts and caches the office runtime locally. This requires connectivity and available browser storage. Clearing site data removes the cached runtime. The downloaded engine processes document bytes on the device.

## Check a deployment

1. Drop a PNG, wait for the success message, select PDF and open the download.
2. Upload a two-page text PDF. Convert to Word and open the DOCX to check the text. Select PNG on the same input to check the multi-page ZIP.
3. Choose 2× or 4× for an image. Move the comparison slider to each end and check the dimensions of the downloaded PNG.
4. Convert a DOCX or PPTX to PDF in a standalone tab. On first use, allow the engine download to finish. If initialization fails, check the browser network panel for the npm archive and verify that `window.crossOriginIsolated` is true.
5. Resize to a phone width and check the file picker, converter controls and centered walkthrough.

## Credits

The tool-card landscape uses a resized and cropped photograph by Anna.Massini under CC BY-SA 4.0. The site includes its attribution. [Original photograph](https://commons.wikimedia.org/wiki/File:Crete_senesi_-_Asciano_(Siena).jpg) · [License](https://creativecommons.org/licenses/by-sa/4.0/)

Vert uses React, TypeScript, Tailwind CSS, Paper Design Shaders, Glin UI, PDF.js, jsPDF, JSZip and the LibreOffice-based browser converter. Third-party components and assets retain their respective licenses.
