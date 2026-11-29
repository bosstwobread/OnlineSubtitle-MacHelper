# OnlineSubtitle browser companions

OnlineSubtitle shares its YouTube caption reader across Chrome, Edge, Firefox, and Safari. The Chrome and Edge package can also translate upcoming captions from the subtitle track selected in Netflix’s player. When only the displayed subtitle is available, the companion translates the current line. MacHelper detects a supported browser and owns setup of the managed connection. Each browser controls its own installation and site access. OnlineSubtitle sends the active video’s captions and clicked source word to MacHelper for translation or explanation through the configured AI connection. There is no telemetry.

## Build for development or publication

The OnlineSubtitle extension in MacHelper uses its bundled JavaScript worker starting in 0.6.0. The tools below are for developing or publishing browser packages. End users install the browser package through the browser’s own setup flow.

From the repository root, run the following command with Python 3.10 or newer. Choose a new or empty output directory outside the source tree.

```sh
python3 scripts/build-browser-companions.py --output /tmp/OnlineSubtitle-companions
```

The command writes one unpacked folder per browser and the deterministic MacHelper staging inventories `chrome-companion.json` for Chrome, `chromium-companion.json` for Edge, and `firefox-companion.json` for Firefox. Browser versions and Chrome’s public signing key are declared in [release.json](release.json). The MacHelper tool and browser package versions can advance independently.

| Browser | Developer identity | Browser enablement |
| --- | --- | --- |
| Chrome 116+ | `kpgnjjfmeljoiakaienekdcebpdkhjoh` | Chrome assigns this same ID to the Web Store item and the prepared unpacked folder. |
| Edge 116+ | `ndmbmmhddeibbojclldpaabmkcielfmj` | Load the prepared folder as an unpacked extension for testing. A public install can use Microsoft Edge Add-ons. |
| Firefox 140+ | `online-subtitle@nelson007.com` | Load the prepared `manifest.json` as a temporary add-on for testing. Persistent distribution requires a Mozilla-signed package. |
| Safari 18+ | `com.nelson007.online-subtitle.safari` | Build the containing macOS app, then enable its web extension in Safari. Distribution requires Apple signing. |

Use MacHelper’s OnlineSubtitle setup controls to prepare the browser’s native connection. The generated browser folders use MacHelper’s scoped `com.localaibasetools.companion` bridge. The repository’s original `Chrome/` folder remains the legacy unpacked build for MacHelper 6.8, in conjunction with `scripts/register-chrome-host.sh`.

## Chrome Web Store upload

From the desired OnlineSubtitle release source, generate the upload in a new or empty directory.

```sh
python3 scripts/build-browser-companions.py --target chrome-web-store --output /tmp/OnlineSubtitle-store
```

The ZIP uses the managed Chrome scripts, MIT license and padded store icon. Chrome signs it under the item's existing identity. To test the native connection before public availability, install the MacHelper source in this release and run Chrome setup once to register the bridge. At `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the generated `chrome` directory. Verify the ID shown above and reload a captioned YouTube watch tab. The store copy and the editable copy share one ID, so remove the existing one before switching in the same profile. See [Chrome Web Store listing requirements](https://developer.chrome.com/docs/webstore/cws-dashboard-listing) and the [companion privacy policy](../PRIVACY.md).

## Removing a companion

With MacHelper 6.9.3 or later, open each Chrome, Edge, or Firefox profile that has the managed 0.7.3 companion enabled. In **MacHelper → Extensions**, select OnlineSubtitle, choose **Remove**, and confirm. The companion’s background receives the request through a dedicated Native Messaging connection and invokes the browser’s self-uninstall API. Its alarm reconnects the background after MacHelper restarts. Website scripts have no removal command.

For an older companion, a closed profile, or a browser that declines the request, remove OnlineSubtitle in the affected profile.

- In **Chrome**, open `chrome://extensions`, find OnlineSubtitle, and choose **Remove**.
- In **Edge**, open `edge://extensions`, find OnlineSubtitle, and choose **Remove**.
- In **Firefox**, open `about:addons`, choose **Extensions**, and remove OnlineSubtitle from its menu. A temporary developer add-on can also be removed in `about:debugging#/runtime/this-firefox` or by restarting Firefox.
- In **Safari**, open **Safari → Settings → Extensions**, select OnlineSubtitle, choose **Uninstall**, and follow Safari’s instructions for its containing app.

## Safari

Use the OnlineSubtitle extension release commit from its Marketplace listing to generate a matching Safari version. On a Mac with Xcode, generate the project in a new or empty directory. Use the App Group registered for your signing team. The generator uses Apple’s Safari packager and embeds the shared web resources, sandboxed native-message handler, and containing app’s relay.

```sh
python3 scripts/build-safari-companion.py \
  --app-group group.com.nelson007.online-subtitle \
  --output /tmp/OnlineSubtitle-Safari
```

Open `OnlineSubtitle/OnlineSubtitle.xcodeproj` inside that directory. Sign the containing app and extension with the same Apple signing team and App Group. Run the app, then enable OnlineSubtitle in **Safari → Settings → Extensions** and grant it access to YouTube. Closing the containing app’s window leaves its local relay running. MacHelper owns the OnlineSubtitle companion permission review.

Safari’s native extension stays sandboxed. It passes bounded status and command requests through the shared App Group to its containing app, which uses MacHelper’s normal per-user Unix socket. The host still checks the exact approved Safari identity and commands. The extension refreshes status while the YouTube watch page keeps its connection open. The relay does not log requests or responses.

The Safari source is provided here for independent builds. This containing app uses Developer ID signing and notarization for public distribution. Verify an actual signed App Group build in Safari before offering consumer installation. A temporarily loaded Safari folder can exercise the web layer. Native messaging requires the containing app.

- [Apple's Safari app packaging and distribution](https://developer.apple.com/documentation/safariservices/distributing-your-safari-web-extension)
- [Apple's Safari native messaging](https://developer.apple.com/documentation/safariservices/messaging-between-the-app-and-javascript-in-a-safari-web-extension)
- [Google's extension distribution](https://developer.chrome.com/docs/extensions/how-to/distribute)
- [Microsoft Edge extension distribution](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/publish-extension)
- [Mozilla signing and distribution](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)

`Safari/CompanionBrokerClient.swift` is the MIT-licensed MacHelper companion socket client, vendored so the Safari package can be generated from this repository alone. Keep it in sync with MacHelper’s protocol and retain the [license](../LICENSE).
