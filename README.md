# webMentalMath

A starter counter for iPhone, iPad, Android phones and tablets, and desktop browsers. Press + or − to count. Clear resets the value. The count is kept in memory.

## Manual updates and offline use

Once cached, the website and Home Screen app keep the installed version. Choose **? → Check for updates and install** to check for and install a newer version. If the counter is in use, the update takes effect on the next launch. Clearing browser data or losing the cache can load the newest release.

To keep a version, download its offline HTML before updating. The saved file stays on that version even when connected to the internet. Keep the old file and download a new copy after updating the website.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML**. Open the saved file in a browser with JavaScript enabled. Download it again for updates.

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen. Launch once online to cache the app.

Automatic uses the browser’s primary language or English if unsupported. Choose from 18 languages. Only the language preference is saved locally. Analytics are disabled until configured.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/). A different port can be passed as the last argument. After release authorization, use `node tools/publish.mjs` on clean main with the confirmed origin. Verify Pages separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
