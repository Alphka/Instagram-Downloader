<h1 align="center">Instagram Downloader</h1>

<p align="center">
	A Node.js command-line tool that downloads the timeline posts, stories and highlights of Instagram profiles and sets each file's modified date to the date the content was published.
</p>

<p align="center">
	<a href="https://github.com/Alphka/Instagram-Downloader/actions/workflows/ci.yml">
		<img alt="Build" src="https://img.shields.io/github/actions/workflow/status/Alphka/Instagram-Downloader/ci.yml?branch=main&style=for-the-badge&label=Build">
	</a>
	<a href="LICENSE.md">
		<img alt="License: ISC" src="https://img.shields.io/badge/License-ISC-5271FF?style=for-the-badge">
	</a>
	<img alt="Node.js" src="https://img.shields.io/badge/node-%3E%3D22.22.2-5FA04E?style=for-the-badge&logo=node.js&logoColor=white">
</p>

> [!IMPORTANT]
> **Responsible use.** This project is intended for **personal use only**, such as backing up content you
> own or have permission to save. It is not affiliated with, endorsed by or sponsored by Instagram or Meta.
> Using it may violate [Instagram's Terms of Use](https://www.instagram.com/legal/terms/) and can result in
> restrictions on your account. You are solely responsible for how you use it: respect Instagram's terms, the
> privacy of other people and the copyright of the content you download, and do not redistribute downloaded
> material without permission.

## Features

- Downloads the timeline (posts), stories and highlights of one or more usernames.
- Optionally downloads the highlights' cover images.
- Sets the modified (and access) time of every downloaded file to the content's publish date (`utimes`).
- Optionally downloads the thumbnails of videos (`--with-thumbs`; requires `ffmpeg`).
- Limits how many items are downloaded in total (`--limit`) and sets the timeline page size and the number of concurrent downloads (`--queue`).
- Can save everything of a user in a single folder (`--flat-dir`) instead of separate `timeline`, `stories` and `highlights` folders.

## Tech stack

- [Node.js](https://nodejs.org) (ES modules, JavaScript with type checking via TypeScript)
- [Commander](https://github.com/tj/commander.js)
- [Axios](https://axios-http.com)
- [sharp](https://sharp.pixelplumbing.com)
- [Chalk](https://github.com/chalk/chalk)
- [mime](https://github.com/broofa/mime)
- [cross-spawn](https://github.com/moxystudio/node-cross-spawn)
- [which](https://github.com/npm/node-which)
- [pnpm](https://pnpm.io) and ESLint for tooling

## Requirements

- [Node.js](https://nodejs.org/en/download) `>=22.22.2`
- [pnpm](https://pnpm.io/installation) `12.15.0`
- An Instagram account and its session cookies (`csrftoken`, `ds_user_id` and `sessionid`). The program does not work without authentication.
- [ffmpeg](https://ffmpeg.org/download.html) available in your `PATH` (**optional**, only used by `--with-thumbs`)

## Installation

```sh
git clone https://github.com/Alphka/Instagram-Downloader.git
cd Instagram-Downloader
pnpm install
pnpm link --global # optional: makes the `instadl` command available globally
```

Without `pnpm link --global`, run the program from the repository with `node . [options] <username>`.

### Authentication

1. Copy `.env.example` to a new file named `.env`.
2. Fill in the values stored in your browser's cookies for instagram.com:

   | Variable     | Cookie       |
   | ------------ | ------------ |
   | `TOKEN`      | `csrftoken`  |
   | `USER_ID`    | `ds_user_id` |
   | `SESSION_ID` | `sessionid`  |

> [!WARNING]
> These cookies give access to your Instagram session. Never share them or commit the `.env` file. On the first run
> the program also creates a `config.json` file in the repository folder containing these values. Both `.env` and
> `config.json` are listed in `.gitignore`.

> [!NOTE]
> If the program fails even with the credentials set, set the `COOKIES` variable in `.env` with a JSON object of
> additional cookies (for example `COOKIES={"datr":"...","ig_did":"..."}`) and delete the `config.json` file.
> `COOKIES` is only read when `config.json` does not exist yet.

## Usage

```sh
instadl [options] <username>
instadl [options] <username1> <username2>
```

Examples:

```sh
# Download everything from a profile into the current directory
instadl someuser

# Download only the timeline, at most 50 items, into ./downloads
instadl --output ./downloads --force --no-stories --no-highlights --limit 50 someuser
```

Files are saved in `<output>/<username>/`, split into `timeline`, `stories` and `highlights/<highlight title>` folders unless `--flat-dir` is used.

### Options

```
Usage: instadl [options] <username>

An application to download content from Instagram

Arguments:
  username              Username or list of usernames

Options:
  -v, --version         Display program version
  -o, --output [path]   Output directory
  -f, --force           Force creation of output directory (default: false)
  -q, --queue <number>  Set how many items to get from Instagram API (default: 12)
  -l, --limit <number>  Set how many items to download in total
  -ns, --no-stories     Disable stories download
  -nt, --no-timeline    Disable timeline download
  -nh, --no-highlights  Disable highlights download
  -nhc, --no-hcover     Disable highlights' cover download
  -d, --debug           Verbose output
  -fd, --flat-dir       Download all contents of the user in the same directory
  -wt, --with-thumbs    Download thumbnails of videos (requires ffmpeg for converting static videos into images)
  -h, --help            Display help
```

Notes:

- Without `--output`, the current working directory is used. If the output path is the repository folder or inside it, the content is saved in the repository's `output/` folder.
- If the output directory does not exist, the program stops unless `--force` is used.
- At least one of timeline, stories and highlights must remain enabled.

## Scripts

| Script               | Description                               |
| -------------------- | ----------------------------------------- |
| `pnpm start`         | Runs the CLI (`node .`)                   |
| `pnpm lint`          | Lints the project with ESLint             |
| `pnpm lint:fix`      | Lints and fixes what can be fixed         |
| `pnpm test`          | Runs the test suite (see below)           |
| `pnpm test:watch`    | Runs the test suite in watch mode         |

## Testing

```sh
pnpm test
```

> [!NOTE]
> The GitHub Actions workflow (`.github/workflows/ci.yml`) only installs dependencies, runs `pnpm lint` and type-checks with `tsc`; it does not run these tests.
>
> The test suite (`tests/index.test.js`) is an integration test: it reads `TOKEN`, `USER_ID` and `SESSION_ID` from
> `.env` and sends real requests to Instagram, downloading items from the public `instagram` profile into the
> repository's `output/` folder. Only run it with your own valid credentials and understand that it makes real requests with your account.

## Project structure

```
src/
  index.js        CLI entry point (Commander)
  config.js       Option definitions and API endpoints
  Downloader.js   Instagram API access and download logic
  Queue.js        Concurrency-limited queue used for downloads
  helpers/        Small utilities (username validation, filenames, output directory, ...)
  typings/        Type declarations
tests/            Integration tests
```

## License

[ISC](LICENSE.md) © 2023 Kayo Souza
