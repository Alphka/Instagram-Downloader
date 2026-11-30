// cspell:ignore eligiblity
type AdditionalCandidates<T extends ImageVersion | VideoVersion> = {
	igtv_first_frame: T
	first_frame: T
	smart_frame: T | null
}

export interface MediaVersion {
	height: number
	width: number
	url: string
}

export interface ImageVersion extends MediaVersion {}

export interface VideoVersion extends MediaVersion {
	type: number
	id: string
}

export interface GenericUser {
	profile_grid_display_type: "default"
	profile_pic_url: string | null
	profile_pic_id: string
	is_verified: boolean
	is_private: boolean
	full_name: string
	username: string | null
	pk_id: string
	id: `${number}` | null
	pk: string
}

type APIStatus = "ok" | "fail"

export interface FeedItem {
	coauthor_producer_can_see_organic_insights?: boolean
	is_visual_reply_commenter_notice_enabled: boolean
	original_media_has_visual_reply_media: boolean
	is_organic_product_tagging_eligible: boolean
	commerce_integrity_review_decision: null
	inline_composer_display_condition?: "impression_trigger"
	hide_view_all_comment_entrypoint?: boolean
	max_num_visible_preview_comments: number
	can_view_more_preview_comments?: boolean
	like_and_view_counts_disabled: boolean
	third_party_downloads_enabled: boolean
	profile_grid_control_enabled: boolean
	video_subtitles_confidence: number
	can_see_insights_as_brand: boolean
	clips_tab_pinned_user_ids: string[]
	comment_threading_enabled: boolean
	ig_media_sharing_disabled: boolean
	integrity_review_decision: "pending"
	comment_inform_treatment: {
		should_have_inform_treatment: boolean
		text: string
		url: string | null
		action_type: null
	}
	organic_tracking_token: string
	accessibility_caption?: string
	comment_likes_enabled: boolean
	sharing_friction_info: {
		should_have_sharing_friction: boolean
		bloks_app_url: null
		sharing_friction_payload: null
	}
	carousel_media_count?: number
	commerciality_status: "not_commercial"
	has_delayed_metadata: boolean
	show_shop_entrypoint: boolean
	facepile_top_likers: any[]
	is_paid_partnership: boolean
	media_cropping_info: MediaCroppingInfo
	number_of_qualities: number
	video_dash_manifest?: string
	can_viewer_reshare: boolean
	coauthor_producers?: {
		pk: string
		pk_id: string
		username: string
		full_name: string
		is_private: boolean
		is_verified: boolean
		profile_pic_id: string
		profile_pic_url: string
	}[]
	is_in_profile_grid: boolean
	should_request_ads: boolean
	caption_is_edited: boolean
	comments_disabled?: boolean
	has_more_comments: boolean
	client_cache_key: string
	device_timestamp: number
	has_shared_to_fb: number
	is_dash_eligible: number
	is_unified_video: boolean
	preview_comments?: GenericUser[]
	can_viewer_save: boolean
	image_versions2: {
		candidates: ImageVersion[]
		additional_candidates?: AdditionalCandidates<ImageVersion>
		scrubber_spritesheet_info_candidates: {
			default: {
				file_size_kb: number
				max_thumbnails_per_sprite: number
				rendered_width: number
				sprite_height: number
				sprite_urls: string[]
				sprite_width: number
				thumbnail_duration: number
				thumbnail_height: number
				thumbnail_width: number
				thumbnails_per_row: number
				total_thumbnail_num_per_sprite: number
				video_length: number
			}
		}
	}
	original_height?: number
	carousel_media?: {
		id: string
		media_type: number
		image_versions2: {
			candidates: {
				width: number
				height: number
				url: string
			}[]
		}
		original_width: number
		original_height: number
		accessibility_caption?: string
		pk: string
		carousel_parent_id: string
		usertags?: {
			in: {
				user: {
					pk: string
					pk_id: string
					username: string
					full_name: string
					is_private: boolean
					is_verified: boolean
					profile_pic_url: string
					profile_pic_id?: string
				}
				position: number[]
				start_time_in_video_in_sec: any
				duration_in_video_in_sec: any
			}[]
		}
		commerciality_status: string
		sharing_friction_info: {
			should_have_sharing_friction: boolean
			bloks_app_url: any
			sharing_friction_payload: any
		}
		video_versions?: {
			type: number
			width: number
			height: number
			url: string
			id: string
		}[] | null
		video_duration?: number
		is_dash_eligible?: number
		video_dash_manifest?: string
		video_codec?: string
		number_of_qualities?: number
	}[]
	clips_metadata?: ClipsMetadata
	deleted_reason: number
	is_artist_pick: boolean
	music_metadata: null
	original_width?: number
	video_duration?: number
	video_versions?: VideoVersion[]
	comment_count: number
	photo_of_you: boolean
	product_type: "clips"
	filter_type: number
	video_codec?: string
	like_count: number
	media_type: number
	play_count: number
	top_likers: any[]
	view_count: number
	has_audio?: boolean
	has_liked: boolean
	comments?: {
		pk: string
		user_id: string
		text: string
		type: number
		created_at: number
		created_at_utc: number
		content_type: string
		status: string
		bit_flags: number
		did_report_as_spam: boolean
		share_enabled: boolean
		user: {
			pk: string
			pk_id: string
			username: string
			full_name: string
			is_private: boolean
			is_verified: boolean
			profile_pic_id: string
			profile_pic_url: string
			fbid_v2: string
		}
		is_covered: boolean
		is_ranked_comment: boolean
		media_id: string
		has_liked_comment: boolean
		comment_like_count: number
		private_reply_status: number
		has_translation?: boolean
		parent_comment_id?: string
	}[]
	location?: {
		pk: string
		short_name: string
		facebook_places_id: string
		external_source: string
		name: string
		address: string
		city: string
		has_viewer_saved: boolean
		lng: number
		lat: number
		is_eligible_for_guides: boolean
	}
	taken_at: number
	usertags?: {
		in: {
			user: GenericUser
			position: number[]
			start_time_in_video_in_sec: null
			duration_in_video_in_sec: null
		}[]
	}
	caption: Caption | null
	code: string
	user: GenericUser & {
		has_anonymous_profile_picture: boolean
		fan_club_info: {
			fan_club_id: null
			fan_club_name: null
			is_fan_club_referral_eligible: null
			fan_consideration_page_revamp_eligiblity: null
			is_fan_club_gifting_eligible: null
		}
		transparency_product_enabled: boolean
		is_favorite: boolean
		is_unpublished: boolean
		account_badges: any[]
		latest_reel_media: number
	}
	lat?: number
	lng?: number
	id: string
	pk: string
}

