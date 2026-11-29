# OnlineSubtitle Chrome companion privacy policy

OnlineSubtitle provides bilingual video captions and explains words in context on YouTube and Netflix. It uses the MacHelper application and the AI connection you choose on your Mac.

## Captions, playback and word lookup

The companion checks the current supported watch page, video or title identifier, caption language and playback time to find the active subtitles and keep its overlay synchronized. On YouTube it reads available caption tracks or a transcript using YouTube’s own service and your existing site session. On Netflix it reads the subtitle track delivered to the player or the currently displayed caption. When enabled, the companion can translate caption batches automatically while the watch page is in use. Clicking a word submits that word and its caption sentence for an explanation.

## Where the data goes

Chrome passes requests from the companion to MacHelper on your Mac. Translation requests carry caption text and numeric cue identifiers. Word lookups carry the clicked word and the sentence in which it appears. MacHelper adds the target language and your configured prompts, and sends the request through your selected AI connection. An online provider such as ChatGPT receives the submitted text when you choose it. A locally running model can process the request on your Mac. Your selected provider’s terms, privacy settings and retention practices apply to the requests it receives.

The companion uses the watch page address and video identifier locally to validate the source of a request. It does not include the watch page address, your account credentials or video identifiers in its requests to MacHelper. YouTube may receive its own session and client identifiers when the companion retrieves a transcript directly from YouTube.

## Retention and controls

The companion keeps caption results and the current word explanation in memory while they are needed for playback. It has no analytics endpoint and maintains no viewer account or caption history. Your language preference, prompts and tool permissions are managed in MacHelper. Disable OnlineSubtitle in MacHelper to stop its companion commands. You can also disable or remove OnlineSubtitle in Chrome’s Extensions page. Removing the companion cannot delete requests already processed by your selected AI provider.

## Limited use

OnlineSubtitle’s use and transfer of user data, including information received from Google APIs, comply with the Chrome Web Store User Data Policy and its Limited Use requirements. The companion uses website content and playback context to provide captions and word lookup. It contains no advertising or analytics integrations. [Chrome Web Store Limited Use policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use)

Project support is available in [OnlineSubtitle issue tracker](https://github.com/bosstwobread/OnlineSubtitle-MacHelper/issues). Please avoid posting private captions, credentials or other private information in a public issue.
