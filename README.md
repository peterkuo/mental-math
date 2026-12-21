# Mental math

**[Play mental-math](https://peterkuo.github.io/mental-math/)** · [Standalone HTML](https://peterkuo.github.io/mental-math/offline.html) · [Browse all apps](https://peterkuo.github.io/webApps/)

A timed mental math game for iPhone, iPad, Android phones and tablets, and desktop browsers. Each question has four choices. Another choice always ends in the same digit as the correct answer. Tap one to start the clock, or use keys **1–4** from left to right across the top row, then the bottom row.

Wrong answers are crossed out. Keep trying until you solve the problem. Each solved problem earns one point. Each wrong choice costs one point, so your score can be negative. The timer runs even if you open Help, lock the screen or switch apps. Returning to the page brings the display up to date. Changing the device clock can affect timing. Choose **Restart round** to clear both counters and reset the timer to your selected duration with a new problem. Timing starts again on your first answer. Reloading ends the session.

The operator stays in the center. The question text is sized for the longest number in your range and stays the same size as you play. In landscape on phones, the choices sit on either side of the problem so you can play with both thumbs.

## Share your score

When time runs out, the result shows your score, solved problems, wrong choices and the settings used in that round. **Share score** prepares a 1080 × 1350 PNG with the local finish date and opens the system share sheet where supported. The invitation and challenge link travel separately from the image. If a receiving app drops the link, use **Copy challenge link**. Browsers without file sharing offer **Save image** and **Copy challenge link**.

Opening a challenge uses the same time, operations and limits with fresh random questions. Your first answer starts the timer. A normal visit keeps your previous preferences unless you explicitly change and save settings. Scores are informal and can be edited in the link.

The link uses a fragment such as `#seconds=120&ops=asmd&a=100&b=100&score=58`. The letters stand for addition, subtraction, multiplication and division in that order. Unused limits are omitted. Invalid links fall back to your usual settings. Anyone with the link can see the score and settings.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/mental-math/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Choose operations, time and range

All four operations start checked. In **Settings**, choose any combination of **+ − × ÷**. At least one must stay selected. To switch from one operation to another, check the new one first. **Defaults** selects all four again. Choose **Save** to apply changes before a round or to the next round during play.

Open Settings to set **Seconds per round** to any whole number from 10 to 600. The default is 120 seconds (2:00). Changes during play apply to the next round, including a restart.

Both arithmetic limits start at 100 and accept whole numbers from 2 through 9999. The limits apply to the problem and its correct answer. With small limits, some incorrect choices can exceed the limit to provide matching last digits.

- **a** caps the sum in addition and the starting number in subtraction.
- **b** caps the product in multiplication and the dividend in division.

All operands and answers are positive integers. Both factors in multiplication are at least 2. Division is exact, with both divisor and quotient at least 2. When **b** is 2 or 3, only the selected addition or subtraction operations are available. If you select only multiplication or division, set **b** to at least 4. With only one possible equation, it repeats with shuffled answers. The default gives you mostly familiar multiplication facts with some wider pairs.

## Updates and offline use

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. If a round has started, the update takes effect on the next launch. Clearing browser data or losing the cache can load the newest release.

To keep a version, download its offline HTML before updating. The saved file stays on that version even when connected to the internet. Keep the old file and download a new copy after updating the website.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML**. Open the saved file in a browser with JavaScript enabled. Download it again for updates.

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen. Launch once online to cache the app. Website caching requires a secure context such as HTTPS or localhost. Use the standalone file for offline play when testing over local network HTTP.

Automatic uses the browser’s primary language or English if unsupported. Choose from 18 languages. Use a language URL such as `?lang=ja` to override the selection for one visit. Only your language, chosen operations, round duration and number limits are saved locally, when storage is available. The game generates scorecards locally and does not upload scores or answers. Sharing is optional. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) logs IP addresses for security. The standalone file works without network requests.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Regenerate icons when their design changes. Rebuild and commit `offline.html` whenever the game, translations, styles, license or version change.

Open [the preview](http://127.0.0.1:4173/). A different port can be passed as the last argument. After release authorization, use `node tools/publish.mjs` on clean main with the confirmed origin. Verify Pages separately. GitHub Pages serves the root of `main`. Keep the [sitemap](sitemap.xml) and language links in sync with the 18 locales and the automatic entry.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