export interface PreviewComment {
	private_reply_status: number
	comment_like_count: number
	did_report_as_spam: boolean
	has_liked_comment: boolean
	is_ranked_comment: boolean
	parent_comment_id?: string
	has_translation?: boolean
	created_at_utc: number
	share_enabled: boolean
	content_type: string
	created_at: number
	is_covered: boolean
	bit_flags: number
	media_id: string
	user_id: string
	status: string
	text: string
	type: number
	user: GenericUser & {
		fbid_v2: string
	}
	pk: string
}

export interface ClipsMetadata {
	disable_use_in_clips_client_cache: boolean
	professional_clips_upsell_type: number
	is_public_chat_welcome_video: boolean
	viewer_interaction_settings: null
	clips_creation_entry_point: "feed"
	asset_recommendation_info: null
	content_appreciation_info: {
		enabled: boolean
	}
	contextual_highlight_info: null
	branded_content_tag_info: {
		can_add_tag: boolean
	}
	is_fan_club_promo_video: boolean
	merchandising_pill_info: null
	reels_on_the_rise_info: null
	additional_audio_info: {
		additional_audio_username: null
		audio_reattribution_info: {
			should_allow_restore: boolean
		}
	}
	breaking_content_info: null
	breaking_creator_info: null
	original_sound_info: {
		audio_asset_id: string
		music_canonical_id: string | null
		progressive_download_url: string
		duration_in_ms: number
		dash_manifest: string
		ig_artist: GenericUser
		should_mute_audio: boolean
		hide_remixing: boolean
		original_media_id: string
		time_created: number
		original_audio_title: string
		consumption_info: {
			is_bookmarked: boolean
			should_mute_audio_reason: string
			is_trending_in_clips: boolean
			should_mute_audio_reason_type: null
			display_media_id: null
		}
		can_remix_be_shared_to_fb: boolean
		formatted_clips_media_count: null
		allow_creator_to_rename: boolean
		audio_parts: any[]
		is_explicit: boolean
		original_audio_subtype: "default"
		is_audio_automatically_attributed: boolean
		is_reuse_disabled: boolean
		is_xpost_from_fb: boolean
		xpost_fb_creator_info: null
		nft_info: null
	}
	audio_ranking_info: {
		best_audio_cluster_id: string
	}
	music_canonical_id: string
	achievements_info: {
		show_achievements: boolean
		num_earned_achievements: null
	}
	show_achievements: boolean
	is_shared_to_fb: boolean
	challenge_info: null
	featured_label: null
	shopping_info: null
	template_info: null
	mashup_info: {
		mashups_allowed: boolean
		can_toggle_mashups_allowed: boolean
		has_been_mashed_up: boolean
		formatted_mashups_count: null
		original_media: null
		privacy_filtered_mashups_media_count: null
		non_privacy_filtered_mashups_media_count: null
		mashup_type: null
		is_creator_requesting_mashup: boolean
		has_nonmimicable_additional_audio: boolean
	}
	audio_type: "original_sounds"
	music_info: null
	show_tips: boolean
	nux_info: null
}

