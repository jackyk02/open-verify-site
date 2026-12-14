# OpenVerify website

A static site: the home page (`index.html`), the blog (`blog/`), `styles.css`,
`main.js` and `assets/`. No build step.

```bash
python -m http.server 8000 --directory website    # then open http://localhost:8000
```

The live site is https://open-verify.com, served by GitHub Pages from the
public repo `jackyk02/open-verify-site` (branch `main`, root). Every push to
that branch redeploys the site in a minute or two. To publish this folder,
run `scripts/publish-site.sh "What changed"` from the open-verify repo: it
mirrors `website/` into that repo and pushes. Keep `CNAME` (the domain) and
`.nojekyll` (so Pages serves files starting with `_`) in this folder.

## What to edit

| To change | Edit |
|---|---|
| Copy and section order | `index.html` |
| Colours, type, spacing | the token block at the top of `styles.css` (light and dark values). The brand colour is deep teal, `--brand: #11454A`, on warm paper, `--paper: #F3F0E9`, with slate greys for text; the two chart colours are a light-to-dark ramp of the teal. The mark images are recoloured with `scripts/recolor_mark.py` |
| Install lines and code samples | the hero and the "Get started" section of `index.html` |
| The company logos under the hero | the `<ul class="logo-grid">` list in `index.html` (one `--logo` file, aspect ratio and height each) and the files in `assets/logos/` |
| Trending ranks | the `<dl class="proof">` block in `index.html` |
| "Latest Blog Posts" on the home page | nothing: it shows the newest three entries of `blog/posts.json` (the card in `index.html` is only the fallback without JavaScript). An optional `"blurb"` on an entry adds one line under the card's title (in place of the "Title: subtitle" subtitle), and an optional `"card_title"` replaces the title on this card only |
| NVIDIA chart numbers | the `NVIDIA` array in `main.js` (the table view is built from the same array) |
| Scaling chart (granularity, repetition, decomposition) | the `SCALING` array in `main.js`; the numbers are Figure 4 of the paper |
| Discord and X links | the `SOCIAL` object in `main.js`: one place, every page follows. **Both addresses are tentative.** |
| "More published results" | the table in `index.html` |

The site presents two separate packages, each with its own API: LLM-as-a-Verifier
for zero-shot verification (`pip install llm-verifier`, `llm_verifier.select`) and
CLM for fine-tuning (`pip install contrastive-lm`, `clm.finetune`). The
`clm.finetune` call shown on the site needs a CLM release that includes it.

**Company logos** (`assets/logos/`) are trademarks of their owners, shown in one
grey through a CSS mask. Sources: Google, Genentech, Stanford, UC Berkeley and
Databricks from Wikimedia Commons (Databricks rearranged into one line),
Thinking Machines from Wikimedia Commons (`Thinking Machines Lab logo.jpg`,
converted to a transparent mask), Lambda from lambda.ai, NVIDIA as in
`blog/logos/`. Showing a company's logo implies they use OpenVerify: get each
company's OK before the site goes public.

`assets/emoji-rocket.svg` is the 🚀 emoji from [Twemoji](https://github.com/jdecked/twemoji)
(© Twitter, Inc. and other contributors, CC BY 4.0), recoloured to the site's
blues, used on the Hugging Face Trending stat. Keep that credit if you keep the image.

GitHub stars and forks are fetched live from the GitHub API for the two
repositories in the header, cached for an hour in the browser, and summed for
the totals. The `data-stars` / `data-forks` attributes in `index.html` are the
values shown when the API is unreachable; refresh them now and then.

## Blog

`blog/` lists posts from `blog/posts.json`. Publishing a post means adding one
entry to that file; the page sorts by date, newest first.

**A post published somewhere else** (a partner's write-up, a release page) is a
link:

```json
{
  "title": "NVIDIA Nemotron 3.5 Super and Lightning",
  "date": "2026-10-14",
  "source": "NVIDIA Research",
  "url": "https://research.nvidia.com/labs/nemotron/Nemotron-3.5-Super-and-Lightning/",
  "logo": "logos/nvidia.svg",
  "logo_alt": "NVIDIA",
  "summary": "One or two sentences on why it matters here."
}
```

`logo` is optional, for any entry: put the file in `blog/logos/` and it is
shown beside the date, on a white tile so its colours hold in both themes.
`blog/logos/nvidia.svg` is NVIDIA's logo as published on Wikimedia Commons
(`File:NVIDIA_logo.svg`). It is a trademark of NVIDIA Corporation, used here
to identify NVIDIA's own post; check NVIDIA's brand guidelines before launch.

**A post hosted here** is a Markdown file plus an entry that names it:

1. Copy `blog/posts/_template.md` to `blog/posts/<slug>.md` and write the post.
   Start with the first paragraph; the title comes from the entry.
2. Add the entry:

   ```json
   {
     "slug": "<slug>",
     "title": "The title",
     "date": "2026-12-01",
     "author": "Who wrote it",
     "summary": "One or two sentences shown on the blog page and under the title."
   }
   ```

The post is then at `blog/post.html?p=<slug>`. Add `"draft": true` to keep an
entry off the blog page while still being able to open it by that address;
the template itself is listed that way, so `blog/post.html?p=_template` shows
how a post renders. Images go in `blog/posts/<slug>/` and are referenced as
`posts/<slug>/figure.png`.

Posts are rendered in the browser with [marked](https://github.com/markedjs/marked),
loaded from cdnjs at a pinned version.

The header and footer are repeated in `index.html`, `blog/index.html` and
`blog/post.html`. When you change one, change all three.

