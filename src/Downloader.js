// cspell:ignore Enabledrelayprovider Reco
import { createReadStream, createWriteStream, existsSync, readFileSync, writeFileSync } from "node:fs"
import { access, constants, mkdir, utimes, writeFile } from "node:fs/promises"
import { API_QUERY, BASE_URL } from "./config.js"
import { join, parse } from "node:path"
import { PassThrough } from "node:stream"
import { spawn } from "cross-spawn"
import axios, { AxiosHeaders } from "axios"
import getCorrectContent from "./helpers/getCorrectContent.js"
import sanitizeFilename from "./helpers/sanitizeFilename.js"
import validateUsername from "./helpers/validateUsername.js"
import findRegexArray from "./helpers/findRegexArray.js"
import getURLFilename from "./helpers/getURLFilename.js"
import splitPNGFrames from "./helpers/splitPNGFrames.js"
import isAbsoluteURL from "./helpers/isAbsoluteURL.js"
import debugLog from "./helpers/debugLog.js"
import isNumber from "./helpers/isNumber.js"
import https from "node:https"
import Queue from "./Queue.js"
import sharp from "sharp"
import which from "which"
import http from "node:http"
import mime from "mime"
import log from "./helpers/log.js"

const httpAgent = new http.Agent({ keepAlive: true })
const httpsAgent = new https.Agent({ keepAlive: true })

/** @type {import("axios").AxiosInstance & { enableRequestLogs?: boolean }} */
const api = axios.create({
	baseURL: BASE_URL,
	httpAgent,
	httpsAgent,
	transitional: {
		advertiseZstdAcceptEncoding: true
	},
	allowAbsoluteUrls: true
})

api.interceptors.request.use((request) => {
	if(api.enableRequestLogs){
		debugLog(`Starting request: ${request.url}`)
	}

	const requestUrlIsAbsolute = request.url && isAbsoluteURL(request.url)

	if(requestUrlIsAbsolute){
		const url = new URL(/** @type {string} */ (request.url))

		if(!request.headers.has("Origin")) request.headers.set("Origin", url.origin)
	}else if(!request.headers.has("Origin")) request.headers.set("Origin", BASE_URL)

	return request
})

const root = join(import.meta.dirname, "..")
const configPath = join(root, "config.json")

const isTesting = process.env.npm_command === "test" || process.env.npm_lifecycle_event === "test"

api.defaults.headers.common = {
	Accept: "*/*",
	"Accept-Language": "en-US,en;q=0.9",
	Connection: "keep-alive",
	Dnt: "1",
	"Sec-Ch-Prefers-Color-Scheme": "dark",
	"Sec-Ch-Ua": '"Google Chrome";v="149", "Chromium";v="149", "Not)A;Brand";v="24"',
	"Sec-Ch-Ua-Full-Version-List": '"Google Chrome";v="149.0.7827.201", "Chromium";v="149.0.7827.201", "Not)A;Brand";v="24.0.0.0"',
	"Sec-Ch-Ua-Mobile": "?0",
	"Sec-Ch-Ua-Model": '""',
	"Sec-Ch-Ua-Platform": '"Windows"',
	"Sec-Ch-Ua-Platform-Version": '"19.0.0"',
	"Sec-Fetch-Dest": "empty",
	"Sec-Fetch-Mode": "cors",
	"Upgrade-Insecure-Requests": "1",
	"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36"
}

api.defaults.headers.get = {
	"Viewport-Width": "1920"
}