export interface MediaCroppingInfo {
	square_crop: {
		crop_left: number
		crop_right: number
		crop_top: number
		crop_bottom: number
	}
}

export interface Caption {
	private_reply_status: number
	did_report_as_spam: boolean
	is_ranked_comment: boolean
	has_translation?: boolean
	created_at_utc: number
	share_enabled: boolean
	content_type: string
	created_at: number
	is_covered: boolean
	bit_flags: number
	media_id: string
	user_id: string
	status: string
	text: string
	type: number
	user: GenericUser & {
		fbid_v2: string
	}
	pk: string
}

export interface Reel {
	latest_reel_media: number
	has_pride_media: boolean
	expiring_at: number
	__typename: "GraphReel"
	owner: ReelOwner
	seen: number | null
	user: ReelUser
	id: `${number}`
}

export interface ReelChainNode {
	has_requested_viewer: boolean
	restricted_by_viewer: boolean
	requested_by_viewer: boolean
	followed_by_viewer: boolean
	has_blocked_viewer: boolean
	blocked_by_viewer: boolean
	profile_pic_url: string
	follows_viewer: boolean
	is_verified: boolean
	is_private: boolean
	full_name: string
	username: string
	id: `${number}`
}

export interface ReelUser extends Pick<Partial<HighlightUser>, "pk" | "is_private" | "interop_messaging_user_fbid"> {
	profile_pic_url: string | null
	username: string | null
	id: string | null
}

export interface ReelOwner extends ReelUser {
	__typename: "GraphUser"
}

export interface QueryHighlightsAPIResponse {
	extensions: {
		is_final: boolean
	}
	status: APIStatus
	data: {
		highlights: {
			edges: {
				node: {
					id: HighlightId
					title: "pictures"
					cover_media: {
						cropped_image_version: {
							url: string
						}
					}
					user: {
						username: string
						id: string | null
					}
					__typename: "XDTReelDict"
				}
				cursor: string
			}[]
			page_info: {
				end_cursor: string
				has_previous_page: boolean
				has_next_page: boolean
			}
		}
	}
}

export interface GraphTimelineMedia {
	main_feed_carousel_starting_media_id: null
	profile_grid_thumbnail_fitting_style: string
	commenting_disabled_for_viewer: null
	open_carousel_submission_state: null
	like_and_view_counts_disabled: boolean
	boost_unavailable_identifier: null
	hidden_likes_string_variant: number
	feed_recs_demotion_control: null
	invited_coauthor_producers: any[]
	can_see_insights_as_brand: boolean
	ig_media_sharing_disabled: boolean
	wearable_attribution_info: null
	boost_unavailable_reason: null
	timeline_pinned_user_ids: string[]
	all_previous_submitters: null
	clips_attribution_info: null
	organic_tracking_token: string
	accessibility_caption?: string | null
	feed_demotion_control: null
	sharing_friction_info: FeedItem["sharing_friction_info"]
	carousel_media_count?: FeedItem["carousel_media_count"]
	saved_collection_ids: null
	facepile_top_likers: any[]
	follow_hashtag_info: null
	is_paid_partnership: boolean
	media_cropping_info?: FeedItem["media_cropping_info"]
	number_of_qualities: number
	video_dash_manifest?: string
	can_viewer_reshare: boolean
	carousel_parent_id: null
	coauthor_producers?: FeedItem["coauthor_producers"]
	crosspost_metadata: {
		is_feedback_aggregated: null
	}
	logging_info_token: null
	media_overlay_info: null
	previous_submitter: null
	caption_is_edited: boolean
	comments_disabled?: FeedItem["comments_disabled"]
	has_viewer_saved?: boolean
	inventory_source: null
	is_dash_eligible: number
	image_versions2: FeedItem["image_versions2"]
	original_height?: number
	affiliate_info: null
	boosted_status: null
	carousel_media?: FeedItem["carousel_media"]
	clips_metadata: FeedItem["clips_metadata"]
	original_width?: number
	social_context: null
	upcoming_event: null
	video_versions?: VideoVersion[]
	comment_count: number
	fb_like_count: null
	photo_of_you?: boolean
	product_type: FeedItem["product_type"]
	sponsor_tags: null
	can_reshare: null
	display_uri: null
	__typename: string
	like_count: number
	thumbnails: null
	top_likers: any[]
	view_count?: number
	has_audio?: boolean
	has_liked: boolean
	story_cta: null
	audience: null
	comments?: FeedItem["comments"]
	headline: null
	location?: FeedItem["location"]
	taken_at: number
	usertags?: FeedItem["usertags"]
	caption: Caption | null
	explore: null
	is_seen: null
	preview: null
	ad_id: null
	group: null
	owner: {
		pk: string
		id: string
		profile_pic_url: string
		username: string
		friendship_status: {
			is_feed_favorite: boolean
			following: boolean
			is_restricted: boolean
			is_bestie: boolean
		}
		is_embeds_disabled: boolean
		is_unpublished: boolean
		is_verified: boolean
		show_account_transparency_details: boolean
		supervision_info: null
		transparency_product: null
		transparency_product_enabled: boolean
		transparency_label: null
		ai_agent_owner_username: null
		is_private: boolean
		__typename: string
	}
	title: null
	code: string
	link: null
	user: FeedItem["user"]
	id: string
	pk: string
}

