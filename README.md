<h1 align="center">Instagram Downloader</h1>

<p align="center">
	A Go command-line tool that downloads the timeline posts, stories and highlights of Instagram profiles and sets each file's modified date to the date the content was published.
</p>

<p align="center">
	<a href="https://github.com/Alphka/Instagram-Downloader/actions/workflows/ci.yml">
		<img alt="Build" src="https://img.shields.io/github/actions/workflow/status/Alphka/Instagram-Downloader/ci.yml?branch=main&style=for-the-badge&label=Build">
	</a>
	<a href="https://github.com/Alphka/Instagram-Downloader/releases/latest">
		<img alt="Release" src="https://img.shields.io/github/v/release/Alphka/Instagram-Downloader?style=for-the-badge">
	</a>
	<a href="LICENSE.md">
		<img alt="License: ISC" src="https://img.shields.io/badge/License-ISC-5271FF?style=for-the-badge">
	</a>
	<img alt="Go" src="https://img.shields.io/github/go-mod/go-version/Alphka/Instagram-Downloader?style=for-the-badge&logo=go&logoColor=white">
</p>

> [!IMPORTANT]
> **Responsible use.** This project is intended for **personal use only**, such as backing up content you
> own or have permission to save. It is not affiliated with, endorsed by or sponsored by Instagram or Meta.
> Using it may violate [Instagram's Terms of Use](https://www.instagram.com/legal/terms/) and can result in
> restrictions on your account. You are solely responsible for how you use it: respect Instagram's terms, the
> privacy of other people and the copyright of the content you download, and do not redistribute downloaded
> material without permission.

> [!NOTE]
> The previous Node.js version is kept on the [`node-legacy`](https://github.com/Alphka/Instagram-Downloader/tree/node-legacy) branch.

## Features

- Downloads the timeline (posts), stories and highlights of one or more usernames.
- Downloads the highlights' cover images (skip them with `--no-hcover`).
- Sets the modified time of every downloaded file to the content's publish date.
- Optionally downloads the thumbnails of videos (`--with-thumbs`; requires `ffmpeg`).
- Limits how many items are downloaded per user (`--limit`) and sets the number of concurrent downloads (`--queue`, default 12).
- Can save everything of a user in a single folder (`--flat-dir`).
- Stores the session credentials in the operating system's credential manager.

## Installation

Download the archive for your system from the [latest release](https://github.com/Alphka/Instagram-Downloader/releases/latest)
(Linux, macOS and Windows, on `amd64` and `arm64`), extract it and put the `instadl` executable in a folder that is in your `PATH`.
The `checksums.txt` file of the release lists the SHA-256 of every archive.

Or build it from source with [Go](https://go.dev/dl/) (the minimum version is in [`go.mod`](go.mod)):

```sh
# Linux and macOS
go build -o "$(go env GOPATH)/bin/instadl" .

# Windows PowerShell
go build -o "$(go env GOPATH)\bin\instadl.exe" .
```

[FFmpeg](https://ffmpeg.org/download.html) is optional and only needed for static video detection with `--with-thumbs`.

## Authentication

> [!IMPORTANT]
> The program does not work without authentication.

Open Instagram in a browser, go to DevTools → Application/Storage → Cookies → `https://www.instagram.com` and copy the
values of `csrftoken`, `ds_user_id` and `sessionid`. Run the program once with the three flags below to save them:

```sh
instadl --set-token <csrftoken> --set-userid <ds_user_id> --set-sessionid <sessionid> <username>
```

The credentials are stored in the operating system's credential manager (Windows Credential Manager, macOS Keychain, or
GNOME Keyring/KWallet on Linux) and reused on the next runs. If requests start failing after some time, the session may
have expired: copy fresh values from the browser and run the command above again.

## Usage

```sh
instadl [flags] <username> [username...]
```

```text
  -d, --debug                  enable verbose output
      --flat-dir               save all user content into a single directory
  -f, --force                  force creation of output directory if it does not exist
  -h, --help                   help for instadl
  -l, --limit int              maximum number of items to download per user
      --no-hcover              skip highlight cover download
      --no-highlights          skip highlights download
      --no-stories             skip stories download
      --no-timeline            skip timeline download
  -o, --output string          output directory
  -q, --queue int              number of concurrent downloads (default 12)
      --set-sessionid string   set or overwrite authentication session ID
      --set-token string       set or overwrite authentication CSRF token
      --set-userid string      set or overwrite authentication user ID
  -v, --version                version for instadl
      --with-thumbs            also download video thumbnails (requires ffmpeg in PATH for static video detection)
```

## Releases

Releases are built by [GoReleaser](https://goreleaser.com) when a tag starting with `v` is pushed (see
[`.goreleaser.yaml`](.goreleaser.yaml) and the [release workflow](.github/workflows/release.yml)). To try the build locally
without publishing anything:

```sh
goreleaser release --snapshot --clean
```

## License

[ISC](LICENSE.md) © 2023 Kayo Souza
