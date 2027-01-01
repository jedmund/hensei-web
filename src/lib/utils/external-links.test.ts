import { describe, expect, it } from 'vitest'
import {
	buildGranblueProfileUrl,
	buildWikiProfileUrl,
	buildYoutubeChannelUrl,
	youtubeChannel,
	youtubeFieldValue,
	wikiFieldValue,
	wikiProfileName,
	buildKamigameUrl,
	buildWikiJaUrl
} from './external-links'

const base = 'https://gbf-wiki.com/?'
const enc = (s: string) => encodeURIComponent(s).replace(/%20/g, '+')

describe('buildWikiJaUrl', () => {
	it('adds the type prefix to a plain weapon or summon title', () => {
		expect(buildWikiJaUrl('新神気鋭・猫之印 (SSR)', 'weapon')).toBe(
			base + enc('武器/新神気鋭・猫之印 (SSR)')
		)
		expect(buildWikiJaUrl('アグニス', 'summon')).toBe(base + enc('召喚石/アグニス'))
	})

	it('leaves an already-prefixed title unchanged', () => {
		expect(buildWikiJaUrl('武器/新神気鋭・猫之印 (SSR)', 'weapon')).toBe(
			base + enc('武器/新神気鋭・猫之印 (SSR)')
		)
		expect(buildWikiJaUrl('召喚石/アグニス', 'summon')).toBe(base + enc('召喚石/アグニス'))
	})

	it('leaves a title on another path unchanged', () => {
		expect(buildWikiJaUrl('武器評価/ガチャ武器', 'weapon')).toBe(base + enc('武器評価/ガチャ武器'))
	})

	it('leaves a rarity list page unchanged', () => {
		expect(buildWikiJaUrl('武器SR', 'weapon')).toBe(base + enc('武器SR'))
		expect(buildWikiJaUrl('召喚石R', 'summon')).toBe(base + enc('召喚石R'))
	})

	it('keeps an anchor as a fragment', () => {
		expect(buildWikiJaUrl('武器概要/四象武器#jfce0a20', 'weapon')).toBe(
			base + enc('武器概要/四象武器') + '#jfce0a20'
		)
		expect(buildWikiJaUrl('四象武器#jfce0a20', 'weapon')).toBe(
			base + enc('武器/四象武器') + '#jfce0a20'
		)
	})

	it('does not prefix character titles', () => {
		expect(buildWikiJaUrl('フロレンス (SSR)闇属性バージョン', 'character')).toBe(
			base + enc('フロレンス (SSR)闇属性バージョン')
		)
		expect(buildWikiJaUrl('フロレンス', 'character')).toBe(
			'https://gbf-wiki.com/?%E3%83%95%E3%83%AD%E3%83%AC%E3%83%B3%E3%82%B9'
		)
	})

	it('returns null for empty input', () => {
		expect(buildWikiJaUrl(undefined, 'weapon')).toBeNull()
		expect(buildWikiJaUrl('  ', 'weapon')).toBeNull()
		expect(buildWikiJaUrl('#anchor', 'weapon')).toBeNull()
	})
})

