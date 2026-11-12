export interface Config {
	fb_dtsg?: string
	app_id?: string
	cookie: {
		[key: string]: string
	}
}

export interface Options {
	highlights: boolean
	withThumbs: boolean
	timeline: boolean
	flatDir: boolean
	stories: boolean
	hcover: boolean
	output?: string
	debug: boolean
	force: boolean
	limit?: string
	queue: 12 | string
}