export interface QueryTimelineAPIResponse {
	extensions: {
		is_final: boolean
		all_video_dash_prefetch_representations: {
			video_id: string
			representations: {
				base_url: string
				bandwidth: number
				width: number
				height: number
				mime_type: string
				codecs: string
				playback_resolution_mos: string
				playback_resolution_csvqm: string | null
				segments: {
					start: number
					end: number
				}[]
				representation_id: string
			}[]
			initial_representation_ids: string[]
		}[]
		server_metadata: {
			request_start_time_ms: number
			time_at_flush_ms: number
		}
	}
	status: APIStatus
	data: {
		xdt_api__v1__feed__user_timeline_graphql_connection: {
			page_info: {
				start_cursor: string | null
				end_cursor: string
				has_previous_page: boolean
				has_next_page: boolean
			}
			edges: {
				node: GraphTimelineMedia
				cursor: string
			}[]
		}
		xdt_viewer: {
			user: {
				id: string
			}
		}
	}
}

export interface QueryUserAPIResponse {
	extensions: {
		is_final: boolean
	}
	data?: {
		user: {
			biography: string
			bio_links: any[]
			biography_with_entities: {
				entities: (null | {
					hashtag: null
					user: {
						username: string
						id: string
					}
				})[]
			}
			external_url: string
			external_lynx_url: null
			full_name: string
			id: string
			friendship_status: {
				following: boolean
				blocking: boolean
				is_feed_favorite: boolean
				outgoing_request: boolean
				followed_by: boolean
				incoming_request: boolean
				is_restricted: boolean
				is_bestie: boolean
				muting: boolean
				is_muting_reel: boolean
			}
			gating: null
			is_memorialized: boolean
			is_private: boolean
			is_verified: boolean
			has_story_archive: null
			username: string
			supervision_info: null
			is_regulated_c18: boolean
			regulated_news_in_locations: any[]
			text_post_app_badge_label: null
			show_text_post_app_badge: null
			eligible_for_text_app_activation_badge: boolean
			hide_text_app_activation_badge_on_text_app: null
			pk: string
			live_broadcast_visibility: null
			live_broadcast_id: null
			profile_pic_url: string
			hd_profile_pic_url_info: {
				url: string
			}
			is_unpublished: false
			mutual_followers_count: number
			profile_context_links_with_user_ids: {
				username: string
				id: string | null
			}[]
			account_badges: []
			ai_agent_type: null
			has_chaining: true
			fbid_v2: string
			interop_messaging_user_fbid: string
			account_type: number
			is_embeds_disabled: boolean
			show_account_transparency_details: boolean
			is_professional_account: null
			follower_count: number
			address_street: null
			city_name: null
			is_business: boolean
			zip: null
			category: null
			should_show_category: null
			pronouns: string[]
			transparency_label: null
			transparency_product: null
			following_count: number
			media_count: number
			latest_reel_media: number | null
			total_clips_count: number | null
			latest_besties_reel_media: number | null
			reel_media_seen_timestamp: number | null
		}
		viewer: {
			user: {
				pk: string
				id: string
				can_see_organic_insights: boolean
				has_onboarded_to_text_post_app: boolean
			}
		}
	}
}

