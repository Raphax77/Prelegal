# Prelegal frontend

A client-side Mutual NDA prototype built with Next.js. The form updates a live illustrative document preview; users can print the preview and choose **Save as PDF** in their browser.

## Run locally

Use Node.js 20.9 or newer and npm:

```bash
npm install
npm run dev
```

Open the local address shown by Next.js. Run `npm run typecheck` and `npm run build` to validate the app.

## Privacy and document scope

The entered values are held in page memory. This app does not send them to an API or write them to browser storage. Browser back/forward cache may restore a page from memory, so navigating away does not guarantee the draft is erased; close the tab when finished. The PDF is created through the browser's print dialog and is saved only if the user chooses a local destination.

The NDA wording is an illustrative sample, not legal advice or a determination of legal sufficiency. Have qualified legal counsel review and adapt it for the parties and jurisdiction before signing or use.
