const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { existsSync, mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { test } = require('node:test');

const root = resolve(__dirname, '..');

function manifest(folder) {
  return JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
}

function pinnedInventory(tool, browser) {
  const item = tool.companion.browsers.find(item => item.browser === browser);
  const match = item.packageURL.match(/^https:\/\/raw\.githubusercontent\.com\/bosstwobread\/OnlineSubtitle-MacHelper\/[0-9a-f]{40}\/(BrowserCompanions\/releases\/[\d.]+\/[\w-]+\.json)$/);
  assert.ok(match, `Missing pinned ${browser} package`);
  return readFileSync(join(root, match[1]));
}

test('Chrome Web Store upload preserves managed code and uses the store identity and icon', () => {
  const output = mkdtempSync(join(tmpdir(), 'online-subtitle-store-'));
  try {
    const tool = JSON.parse(readFileSync(join(root, 'MacHelperExtension/extension.json')));
    const inventory = JSON.parse(pinnedInventory(tool, 'chrome'));
    const development = JSON.parse(Buffer.from(inventory.files['manifest.json'], 'base64'));
    const version = development.version;
    const builder = join(root, 'scripts/build-browser-companions.py');
    const archives = ['first', 'second'].map(name => {
      const dest = join(output, name);
      execFileSync('python3', [builder, '--target', 'chrome-web-store', '--output', dest]);
      return join(dest, `OnlineSubtitle-${version}-chrome-web-store.zip`);
    });
    assert.deepEqual(readFileSync(archives[0]), readFileSync(archives[1]));
    const entries = execFileSync('unzip', ['-Z1', archives[0]], { encoding: 'utf8' }).trim().split('\n');
    assert.deepEqual(entries.sort(), [...Object.keys(inventory.files), 'LICENSE.txt'].sort());
    const contents = name => execFileSync('unzip', ['-p', archives[0], name]);
    const { key, ...storeManifest } = development;
    assert.ok(key);
    assert.deepEqual(JSON.parse(contents('manifest.json')), storeManifest);
    assert.deepEqual(contents('LICENSE.txt'), readFileSync(join(root, 'LICENSE')));
    for (const [name, encoded] of Object.entries(inventory.files)) {
      if (name === storeManifest.icons['128']) {
        assert.deepEqual(contents(name), readFileSync(join(root, 'BrowserCompanions/ChromeWebStore/icon-128.png')));
      } else if (name !== 'manifest.json') {
        assert.deepEqual(contents(name), Buffer.from(encoded, 'base64'));
      }
    }
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test('browser packages scope Netflix to Chromium and retain the approved bridge identities', () => {
  const output = mkdtempSync(join(tmpdir(), 'online-subtitle-browser-tests-'));
  try {
    execFileSync('python3', [join(root, 'scripts/build-browser-companions.py'), '--output', output]);
    const tool = JSON.parse(readFileSync(join(root, 'MacHelperExtension/extension.json'), 'utf8'));
    const version = JSON.parse(readFileSync(join(root, 'BrowserCompanions/release.json'))).version;
    const chrome = manifest(join(output, 'chrome'));
    const edge = manifest(join(output, 'edge'));
    assert.deepEqual({ ...chrome, key: edge.key }, edge);
    assert.deepEqual(chrome.background, { service_worker: 'managed-background.js' });
    const extensionID = key => createHash('sha256').update(Buffer.from(key, 'base64')).digest('hex').slice(0, 32)
      .replace(/[0-9a-f]/g, digit => String.fromCodePoint(97 + Number.parseInt(digit, 16)));
    const storeID = 'kpgnjjfmeljoiakaienekdcebpdkhjoh';
    assert.equal(extensionID(chrome.key), storeID);
    assert.equal(extensionID(edge.key), 'ndmbmmhddeibbojclldpaabmkcielfmj');
    const chromeGrant = tool.companion.browsers.find(item => item.browser === 'chrome');
    assert.equal(chromeGrant.identifier, storeID);
    assert.equal(chromeGrant.storeURL, `https://chromewebstore.google.com/detail/${storeID}`);

    const firefox = manifest(join(output, 'firefox'));
    const safari = manifest(join(output, 'safari'));
    assert.equal(firefox.browser_specific_settings.gecko.id, 'online-subtitle@nelson007.com');
    assert.deepEqual(firefox.browser_specific_settings.gecko.data_collection_permissions.required, ['websiteContent']);
    assert.deepEqual(firefox.background.scripts, ['managed-removal.js', 'managed-transport.js', 'background.js']);
    assert.equal(safari.browser_specific_settings.safari.strict_min_version, '18.0');
    assert.deepEqual(safari.background.scripts, ['browser-flags.js', 'managed-transport.js', 'background.js']);
    for (const browser of ['chrome', 'edge', 'firefox', 'safari']) {
      const folder = join(output, browser);
      const entry = manifest(folder);
      const chromium = browser === 'chrome' || browser === 'edge';
      const youtube = 'https://www.youtube.com/*';
      const netflix = 'https://www.netflix.com/*';
      assert.equal(entry.version, version);
      assert.deepEqual(entry.permissions, browser === 'safari' ? ['nativeMessaging'] : ['nativeMessaging', 'alarms']);
      assert.equal(existsSync(join(folder, 'managed-removal.js')), browser !== 'safari');
      if (chromium) assert.match(readFileSync(join(folder, 'managed-background.js'), 'utf8'), /importScripts\("managed-removal\.js"/);
      assert.deepEqual(entry.content_scripts.map(block => block.matches),
        chromium ? [[youtube], [youtube], [netflix], [netflix]] : [[youtube], [youtube]]);
      if (chromium) {
        assert.deepEqual(entry.content_scripts[2], {
          matches: [netflix], js: ['netflix-timedtext.js'], run_at: 'document_start', world: 'MAIN',
        });
        assert.deepEqual(entry.content_scripts[3], {
          matches: [netflix], js: ['sound-labels.js', 'subtitle-interactions.js', 'netflix.js'],
          css: ['subtitles.css', 'netflix.css'], run_at: 'document_start',
        });
      } else {
        assert.deepEqual(entry.host_permissions, [youtube]);
        for (const asset of ['netflix-timedtext.js', 'netflix.js', 'netflix.css']) {
          assert.equal(existsSync(join(folder, asset)), false);
        }
      }
      for (const block of entry.content_scripts) {
        for (const asset of [...block.js, ...(block.css || [])]) {
          assert.deepEqual(readFileSync(join(folder, asset)), readFileSync(join(root, 'Chrome', asset)));
        }
      }
      assert.equal(entry.content_scripts[0].world, 'MAIN');
    }
    for (const [browser, filename] of [['chrome', 'chrome-companion.json'], ['edge', 'chromium-companion.json'], ['firefox', 'firefox-companion.json']]) {
      const bytes = readFileSync(join(output, filename));
      const descriptor = tool.companion.browsers.find(item => item.browser === browser);
      assert.ok(descriptor.packageURL.endsWith('/' + filename));
      assert.deepEqual(pinnedInventory(tool, browser), bytes);
      assert.equal(descriptor.packageSHA256, createHash('sha256').update(bytes).digest('hex'));
      const inventory = JSON.parse(bytes);
      assert.equal(inventory.schemaVersion, 1);
      for (const [file, base64] of Object.entries(inventory.files)) {
        assert.deepEqual(Buffer.from(base64, 'base64'), readFileSync(join(output, browser, file)));
      }
    }
  } finally {
    rmSync(output, { recursive: true });
  }
});