export interface FacebookAccountAPIResponse {
	fbAccount: {
		obfuscated_account_id: string
		profile_pic_url: string
		display_name: string
		sso_login_available: boolean
		is_sso_enabled: boolean
	}
	message?: string
	status: APIStatus
}

export type ReplyTypes = "story_selfie_reply" | "story_remix_reply"

export type HighlightId = `highlight:${number}`
export type StoryId = `${number}`

export interface HighlightCoverMedia {
	cropped_image_version: ImageVersion & {
		scans_profile: string
	}
	full_image_version: any
	crop_rect: [number, number, number, number]
	upload_id: any
	media_id: string
}

export interface HighlightUser extends Omit<GenericUser, "profile_grid_display_type" | "profile_pic_id" | "full_name" | "pk_id"> {
	interop_messaging_user_fbid: number | null
	friendship_status?: null
}

interface ReelMedia<T extends string = HighlightId> {
	should_treat_link_sticker_as_cta: any
	ad_expiry_timestamp_in_millis: any
	is_cta_sticker_available: any
	can_react_with_avatar: boolean
	is_converted_to_clips: boolean
	disabled_reply_types: ReplyTypes[]
	can_gif_quick_reply: boolean
	highlight_reel_type: string
	is_pinned_highlight: boolean
	latest_reel_media: number
	app_sticker_info: any
	prefetch_count: number
	is_cacheable: boolean
	can_reshare: boolean
	cover_media: HighlightCoverMedia[]
	media_count: number
	strong_id__: T
	created_at: number
	can_reply: boolean
	media_ids: string[]
	reel_type: "highlight_reel"
	items: FeedItem[]
	title: string
	seen: boolean | null
	user: HighlightUser[]
	id: T
}

interface GraphReelsMedia {
	text_post_share_to_ig_story_stickers: null
	visual_comment_reply_sticker_info: null
	boost_unavailable_identifier: null
	reshared_story_media_author: null
	can_see_insights_as_brand: boolean
	ig_media_sharing_disabled: boolean
	boost_unavailable_reason: null
	organic_tracking_token: string
	accessibility_caption: string
	sharing_friction_info: {
		bloks_app_url: null
		should_have_sharing_friction: boolean
	}
	story_app_attribution: null
	carousel_media_count: null
	story_bloks_stickers: null
	story_music_stickers: null
	is_paid_partnership: boolean
	number_of_qualities: null
	story_link_stickers: null
	video_dash_manifest: null
	can_viewer_reshare: null
	media_overlay_info: null
	inventory_source: null
	is_dash_eligible: null
	story_countdowns: null
	story_feed_media: null
	has_translation: boolean
	image_versions2: {
		candidates: ImageVersion[]
	}
	original_height: number
	story_locations: null
	story_questions: null
	boosted_status: null
	carousel_media: null
	original_width: number
	story_hashtags: null
	video_duration: null
	video_versions: null
	story_sliders: null
	product_type: "story"
	sponsor_tags: null
	viewer_count: null
	expiring_at: number
	media_type: number
	has_audio: null
	has_liked: boolean
	story_cta: null
	audience: null | "besties"
	taken_at: number
	preview: null
	viewers: null
	user: ReelUser
	pk: `${number}`
}

export interface GraphHighlightsMedia extends GraphReelsMedia {
	can_reshare: boolean
	__typename: "XDTMediaDict"
	can_reply: boolean
	id: string
}

export interface GraphReelUser {
	profile_pic_url: null | string
	is_private: false
	username: null | string
	id: null | string
	pk: `${number}`
}

export interface HighlightsAPIResponse {
	extensions: {
		is_final: boolean
	}
	status: APIStatus
	data: {
		xdt_api__v1__feed__reels_media__connection: {
			edges: [{
				node: {
					id: HighlightId
					items: GraphHighlightsMedia[]
					user: HighlightUser
					reel_type: "highlight_reel"
					cover_media: {
						cropped_image_version: {
							url: string
						}
						full_image_version: string | null
					}
					title: string
					seen: number | null
					__typename: "XDTReelDict"
				}
				cursor: string
			}]
			page_info: {
				start_cursor: HighlightId
				end_cursor: HighlightId
				has_next_page: boolean
				has_previous_page: boolean
			}
		}
	}
}

export interface QueryStoriesAPIResponse {
	status: APIStatus
	data?: {
		xdt_api__v1__feed__reels_media?: {
			reels_media: ReelMedia<StoryId>[]
		}
	}
}

export interface GraphAPIResponseError {
	errors: {
		message: string
		severity: string
		extensions: any
	}[]
	status: "ok"
	data: null
}
