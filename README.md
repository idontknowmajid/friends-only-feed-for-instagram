# Friends-Only Feed for Instagram

A small, free script for Safari on iPhone that leaves Instagram's website with just the people you follow.

**Try the demo: [friends-only-feed.pages.dev](https://friends-only-feed.pages.dev)**

![Before and after in Safari on iPhone, on a demo feed with made-up accounts](website/preview.png)

- **Home feed:** hides suggested posts, ads and strangers' posts that friends reposted.
- **Reels:** removes the Reels tab. A single reel still plays, with nothing to swipe to next.
- **Search:** finds people without the grid of suggested posts.
- **App prompts:** removes "Use the app" buttons, banners and pop-ups.

Stories, messages, posting and profiles are left as they are.

## Install on iPhone

1. Get [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887), a free app by another developer, and open it once.
2. In **Settings → Apps → Safari → Extensions → Userscripts**, turn it on and allow it for `instagram.com` and `friends-only-feed.pages.dev`.
3. In Safari, open [the script](https://friends-only-feed.pages.dev/friends-only-feed.user.js). Tap the button beside the address bar, choose **Userscripts**, and tap the install prompt.
4. Open `instagram.com` in Safari and sign in. If the Reels button is gone, it's working.

You can also save `friends-only-feed.user.js` into the **On My iPhone → Userscripts** folder in the Files app.

## Limits

- It works on Instagram's website, not in the Instagram app.
- Instagram has to be set to English.
- It learns who you follow as you scroll, so at first it may hide a few reposts of people you do follow.
- Ads between stories are not blocked.
- Instagram changes its site often, so something may slip through until the script is updated.

## Privacy

The script only hides things on your screen. It makes no network requests of its own. The list of accounts it learns is kept in your browser's storage for instagram.com.

## Tests

`python3 tests/server.py` starts a mock Instagram. Open <http://localhost:8765/test> to run the checks.

## Contact

Built by Mohd Majid. For work or questions: majid96964@gmail.com

Unofficial. Not made by, affiliated with or endorsed by Instagram or Meta. [MIT License](LICENSE).
