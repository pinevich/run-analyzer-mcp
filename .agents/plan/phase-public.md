# Public onboarding and distribution

- [x] Reserve illustration widths before SVGs load. Flex shrinking changed text wrapping on cold visits. Reduce the row gap through 330px so the English progress title fits while Figtree decodes. Compare feature text before and after image decode in all languages at 320, 390 and 1440px.

- [x] Keep the sign-in step focused on the Cloudflare email from step 2. Leave tool verification in the detailed Cloudflare guide.

- [x] Let expanded manual instructions follow their content height. Reserving the full Cloud walkthrough left up to 556px of empty space below Local on phones. Keep collapsed setup stable.

- [x] Approved after local review: replace the short OAuth instruction with the ChatGPT Plugins menu path, example Worker URL, registration fields, Cloudflare settings and sign-in before adding the Garmin key. Check all three languages at phone and desktop widths without connecting an account.

- [x] Limit automatic Website builds to changes under `site/`, the Pages workflow or `.nvmrc` so unrelated PRs skip the build. Validate on PRs and publish from `main` only.

- [x] Point the npm Homepage link to the [setup website](https://pinevich.github.io/run-analyzer-mcp/) so users can find the guided setup. Keep the source repository link separate.

- [x] Local typography review: use inherited Astryx text for links inside Cloud steps and FAQ answers. The anchor measured 16px while its inner text was 14px on desktop. Compare actual link text size and line height with the surrounding prose, including prompt URLs.

- [x] Local footer review: pair each link with an action label and a small icon from the neutral theme’s Lucide library. Keep the existing destinations, including private vulnerability reporting. Check narrow screens and keyboard focus in each language.

- [x] Explain GPS privacy through pace per kilometre, leaving the command flag in the setup documentation. End with what happens to any coordinates in the file: Run Analyzer excludes them from the results sent to the assistant.

- [x] Local FAQ review: keep five questions about Run Analyzer and remove the unrelated website collection question. Keep `#privacy` links working. Use native disclosures with Astryx text, icons and dividers to support keyboard access without hydrating another island. Check narrow layouts, expanded links and key removal instructions.

- [x] Local iteration: bring the step controls closer to their labels on desktop. Use a short prompt title, separate instructions, commands and links, and keep a copy action at the bottom of the preview. Compare clipboard text from both actions in each language.

- [x] Simplify the local preview header. Remove the read-only/open-source line in all languages and hide the two section links through 720px. Keep the language selector in the header flow and the setup and privacy sections reachable.

- [x] Local preview: remove the entrance animation so all three illustrations appear in place on load and reload. Keep hover and keyboard focus motion when reduced motion is off.

- [x] Approved after local review on `preview/guided-setup`: replace competing AI and manual columns with three numbered steps. Select hosting and assistant, then copy the tailored prompt or expand manual setup. For Cloud the assistant guides setup of ChatGPT. Check both modes, all three clients and narrow labels.

- [x] Stabilize reloads. With delayed fonts, `font-display: optional` let English and Russian use different fonts across visits even with zero CLS. Bundle the four Latin Figtree weights in CSS and remove the partial preload. This adds about 46 KiB to shared compressed CSS, including on Armenian pages. Compare text rectangles on first load and two reloads at 320, 390, 768 and 1440px. All matched in the production build.

- [x] Remove the shaded hover background on all three feature rows to keep the page background uniform. Retain illustration motion and keyboard focus outlines. Verify each row in all languages.

- [x] Check individual inline links as well as full list items. The previous paragraph check missed periods on short linked instructions. Simplify the setup hints, cloud steps, Armenian introduction and footer while keeping privacy and prompt paragraphs intact.

- [x] Simplify punctuation in all three languages. Remove final periods from standalone sentences and check complete rendered steps so inline links do not split multi-sentence instructions.

- [x] Stabilize setup on `feat/stable-interactions`. Switching modes moved Privacy up to 123px and opening a prompt moved it up to 870px. Size the grid to both modes and all client commands, show prompts in the demo dialog or sheet, and prevent late font swaps. Use larger Astryx text for primary reading, subtle hover and focus motion, and copy confirmation. Compare load CLS and post-click positions separately across languages, including narrow touch screens.

- [x] Review Armenian page copy and prompts on `feat/armenian-copy`. Use informal singular verbs and shorter sentences. [Armenian running copy](https://www.vhm.am/hy) uses տեմպ; [HUVA](https://huva.io/hy/guides/ai-literacy-7-steps-to-doing-real-work) uses պրոմպտ. Check commands, privacy details, demos and mobile labels. Native-speaker review remains open.

- [x] Add Claude Code to manual setup and AI instructions. Name the selected app in the restart step. Remove the extra links row and link each cloud step directly to its instructions. Verify all three clients, prompts and guide anchors.

- [x] Replace the prerequisites column with manual setup so runners can connect without leaving the page. Keep AI setup first. Show three copyable commands for the selected local app or a short Cloudflare checklist. Collapse manual setup through 720px. Check clipboard fallback, app switching and both modes at 320, 390 and 1440px.

- [x] Use the renamed `pinevich.github.io` origin for Pages and setup links because the old site returns 404. Share the Worker guide URL with the copied cloud prompt.

- [x] Use an Astryx bottom sheet for the demos on screens up to 720px so the controls are within thumb reach. Keep centered dialogs on larger screens. Test swipe, close button, focus and scroll position.
  Align the three chevrons using a fixed-width slot. Styling the inner SVG left a 57px difference in English at 1440px because the icon wrapper still followed the text. Compare arrow positions in every translation.

- [x] Offer Local and Cloud setup with separate requirements, guides and copyable prompts. Cloud means a personal Worker with owner-only Access. Bring examples back inside the three feature dialogs so the main page stays short. Check four fictional weeks, keyboard dismissal, focus return and clipboard fallback in every language.

- [x] Simplify the website and README so runners can find setup quickly. Remove the demo, questions and sample labels from every language and the social preview. Keep three illustrated capabilities, the setup prompt and manual instructions. Move calculation details to [Running metrics](../../METRICS.md). Check all three routes, clipboard fallback and mobile navigation.

The owner requested a clean install, public repository improvements, automated releases, directory listings and feedback collection. No user credentials, production reads or paid services.

- [x] Update repository links, Pages, catalog, workflow guard and MCP namespace after the GitHub account rename. Keep the npm package name unchanged. Check all three built languages and the packed metadata.
- [x] Verified npm OIDC publication for `pinevich/run-analyzer-mcp` and the new `io.github.pinevich/run-analyzer-mcp` listing. [Release 0.2.2](https://github.com/pinevich/run-analyzer-mcp/actions/runs/53186294780) passed all four jobs. Use it in the Linux onboarding check.
- [x] [Clean Ubuntu onboarding](https://github.com/pinevich/run-analyzer-mcp/actions/runs/53169001518/job/164646560118) passed with npm 0.1.0, interactive setup and verification, Secret Service, Codex, a synthetic 10 km result through the registered command and logout. No live Garmin requests.
  Codex requires a custom `CODEX_HOME` to exist. Create a private directory before registration to isolate the test.
- [x] GitHub was already public. Added topics, description, npm homepage, badges, examples and a [contribution guide](../../CONTRIBUTING.md). Enabled private security reports.
- [x] Configured npm trust for `release.yml` in the main-only `npm-release` environment. [Release workflow](../../RELEASING.md) checks the archive, publishes via OIDC, verifies the public bytes and generates the tag and release. Tagged 0.1.0 at `01c403c`.
- [x] Use GitHub Releases for history. Runner-only edits left 0.2.0 marked unreleased on `main`. Cover automatic and manual notes from commit subjects and breaking version bumps in synthetic Git tests.
- [x] Automate npm releases for package changes on `main` because merges previously required manual dispatch. Derive versions from tags and stamp the checked archive and registry manifest together. Node 24 passed 117 tests, actionlint passed, the 0.2.0 dry run passed and the website merge skipped. No live publication.
- [x] [Workflow run](https://github.com/pinevich/run-analyzer-mcp/actions/runs/53170031127) published 0.1.1 from `18f744f` to npm and the [official MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=run-analyzer-mcp). The public bytes matched the checked archive. [Ubuntu onboarding passed on 0.1.1](https://github.com/pinevich/run-analyzer-mcp/actions/runs/53170683451/job/164651979942). Preserve this version in the separate credential workflow introduced by PR #30.
  The official publisher validated `server.json` for 0.1.1. Local release check passed 108 tests, the compiled Worker, audit and clean package installation.
- [ ] Verify downstream listings after review. Submitted the [GitHub gallery request](https://github.com/github/github-mcp-server/discussions/1257#discussioncomment-20989073). For PulseMCP, the [AI catalog](../../.well-known/ai-catalog.json) links to the local stdio package descriptor. Never advertise a personal Worker as a public endpoint.
- [x] Add three public issue forms and README links. Triage `installation`, `accuracy` and `enhancement` separately. Ask for synthetic reproductions and add regression tests for confirmed errors. No automatic collection.
- [x] Build the [English/Russian site](../../site/README.md) for GitHub Pages. Replaced the plain HTML/Vite draft with isolated Astro, React 19 and precompiled Astryx as requested. Chrome checks covered synthetic examples, subpath links, keyboard and copy controls at 320–1440 px. No Garmin calls or visitor analytics.
  npm audit flagged transitive CSS and DOM parsers in the build tools. The proposed downgrades change Astro and Astryx versions; keep the compatible toolchain and process only repository assets. No runtime npm dependencies.
- [x] Require desktop and mobile before/after screenshots in every website PR description for visual review. The first deployment compares the previous GitHub Pages 404 with the static build.
- [x] Use Astryx across the site. Keep the copy short. Hydrate only the flagged English/Russian selector to support keyboard selection; use native controls for the static charts.
- [x] Remember explicit language choices locally. Test Russian browser detection, English fallback, saved overrides, direct links and unavailable storage.
- [x] Add Armenian (`hy`), including browser detection and saved preferences. Move page copy into typed translations. The 8rem selector clipped Russian on mobile. Check full labels in the trigger and menu at 320px and above.
- [x] Lead with 12 weeks of fictional weekly distances and a 10K planning conversation. The assistant drafts the plan; the MCP tools supply read-only evidence. Keep the chart and next section fixed when changing metrics. Use reduced-motion preferences and test all languages at 320, 390 and 1440px.
  The old demo shifted following content by up to 82px. Shared grid rows reserve space for each translation. Mixed Armenian and Latin text sometimes gained a line after Figtree loaded; use system fonts for Armenian.
  Chrome, one load per language and width: highest observed load CLS was 0.0148 on the previous site and 0.00016 on the local production build. Switching charts moved the next section 0px in all nine cases. These are lab observations, not visitor metrics.
- [x] Add three illustrated questions with fictional answers and keep optional setup and privacy details expandable. The public demo never asks for a key. Stop carrying section fragments between languages: switching from `#privacy` previously reopened the page 2,838px down on mobile. Check that explicit language changes land at the top, while ordinary section links still work.
- [x] Add a copyable Codex/OpenCode setup prompt in each language. Preview registration with `--dry-run`, require approval, and leave key entry and optional verification to the user. Check that the clipboard matches the preview and blocked clipboard access selects it.
