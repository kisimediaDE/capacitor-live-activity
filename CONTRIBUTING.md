# Contributing

This guide provides instructions for contributing to this Capacitor plugin.

## Developing

### Local Setup

1. Fork and clone the repo.
1. Use Node.js 24+ and install the dependencies.

    ```shell
    npm ci
    ```

1. Use Xcode 27+ for iOS builds. Install SwiftLint on macOS if you want to run the Swift linter locally.

    ```shell
    brew install swiftlint
    ```

### Scripts

#### `npm run build`

Build the plugin web assets and generate plugin API documentation using [`@capacitor/docgen`](https://github.com/ionic-team/capacitor-docgen).

It will compile the TypeScript code from `src/` into ESM JavaScript in `dist/esm/`. These files are used in apps with bundlers when your plugin is imported.

Then, Rollup will bundle the code into a single file at `dist/plugin.js`. This file is used in apps without bundlers by including it as a script in `index.html`.

#### `npm run verify`

Build and validate the web and native projects.

This is useful to run in CI to verify that the plugin builds for all platforms.

#### `npm run lint` / `npm run fmt`

Check formatting and code quality, autoformat/autofix if possible.

This template is integrated with ESLint, Prettier, and SwiftLint. Using these tools is completely optional, but the [Capacitor Community](https://github.com/capacitor-community/) strives to have consistent code style and structure for easier cooperation.

## Publishing

Update `package.json`, `package-lock.json`, and `CHANGELOG.md` for the release. Replace the unreleased marker with the release date and verify the npm package contents locally.

```shell
npm ci
npm run build
npm pack --dry-run
```

Push a `v<version>` tag matching `package.json` when the release is approved. The [release workflow](./.github/workflows/release.yml) runs CI before publishing to npm. Configure the `release.yml` workflow as an npm trusted publisher or provide a publishing token through the repository's `NPM_TOKEN` secret.