const userIdRegexArray = [
	/\{"id":"(\d+)","profile_pic_url"/,
	/\{"query_id":"\d+","user_id":"(\d+)"/,
	/\{"content_type":"PROFILE","target_id":"(\d+)"\}/,
	/"profile_id":"(\d+)"/,
	/profilePage_(\d+)/
]

/** @param {import("fs").PathLike} path */
async function exists(path){
	return new Promise((resolve) => {
		/* eslint-disable unicorn/prefer-await */
		access(path, constants.F_OK)
			.then(() => resolve(true))
			.catch(() => resolve(false))
		/* eslint-enable unicorn/prefer-await */
	})
}

export default class Downloader {
	/** @type {Record<string, string>} */ headers = {}

	/** @type {string} */ output
	/** @type {string[]} */ usernames
	/** @type {number | undefined} */ limit
	/** @type {import("./typings/index.d.ts").Config} */ config
	/** @type {Queue<ReturnType<typeof this.Download>>} */ queue
	/** @type {boolean} */ debug
	/** @type {boolean} */ flatDir
	/** @type {boolean} */ withThumbs

	isEnvSet = false

	/**
	 * @param {string | string[]} usernames
	 * @param {number} queue
	 * @param {number} [limit]
	 */
	constructor(usernames, queue, limit){
		if(Array.isArray(usernames)){
			this.usernames = Array.from(new Set(usernames))

			for(let index = this.usernames.length - 1; index >= 0; index--){
				const username = this.usernames[index]

				try{
					validateUsername(username)
				}catch(error){
					log(new Error(/** @type {string} */ (error)))
					this.usernames.splice(index, 1)
				}
			}
		}else{
			validateUsername(usernames)
			this.usernames = [usernames]
		}

		this.limit = limit
		this.queue = new Queue(queue)
		this.flatDir = false
	}
	SetConfig(){
		if(!existsSync(configPath)){
			const { TOKEN, USER_ID, SESSION_ID, COOKIES } = process.env

			/** @type {typeof this.config["cookie"] | undefined} */
			let envCookiesObject

			if(COOKIES){
				try{
					const result = JSON.parse(COOKIES)

					if(!result || typeof result !== "object"){
						throw new TypeError("The configuration value is not an object")
					}

					envCookiesObject = /** @type {Record<string, string>} */ (result)
				}catch(cause){
					log(new Error("Error parsing COOKIES environment variable", { cause }))
				}
			}

			this.config = {
				cookie: {
					...envCookiesObject,
					csrftoken: /** @type {string} */ (TOKEN),
					ds_user_id: /** @type {string} */ (USER_ID),
					sessionid: /** @type {string} */ (SESSION_ID)
				}
			}

			this.WriteConfig(true)

			return this.config
		}

		let data = readFileSync(configPath, "utf8")

		if(!data.trim()) data = "{}"

		const config = /** @type {import("./typings/index.d.ts").Config} */ (JSON.parse(data))

		// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
		if(!config || typeof config !== "object") throw new TypeError("Invalid type from config.json")

		// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
		if(!config.cookie) config.cookie = {}

		this.config = config

		this.UpdateHeaders()

		return config
	}
	WriteConfig(sync = false){
		if(isTesting){
			// When not in test environment, the headers will be updated
			// after validating the .env file and the process.env variables.
			this.UpdateHeaders()
			return
		}

		const data = JSON.stringify(this.config, null, "\t") + "\n"

		if(sync){
			writeFileSync(configPath, data, "utf8")
			this.SetEnv(true)
			return
		}

		return Promise.all([
			writeFile(configPath, data, "utf8"),
			this.SetEnv(false)
		])
	}
	SetEnv(sync = false){
		if(isTesting || this.isEnvSet) return

		const { config } = this
		const environmentPath = join(root, ".env")

		if(existsSync(environmentPath)){
			process.loadEnvFile(environmentPath)
		}

		const data = {
			TOKEN: process.env.TOKEN || config.cookie.csrftoken,
			USER_ID: process.env.USER_ID || config.cookie.ds_user_id,
			SESSION_ID: process.env.SESSION_ID || config.cookie.sessionid
		}

		config.cookie.csrftoken = data.TOKEN
		config.cookie.ds_user_id = data.USER_ID
		config.cookie.sessionid = data.SESSION_ID

		this.UpdateHeaders()

		let environmentContent = existsSync(environmentPath) ? readFileSync(environmentPath, "utf8") : ""

		for(const [key, value] of Object.entries(data)){
			if(!value) continue

			const environmentVariablePattern = new RegExp(String.raw`^(\s*${key}\s*=).*$`, "m")

			if(environmentVariablePattern.test(environmentContent)){
				environmentContent = environmentContent.replace(environmentVariablePattern, `$1${value}`)
			}else{
				if(environmentContent !== "" && !environmentContent.endsWith("\n")){
					environmentContent += "\n"
				}

				environmentContent += `${key}=${value}\n`
			}
		}

		this.isEnvSet = true

		if(sync) writeFileSync(environmentPath, environmentContent, "utf8")
		else return writeFile(environmentPath, environmentContent, "utf8")
	}
	UpdateHeaders(){
		const { headers, config } = this

		// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
		const { app_id, cookie } = config || {}

		const token = cookie.csrftoken

		if(token) headers["X-Csrftoken"] = cookie.csrftoken
		if(app_id) headers["X-Ig-App-Id"] = app_id

		headers.Cookie = Object.entries(cookie).map(([key, value]) => `${key}=${value || ""}`).join("; ")
	}
	/**
	 * @param {Pick<import("./typings/index.d.ts").Options,
	 * 	| "highlights"
	 * 	| "withThumbs"
	 * 	| "timeline"
	 * 	| "stories"
	 * 	| "flatDir"
	 * 	| "hcover"
	 * 	| "output"
	 * 	| "debug"
	 * 	| "limit"
	 * > & Required<Pick<import("./typings/index.d.ts").Options, "output">>} data
	 */
	async Init({
		highlights,
		withThumbs,
		timeline,
		stories,
		flatDir,
		hcover,
		output,
		debug,
		limit
	}){
		log("Initializing")

		this.debug = debug
		this.flatDir = flatDir
		this.withThumbs = withThumbs

		api.enableRequestLogs = debug

		if(isNumber(limit)) this.limit = Number(limit)

		if(!this.usernames.length){
			throw "There are no valid usernames"
		}

		this.SetConfig()

		await this.CheckServerConfig()

		// TODO: Check if user is logged in

		let errored = 0

		for(const username of this.usernames){
			const userId = await this.GetUserId(username)

			if(this.debug) debugLog(`User '${username}' has ID: ${userId}`)

			try{
				if(!userId) throw new Error(`Failed to get user ID: ${username}`)

				// TODO: Check whether the account is private and logged in user has no access
			}catch(error){
				log(error)
				errored++
				continue
			}

			log(`Downloading contents from user: ${username}, id: ${userId}`)

			const folder = join(output, username)

			const results = await Promise.allSettled([
				timeline && this.DownloadTimeline(username, folder, this.limit),
				highlights && this.DownloadHighlights(userId, folder, hcover, this.limit, username),
				stories && this.DownloadStories(userId, folder, this.limit, username)
			])

			let resultsErrored = 0

			for(const result of results){
				if(result.status === "rejected"){
					const { reason } = result
					if(reason instanceof Error) reason.stack = `Failed to download user's content: ${username}`
					log(reason)
					resultsErrored++
				}
			}

			// If no content was downloaded
			if(resultsErrored === results.length) errored++
		}

		// If all downloads failed
		if(errored === this.usernames.length) process.exitCode = 1
	}
	/** @param {string} username */
	GetUserProfileLink(username){
		return /** @type {const} */ (`${BASE_URL}/${username}/`)
	}
	/** @param {string} username */
	async GetUserId(username){
		const url = this.GetUserProfileLink(username)

		try{
			/** @type {import("axios").AxiosResponse<string>} */
			const { data } = await this.Request(url, "GET", {
				headers: {
					Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
					Cookie: undefined,
					Dpr: "1",
					Priority: "u=0, i",
					"Sec-Fetch-Dest": "document",
					"Sec-Fetch-Mode": "navigate",
					"Sec-Fetch-Site": "none",
					"Sec-Fetch-User": "?1",
					"X-Csrftoken": undefined,
					"X-Ig-App-Id": undefined
				},
				responseType: "text",
				maxRedirects: 0
			})

			return findRegexArray(data, userIdRegexArray) || null
		}catch(error){
			if(this.debug) debugLog(error)
			throw new Error(`Failed to get user ID (${username})`, { cause: error })
		}
	}
	/**
	 * @param {string} username
	 * @param {string} [after]
	 * @param {number} [count]
	 */
	async GetTimeline(username, after, count = 12){
		const { fb_dtsg } = this.config

		/** @type {import("axios").AxiosResponse<import("./typings/api.js").QueryTimelineAPIResponse>} */
		const response = await this.Request(API_QUERY, "POST", {
			data: new URLSearchParams({
				dpr: "1",
				fb_dtsg: /** @type {string} */ (fb_dtsg),
				variables: JSON.stringify({
					data: {
						count,
						include_reel_media_seen_timestamp: true,
						include_relationship_info: true,
						latest_besties_reel_media: true,
						latest_reel_media: true
					},
					username,
					...(after ? {
						after,
						before: null,
						first: count,
						last: null
					} : undefined),
					__relay_internal__pv__PolarisMultiCaptionCarouselEnabledrelayprovider: true,
					__relay_internal__pv__PolarisShortDramaEnabledrelayprovider: false,
					__relay_internal__pv__PolarisReelsRecoDebugOverlayEnabledrelayprovider: false
				}),
				server_timestamps: "true",
				fb_api_caller_class: "RelayModern",
				fb_api_req_friendly_name: "PolarisProfilePostsQuery",
				doc_id: "28991540097136703"
			}),
			headers: {
				Accept: "*/*",
				Priority: "u=1, i",
				Referer: this.GetUserProfileLink(username),
				"Content-Type": "application/x-www-form-urlencoded",
				"Sec-Fetch-Dest": "empty",
				"Sec-Fetch-Mode": "cors",
				"Sec-Fetch-Site": "same-origin",
				"X-Fb-Friendly-Name": "PolarisProfilePostsQuery",
				"X-Root-Field-Name": "xdt_api__v1__feed__user_timeline_graphql_connection"
			},
			responseType: "json"
		})

		return response.data.data.xdt_api__v1__feed__user_timeline_graphql_connection
	}
	/**
	 * @param {string} user_id
	 * @param {string} [username]
	 */
	async GetHighlights(user_id, username){
		const { config } = this
		const { fb_dtsg } = config

		/** @type {import("axios").AxiosResponse<import("./typings/api.js").QueryHighlightsAPIResponse>} */
		const response = await this.Request(API_QUERY, "POST", {
			data: new URLSearchParams({
				dpr: "1",
				fb_dtsg: /** @type {string} */ (fb_dtsg),
				fb_api_caller_class: "RelayModern",
				fb_api_req_friendly_name: "PolarisProfileStoryHighlightsTrayContentQuery",
				variables: JSON.stringify({ user_id }),
				server_timestamps: "true",
				doc_id: "36997000523232338"
			}),
			headers: {
				Accept: "*/*",
				Priority: "u=1, i",
				Referer: username ? this.GetUserProfileLink(username) : BASE_URL + "/",
				"Content-Type": "application/x-www-form-urlencoded",
				"Sec-Fetch-Dest": "empty",
				"Sec-Fetch-Mode": "cors",
				"Sec-Fetch-Site": "same-origin",
				"X-Fb-Friendly-Name": "PolarisProfileStoryHighlightsTrayContentQuery"
			},
			responseType: "json"
		})

		try{
			const { cookie: { sessionid } } = config

			if(!sessionid || sessionid === '""'){
				throw "GetHighlights: Unauthenticated or login session expired"
			}

			const { data: { highlights } } = response.data

			return highlights.edges.map(({ node }) => node)
		}catch(error){
			if(typeof error === "string") throw new Error(error)

			throw new Error(`Failed to get user (${username || user_id}) highlights`, {
				cause: /** @type {Error} */ (error).message.replace(/\[?Error\]?:? ?/, "")
			})
		}
	}
	/**
	 * @param {import("./typings/api.js").HighlightId[]} reelsIds
	 * @param {string} [username]
	 */
	async GetHighlightsContents(reelsIds, username){
		const { fb_dtsg } = this.config
		const friendlyName = "PolarisStoriesV3HighlightsPageQuery"

		/**
		 * @type {import("axios").AxiosResponse<
		 * 	| import("./typings/api.js").HighlightsAPIResponse
		 * 	| import("./typings/api.js").GraphAPIResponseError
		 * >
		 * } */
		const response = await this.Request(API_QUERY, "POST", {
			data: new URLSearchParams({
				dpr: "1",
				fb_dtsg: /** @type {string} */ (fb_dtsg),
				fb_api_caller_class: "RelayModern",
				fb_api_req_friendly_name: friendlyName,
				variables: JSON.stringify({
					initial_reel_id: reelsIds[0],
					reel_ids: reelsIds,
					first: reelsIds.length,
					last: 2,
					__relay_internal__pv__PolarisCommunityNoteStoriesLabelEnabledrelayprovider: true
				}),
				server_timestamps: "true",
				doc_id: "28325328583775973"
			}),
			headers: {
				Accept: "*/*",
				Priority: "u=1, i",
				Referer: username ? this.GetUserProfileLink(username) : BASE_URL + "/",
				"Content-Type": "application/x-www-form-urlencoded",
				"Sec-Fetch-Dest": "empty",
				"Sec-Fetch-Mode": "cors",
				"Sec-Fetch-Site": "same-origin",
				"X-Fb-Friendly-Name": friendlyName,
				"X-Root-Field-Name": "xdt_api__v1__feed__reels_media__connection"
			},
			responseType: "json"
		})

		const { xdt_api__v1__feed__reels_media__connection: feed } = response.data.data || {}

		if(!feed){
			const { errors } = /** @type {import("./typings/api.js").GraphAPIResponseError} */ (response.data)

			throw new Error(`Error downloading highlights (${errors[0].severity})`)
		}

		if(this.debug) debugLog("GetHighlightsContents:", JSON.stringify(feed, undefined, 2))

		return feed.edges.map(({ node }) => node)
	}
	/**
	 * @param {`${number}`} userId
	 * @param {string} [username]
	 */
	async GetStories(userId, username){
		const { fb_dtsg } = this.config
		const friendlyName = "PolarisStoriesV3ReelPageStandaloneQuery"

		/** @type {import("axios").AxiosResponse<import("./typings/api.js").QueryStoriesAPIResponse>} */
		const response = await this.Request(API_QUERY, "POST", {
			data: new URLSearchParams({
				dpr: "1",
				fb_dtsg: /** @type {string} */ (fb_dtsg),
				fb_api_caller_class: "RelayModern",
				fb_api_req_friendly_name: friendlyName,
				variables: JSON.stringify({
					reel_ids_arr: [userId],
					__relay_internal__pv__PolarisCommunityNoteStoriesLabelEnabledrelayprovider: true
				}),
				server_timestamps: "true",
				doc_id: "29170422829314651"
			}),
			headers: {
				Accept: "*/*",
				Priority: "u=1, i",
				Referer: username ? this.GetUserProfileLink(username) : BASE_URL + "/",
				"Content-Type": "application/x-www-form-urlencoded",
				"Sec-Fetch-Dest": "empty",
				"Sec-Fetch-Mode": "cors",
				"Sec-Fetch-Site": "same-origin",
				"X-Fb-Friendly-Name": friendlyName,
				"X-Root-Field-Name": "xdt_api__v1__feed__reels_media"
			},
			responseType: "json"
		})

		if(this.debug) debugLog("GetStories:", JSON.stringify(response.data, undefined, 2))

		const reelsMedia = response.data.data?.xdt_api__v1__feed__reels_media?.reels_media

		return reelsMedia?.length ? reelsMedia.find(({ id }) => id === userId) ?? reelsMedia[0] : null
	}
	/**
	 * @param {string} user_id
	 * @param {string} folder
	 * @param {boolean} [hcover]
	 * @param {number} [limit]
	 * @param {string} [username]
	 */
	async DownloadHighlights(user_id, folder, hcover, limit = Infinity, username){
		const highlights = await this.GetHighlights(user_id, username)

		const highlightsMap = new Map(highlights.map((reel) => [reel.id, reel]))

		let hasHighlights = Boolean(highlights.length)
		let count = 0

		while(highlights.length && limit > count){
			const ids = highlights.splice(0, 10).map(({ id }) => id)
			const highlightsContents = await this.GetHighlightsContents(ids, username)

			// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
			if(!highlightsContents) throw new Error("No highlights found. The request might have been forbidden")

			if(!highlightsContents.length){
				hasHighlights = false
				break
			}

			for(const { id, items, title } of highlightsContents){
				if(count > limit) throw new Error("Unexpected error")

				log(`Downloading highlight: '${title}' (${id.substring(id.indexOf(":") + 1)})`)

				const targetDir = this.flatDir ? folder : join(folder, "highlights", sanitizeFilename(title))

				if(items.length){
					await mkdir(targetDir, { recursive: true })
				}

				const shouldDownloadCover = hcover && highlightsMap.has(id)
				let coverUrl

				if(shouldDownloadCover){
					const { cropped_image_version: { url } } = /** @type {typeof highlights[number]} */ (highlightsMap.get(id)).cover_media
					coverUrl = url
				}

				const data = { count, limit }
				const { urls, limited } = await this.DownloadItems(items, targetDir, data, username)

				count = data.count

				// Might not download cover if limit is set
				if(shouldDownloadCover && coverUrl && !urls.has(coverUrl) && !(count === limit || limited)){
					const coverFilename = getURLFilename(coverUrl)
					const filenames = Array.from(urls).map(getURLFilename)

					if(!filenames.includes(coverFilename)){
						count++

						try{
							await this.Download(coverUrl, targetDir, new Date)
						}catch(error){
							log(error)
						}
					}
				}

				if(limited) break
			}
		}

		if(hasHighlights){
			if(count === 0) log("No content found in the highlights")
		}else log("No highlights found")
	}
	/**
	 * @param {string} userId
	 * @param {string} folder
	 * @param {number} [limit]
	 * @param {string} [username]
	 */
	async DownloadStories(userId, folder, limit = Infinity, username){
		const results = await this.GetStories(/** @type {`${number}`} */ (userId), username)

		// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
		if(!results?.items?.length) return log("No stories found")

		const { items: stories } = results

		log("Downloading stories")

		const targetDir = this.flatDir ? folder : join(folder, "stories")

		await mkdir(targetDir, { recursive: true })

		let count = 0

		while(stories.length && limit > count){
			const items = stories.splice(0, 10)
			const data = { count, limit }

			const { limited } = await this.DownloadItems(items, targetDir, data, username)

			count = data.count

			if(limited) break
		}
	}
	/**
	 * @param {string} username
	 * @param {string} folder
	 * @param {number} [limit]
	 */
	async DownloadTimeline(username, folder, limit = Infinity){
		/** @type {string | undefined} */
		let lastId
		let first = true
		let count = 0
		let hasMore = true

		while(hasMore && limit > count){
			const { edges, page_info } = await this.GetTimeline(username, lastId, this.queue.limit)

			if(first){
				first = false

				if(edges.length) log("Downloading timeline")
				else break
			}

			const targetDir = this.flatDir ? folder : join(folder, "timeline")

			await mkdir(targetDir, { recursive: true })

			const data = { count, limit }
			const { limited } = await this.DownloadItems(edges.map(({ node }) => node), targetDir, data, username)

			count = data.count

			if(limited) break

			hasMore = page_info.has_next_page
			lastId = page_info.end_cursor
		}

		if(count === 0) log("No content found in timeline")
	}
	/**
	 * @param {(import("./typings/api.js").FeedItem | import("./typings/api.js").GraphTimelineMedia | import("./typings/api.js").GraphHighlightsMedia | import("./typings/api.js").GraphReelsMedia)[]} items
	 * @param {string} folder
	 * @param {{ count: number, limit: number }} [data]
	 * @param {string} [_username]
	 */
	async DownloadItems(items, folder, data, _username){
		const { withThumbs } = this

		/** @type {Map<string, Date>} */
		const urls = new Map

		/** @type {Map<string, string>} */
		const folders = new Map

		const shouldLimit = data && typeof data.limit === "number"

		if(shouldLimit && !data.limit) return {
			urls: /** @type {Set<string>} */ (new Set),
			limited: true
		}

		/** @type {boolean} */
		let limited = false

		/** @type {string | null | undefined} */
		let ffmpegPath

		/**
		 * @param {Pick<typeof items[number], "video_versions" | "image_versions2">} item
		 * @param {Date} date
		 * @param {string} folder
		 */
		const queueItemContentDownload = async (item, date, folder) => {
			if(ffmpegPath === undefined){
				ffmpegPath = await which("ffmpeg", { nothrow: true })
			}

			const shouldDownloadStaticVideo = !!ffmpegPath && withThumbs && "video_versions" in item && item.video_versions && item.image_versions2.candidates[0].width === 640

			if(shouldDownloadStaticVideo){
				try{
					const imagePath = join(folder, `${parse(getURLFilename(item.image_versions2.candidates[0].url)).name}_static.jpg`)

					if(!(await exists(imagePath))){
						const videoURL = /** @type {import("./typings/api.js").VideoVersion[]} */ (item.video_versions)[0].url
						const videoFilename = getURLFilename(videoURL)
						const videoPath = join(folder, videoFilename)

						// Avoid multiple requests to download video
						if(!(await exists(videoPath))){
							const file = createWriteStream(videoPath)

							/** @type {import("axios").AxiosResponse<import("stream").PassThrough>} */
							const { data } = await this.Request(videoURL, "GET", {
								headers: {
									Accept: "*/*",
									Priority: "u=1, i",
									Cookie: undefined,
									Pragma: "no-cache",
									Referer: BASE_URL + "/",
									"Cache-Control": "no-cache",
									"Sec-Fetch-Dest": "empty",
									"Sec-Fetch-Mode": "cors",
									"Sec-Fetch-Site": "cross-site",
									"X-Csrftoken": undefined,
									"X-Ig-App-Id": undefined
								},
								responseType: "stream"
							})

							await new Promise((resolve, reject) => {
								file.on("close", async () => {
									try{
										await utimes(videoPath, date, date)
										resolve(videoPath)
									}catch(error){
										reject(error)
									}
								})

								file.on("error", reject)

								data.pipe(file)
							})
						}

						/* eslint-disable @stylistic/array-element-newline */
						const ffmpegSimilarFramesProcess = spawn(/** @type {string} */ (ffmpegPath), [
							"-i", "pipe:3",
							"-vf", "mpdecimate",
							"-f", "null",
							"-"
						], {
							windowsHide: true,
							stdio: [
								"ignore", "pipe", "pipe",
								"pipe"
							]
						})
						/* eslint-enable @stylistic/array-element-newline */

						/** @type {Buffer[]} */
						const similarFramesChunks = [];

						/** @type {import("stream").Readable} */ (ffmpegSimilarFramesProcess.stderr).on("data", (chunk) => similarFramesChunks.push(chunk))

						createReadStream(videoPath).pipe(/** @type {NodeJS.WritableStream} */ (ffmpegSimilarFramesProcess.stdio[3]))

						ffmpegSimilarFramesProcess.on("close", (code) => {
							if(code !== 0) return

							const result = Buffer.concat(similarFramesChunks).toString().trim()
							const similarFramesSize = Number(/** @type {RegExpMatchArray} */ (result.match(/frame=\s*(\d+)/))[1])

							// Static video
							/* eslint-disable @stylistic/array-element-newline */
							if(similarFramesSize !== 0 && similarFramesSize < 300){
								const ffmpegProcess = spawn(/** @type {string} */ (ffmpegPath), [
									"-hide_banner",
									"-loglevel", "error",
									"-i", "pipe:3",
									"-vf", "fps=1",
									"-vcodec", "png",
									"-f", "image2pipe",
									"pipe:4"
								], {
									windowsHide: true,
									stdio: [
										"ignore", "pipe", "pipe",
										"pipe", "pipe"
									]
								})
								/* eslint-enable @stylistic/array-element-newline */

								/** @type {Buffer[]} */
								const framesChunks = [];

								/** @type {import("stream").Readable} */ (ffmpegProcess.stdio[4]).on("data", (chunk) => framesChunks.push(chunk))

								createReadStream(videoPath).pipe(/** @type {NodeJS.WritableStream} */ (ffmpegProcess.stdio[3]))

								ffmpegProcess.on("close", async (code) => {
									if(code !== 0) return

									const framesBuffer = Buffer.concat(framesChunks)
									const frames = splitPNGFrames(framesBuffer)
										.sort((a, b) => b.byteLength - a.byteLength)

									if(frames.length){
										const image = await sharp(frames[0])
											.jpeg({
												force: true,
												quality: 90,
												progressive: true,
												chromaSubsampling: "4:4:4"
											})
											.toBuffer()

										await writeFile(imagePath, image)
										utimes(imagePath, date, date)
									}
								})
							}
						})
					}
				}catch(error){
					log(new Error("Failed to extract static video frame", { cause: error }))
				}
			}

			for(const url of [
				getCorrectContent(item)[0].url,
				withThumbs && !shouldDownloadStaticVideo && item.video_versions?.[0] && item.image_versions2.candidates[0].url
			].filter(Boolean)){
				urls.set(url, date)
				folders.set(url, folder)

				if(data) data.count++
			}
		}

		/**
		 * @param {NonNullable<import("./typings/api.js").FeedItem["carousel_media"]>} carousel_media
		 * @param {Date} date
		 * @param {string} folder
		 */
		async function queueCarouselDownload(carousel_media, date, folder){
			for(const media of carousel_media){
				if(shouldLimit && data.count >= data.limit){
					limited = true
					break
				}

				await queueItemContentDownload(media, date, folder)
			}
		}

		for(const item of items){
			if(shouldLimit && data.count >= data.limit){
				limited = true
				break
			}

			const date = new Date(item.taken_at * 1000)

			if(item.carousel_media_count){
				const target_dir = this.flatDir ? folder : join(folder, "carousel", item.pk)

				const carousel_media = /** @type {NonNullable<typeof item.carousel_media>} */ (item.carousel_media)

				if(carousel_media.length){
					await mkdir(target_dir, { recursive: true })
				}

				await queueCarouselDownload(carousel_media, date, target_dir)

				// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
				if(limited) break

				continue
			}

			await queueItemContentDownload(item, date, folder)
		}

		await Promise.all(Array.from(urls, async ([url, date]) => {
			try{
				const filename = getURLFilename(url)

				await this.Download(url, folders.get(url) || folder, date, filename, {
					headers: {
						...(filename.endsWith(".mp4") ? {
							Accept: "*/*",
							Priority: "u=1, i",
							"Sec-Fetch-Dest": "empty"
						} : {
							Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
							Priority: "i",
							"Sec-Fetch-Dest": "image"
						}),
						Dnt: "1",
						Cookie: undefined,
						Pragma: "no-cache",
						Referer: BASE_URL + "/",
						"Cache-Control": "no-cache",
						"Sec-Ch-Prefers-Color-Scheme": undefined,
						"Sec-Ch-Ua-Full-Version-List": undefined,
						"Sec-Ch-Ua-Model": undefined,
						"Sec-Ch-Ua-Platform-Version": undefined,
						"Sec-Fetch-Mode": "cors",
						"Sec-Fetch-Site": "cross-site",
						"X-Csrftoken": undefined,
						"X-Ig-App-Id": undefined
					}
				})
			}catch(error){
				log(error instanceof Error ? error : new Error(String(error)))
				urls.delete(url)
			}
		}))

		return {
			urls: new Set(urls.keys()),
			limited
		}
	}
	/**
	 * @param {string} url
	 * @param {string} folder
	 * @param {Date | number} [date]
	 * @param {string} [filename]
	 * @param {import("axios").AxiosRequestConfig} [config]
	 * @returns {Promise<string | undefined>}
	 */
	async Download(url, folder, date = new Date, filename = "", config = {}){
		if(!filename) filename = getURLFilename(url)

		const { name, ext } = parse(filename)

		const path = join(folder, filename)

		// Skip re-download of already downloaded content
		if(await exists(path) || ((ext === ".webp" || ext === ".heic") && await exists(join(folder, `${path}.jpg`)))){
			return path
		}

		const mimeType = mime.getType(ext)

		if(mimeType && /^image\/.+$/.test(mimeType)) return this.queue.add(async () => {
			Object.assign(config, { responseType: "arraybuffer" })

			/** @type {import("axios").AxiosResponse<Buffer>} */
			const response = await this.Request(url, "GET", config)
			const { data, status } = response

			if(status < 200 || status >= 300){
				log(new Error(`Request to media ${filename} failed with status ${status}`))
				return
			}

			const { format } = await sharp(data).metadata()

			const extension = format === "jpeg" ? "jpg" : format === "heif" ? "heic" : format
			const path = join(folder, `${name}.${extension}`)

			await writeFile(path, data)
			utimes(path, date, date)

			return path
		})

		return this.queue.add(async () => {
			Object.assign(config, { responseType: "stream" })

			/** @type {import("axios").AxiosResponse<import("stream").PassThrough>} */
			const { data } = await this.Request(url, "GET", config)

			return new Promise((resolve, reject) => {
				const path = join(folder, filename)
				const file = createWriteStream(path)

				file.on("close", async () => {
					try{
						await utimes(path, date, date)
						resolve(path)
					}catch(error){
						reject(error)
					}
				})

				file.on("error", reject)
				data.pipe(file)
			})
		})
	}
	/**
	 * @template T
	 * @param {string} url
	 * @param {"GET" | "POST"} [method]
	 * @param {Omit<import("axios").AxiosRequestConfig, "url" | "method">} [config]
	 */
	async Request(url, method = "GET", config = {}){
		const headers = AxiosHeaders.from(this.headers)

		if(config.headers){
			if(config.headers instanceof AxiosHeaders){
				for(const [key, value] of Object.entries(config.headers.toJSON())){
					headers.set(key, value)
				}
			}else{
				for(const [key, value] of Object.entries(config.headers)){
					if(value !== null && value !== undefined && typeof value !== "object"){
						headers.set(key, String(value))
					}
				}
			}
		}

		try{
			/** @type {import("axios").AxiosResponse<T>} */
			const response = await api({
				url,
				method,
				validateStatus: () => true,
				...config,
				headers
			})

			// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
			if(!this.config){
				this.SetConfig()
			}

			for(const cookieConfig of /** @type {import("axios").AxiosResponseHeaders} */ (response.headers).getSetCookie()){
				const semicolonIndex = cookieConfig.indexOf(";")
				const cookie = semicolonIndex === -1
					? cookieConfig
					: cookieConfig.substring(0, semicolonIndex)

				const separatorIndex = cookie.indexOf("=")
				const key = cookie.substring(0, separatorIndex)

				if(key === "th_eu_pref"){
					continue
				}

				const value = encodeURIComponent(cookie.substring(separatorIndex + 1))

				this.config.cookie[key] = value
			}

			await this.WriteConfig()

			return response
		}catch(error){
			throw error instanceof Error ? new Error(error.name.replace(/\[?Error\]?:? ?/, ""), { cause: error.message }) : error
		}
	}
	async CheckServerConfig(){
		const { config } = this

		const OVERLAP_SIZE = 1024

		/** @type {import("axios").AxiosResponse<import("stream").Readable>} */
		const response = await this.Request("/", "GET", {
			responseType: "stream"
		})

		/** @type {string | undefined} */
		let appId

		/** @type {string | undefined} */
		let fbDtsg

		let tail = ""

		const stream = new PassThrough({
			highWaterMark: 128 * 1024
		})

		await /** @type {Promise<void>} */ (new Promise((resolve, reject) => {
			stream.on("data", (/** @type {Buffer} */ chunk) => {
				const currentWindow = tail + chunk.toString("utf8")

				if(!appId){
					const match = currentWindow.match(/"X-IG-App-ID":"(\d+)"/)
					appId = match?.at(1)
				}

				if(!fbDtsg){
					const match = currentWindow.match(/"DTSGInitData",\[\],\{"token":"([-\w:]+)"/)
					fbDtsg = match?.at(1)
				}

				tail = currentWindow.length >= OVERLAP_SIZE
					? currentWindow.slice(-OVERLAP_SIZE)
					: currentWindow

				if(appId && fbDtsg){
					// response.data.destroy()
					resolve()
				}
			})

			stream.on("end", resolve)

			stream.on("error", (/** @type {NodeJS.ErrnoException} */ err) => {
				if(err.code === "ERR_STREAM_DESTROYED"){
					if(this.debug) debugLog("CheckServerConfig: ERR_STREAM_DESTROYED")
					resolve()
					return
				}

				reject(err)
			})

			response.data.pipe(stream)
		}))

		if(appId){
			config.app_id = appId
		}else if(isTesting || !config.app_id){
			throw new Error("App ID was not found")
		}

		if(fbDtsg){
			config.fb_dtsg = fbDtsg
		}else if(isTesting || !config.fb_dtsg){
			throw new Error("fb_dtsg was not found")
		}

		this.UpdateHeaders()
	}
}
