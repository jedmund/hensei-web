import { describe, expect, it } from 'vitest'
import { charactersResource } from './characters/resource'
import { detailLayout } from './schema/detail'
import { formFields } from './schema/fields'
import { fromRecord, toPayload } from './schema/form'
import type { AnyResourceDef } from './schema/registry'
import { summonsResource } from './summons/resource'
import { weaponsResource } from './weapons/resource'

const resources = [weaponsResource, charactersResource, summonsResource] as AnyResourceDef[]

describe.each(resources.map((def) => [def.name, def] as const))('provisional %s', (_, def) => {
	const unit = (provisional?: boolean) => ({ id: 'x', granblueId: '1040000000', provisional })
	const shown = (record: unknown) =>
		detailLayout(def, record as never).blocks.some(({ rows }) =>
			rows.some(({ field }) => field.key === 'provisional')
		)

	it('says so in the detail only while the unit is provisional', () => {
		expect(shown(unit(true))).toBe(true)
		expect(shown(unit(false))).toBe(false)
		expect(shown(unit())).toBe(false)
	})

	it('sends the flag when an editor switches it off', () => {
		const values = fromRecord(def, unit(true) as never)
		expect(toPayload(def, values, 'edit')).toMatchObject({ provisional: true })
		expect(toPayload(def, { ...values, provisional: false }, 'edit')).toMatchObject({
			provisional: false
		})
	})

	it('is not on the create form', () => {
		expect(formFields(def, 'create').map((field) => field.key)).not.toContain('provisional')
	})
})