describe('buildKamigameUrl', () => {
	const url = (p: string) =>
		`https://kamigame.jp/${p.split('/').map(encodeURIComponent).join('/')}.html`

	it('links named pages, keeping the slashes', () => {
		expect(buildKamigameUrl('キャラクター/SSRネハン')).toBe(
			'https://kamigame.jp/%E3%82%B0%E3%83%A9%E3%83%96%E3%83%AB/%E3%82%AD%E3%83%A3%E3%83%A9%E3%82%AF%E3%82%BF%E3%83%BC/SSR%E3%83%8D%E3%83%8F%E3%83%B3.html'
		)
		expect(buildKamigameUrl('召喚石/SSR/アグニス')).toBe(url('グラブル/召喚石/SSR/アグニス'))
		expect(buildKamigameUrl(' イベント/決戦！星の古戦場/勲章 ')).toBe(
			url('グラブル/イベント/決戦！星の古戦場/勲章')
		)
	})

	it('links pages that only have an ID', () => {
		expect(buildKamigameUrl('page/455039737711842824')).toBe(
			'https://kamigame.jp/%E3%82%B0%E3%83%A9%E3%83%96%E3%83%AB/page/455039737711842824.html'
		)
	})

	it('uses a pasted URL as is', () => {
		const pasted =
			'https://kamigame.jp/%E3%82%B0%E3%83%A9%E3%83%96%E3%83%AB/page/455039737711842824.html'
		expect(buildKamigameUrl(pasted)).toBe(pasted)
	})

	it('builds nothing from a blank path', () => {
		expect(buildKamigameUrl('')).toBeNull()
		expect(buildKamigameUrl(null)).toBeNull()
	})
})

describe('profile links', () => {
	it('builds the in-game profile, wiki user page and YouTube channel', () => {
		expect(buildGranblueProfileUrl(12345678)).toBe(
			'https://game.granbluefantasy.jp/#profile/12345678'
		)
		expect(buildWikiProfileUrl('Some User')).toBe('https://gbf.wiki/User:Some%20User')
		expect(buildYoutubeChannelUrl('@matcha_soba')).toBe('https://www.youtube.com/@matcha_soba')
		expect(buildYoutubeChannelUrl('dy_dk')).toBe('https://www.youtube.com/@dy_dk')
		expect(buildYoutubeChannelUrl('channel/UCjH35rEofoTkw81IrDukb5w')).toBe(
			'https://www.youtube.com/channel/UCjH35rEofoTkw81IrDukb5w'
		)
	})

	it('reads a pasted wiki user page as the username', () => {
		expect(wikiProfileName('https://gbf.wiki/User:ItsJustSly')).toBe('ItsJustSly')
		expect(wikiProfileName('User:Fangzsx')).toBe('Fangzsx')
		expect(wikiProfileName('gbf.wiki/User:Some%20One')).toBe('Some One')
		expect(wikiProfileName('https://gbf.wiki/index.php?title=User:Eden&action=edit')).toBe('Eden')
		expect(wikiProfileName('https://gbf.wiki/Siero')).toBe(false)
		expect(wikiProfileName('https://gbf.wiki/User:Eden/Teams')).toBe(false)
		expect(wikiProfileName(' ')).toBeNull()
		expect(buildWikiProfileUrl('https://gbf.wiki/User:Eden')).toBe('https://gbf.wiki/User:Eden')
		expect(wikiFieldValue('https://gbf.wiki/User:Eden')).toBe('Eden')
		expect(wikiFieldValue('DY_DK')).toBe('DY_DK')
	})

	it('shows a pasted channel URL in the field as its handle', () => {
		expect(youtubeFieldValue('https://www.youtube.com/@profile')).toBe('@profile')
		expect(youtubeFieldValue('dy_dk')).toBe('dy_dk')
		expect(youtubeFieldValue('https://www.youtube.com/watch?v=abc')).toBe(
			'https://www.youtube.com/watch?v=abc'
		)
	})

	it('reads a pasted channel URL instead of nesting it', () => {
		expect(buildYoutubeChannelUrl('https://www.youtube.com/@profile')).toBe(
			'https://www.youtube.com/@profile'
		)
		expect(youtubeChannel('https://m.youtube.com/@some.one/videos?si=x')).toBe('@some.one')
		expect(youtubeChannel('https://www.youtube.com/watch?v=abc')).toBe(false)
		expect(youtubeChannel('  ')).toBeNull()
	})

	it('gives null for an empty account', () => {
		expect([
			buildGranblueProfileUrl(null),
			buildWikiProfileUrl(''),
			buildYoutubeChannelUrl(undefined)
		]).toEqual([null, null, null])
	})
})
