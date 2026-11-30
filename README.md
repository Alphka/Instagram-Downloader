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

Download the executable for your system from the [latest release](https://github.com/Alphka/Instagram-Downloader/releases/latest)
(`instadl_<version>_<os>_<arch>`, for Linux, macOS and Windows, on `amd64` and `arm64`), rename it to `instadl` (`instadl.exe` on
Windows) and put it in a folder that is in your `PATH`. On Linux and macOS, make it executable with `chmod +x instadl`. The
`checksums.txt` file of the release lists the SHA-256 of every executable.

> [!NOTE]
> The executables are not signed with a code signing certificate. Windows SmartScreen may warn before running the `.exe`
> (choose **More info** → **Run anyway**), and on macOS the quarantine flag of a downloaded file may block it (remove it with
> `xattr -d com.apple.quarantine instadl`). Check the download as described below first.

### Verifying the download

Check the executable against the checksums:

```sh
# Linux
sha256sum --ignore-missing -c checksums.txt

# macOS
shasum -a 256 --ignore-missing -c checksums.txt
```

```powershell
# Windows PowerShell: compare the hash with the line of the executable in checksums.txt
(Get-FileHash .\instadl_<version>_windows_amd64.exe -Algorithm SHA256).Hash
```

`checksums.txt` is signed by the release workflow with [cosign](https://github.com/sigstore/cosign) (keyless). To verify the
signature, download `checksums.txt` and `checksums.txt.sigstore.json` and run:

```sh
cosign verify-blob checksums.txt \
  --bundle checksums.txt.sigstore.json \
  --certificate-identity-regexp '^https://github.com/Alphka/Instagram-Downloader/\.github/workflows/release\.yml@refs/tags/v' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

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

### Without a credential manager

On Linux without a desktop session (a server or a container) there is no GNOME Keyring or KWallet, so the credentials cannot
be saved and the program warns about it. In that case set them as environment variables on every run instead:

```sh
export INSTADL_TOKEN=<csrftoken>
export INSTADL_USERID=<ds_user_id>
export INSTADL_SESSIONID=<sessionid>
```

The environment variables take priority over the saved credentials, and the `--set-*` flags take priority over both.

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
  -o, --output string          output directory (default: <user config directory>/instadl/output)
      --proxy string           proxy for all requests: http, https, socks5 or socks5h URL (default: HTTP_PROXY/HTTPS_PROXY environment variables)
  -q, --queue int              number of concurrent downloads (default 12)
      --set-sessionid string   set or overwrite authentication session ID
      --set-token string       set or overwrite authentication CSRF token
      --set-userid string      set or overwrite authentication user ID
  -v, --version                version for instadl
      --with-thumbs            also download video thumbnails (requires ffmpeg in PATH for static video detection)
```

## Proxy

All requests (Instagram's API and the media downloads) can go through a proxy, either with the `--proxy` flag or with the
standard environment variables:

```sh
instadl --proxy http://user:password@proxy.example.com:8080 <username>
instadl --proxy socks5://127.0.0.1:1080 <username>

# or, without the flag (HTTPS_PROXY, HTTP_PROXY and NO_PROXY; ALL_PROXY is not supported)
HTTPS_PROXY=http://proxy.example.com:8080 instadl <username>
```

`--proxy` accepts `http`, `https`, `socks5` and `socks5h` URLs and takes priority over the environment variables. The program
uses a single proxy for the whole run and does not rotate between several of them.

A proxy is not a way around Instagram's blocks. It helps when the IP is what is blocked (or when your network requires a
proxy), but it does not help when the account is rate limited or the session has expired, and changing IPs often while logged
in may get the account flagged. The session credentials go through the proxy, so use only a proxy you trust.

## Output

The files are saved in `<output>/<username>/`, in the `timeline`, `stories` and `highlights` folders (or directly in it with
`--flat-dir`). Without `--output`, `<output>` is the `instadl/output` folder inside the user configuration directory, which is
printed when the program starts:

| System | Default output directory |
| --- | --- |
| Windows | `%AppData%\instadl\output` |
| Linux | `~/.config/instadl/output` (or `$XDG_CONFIG_HOME/instadl/output`) |
| macOS | `~/Library/Application Support/instadl/output` |

A relative `--output` is resolved from the current directory, and a folder that does not exist is only created with `--force`.

## Releases

Releases are built by [GoReleaser](https://goreleaser.com) when a tag starting with `v` is pushed (see
[`.goreleaser.yaml`](.goreleaser.yaml) and the [release workflow](.github/workflows/release.yml)). The release is
created as a draft, to be reviewed and published on GitHub. To try the build locally without publishing or signing anything:

```sh
goreleaser release --snapshot --clean --skip=sign
```

## License

[ISC](LICENSE.md) © 2023 Kayo Souza
