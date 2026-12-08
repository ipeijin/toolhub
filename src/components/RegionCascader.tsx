import { useMemo } from 'react'
import type { RegionNode } from '../lib/types'
import './RegionCascader.css'

interface Props {
  data: RegionNode[]
  value: string[]
  onChange: (codes: string[], labels: string[]) => void
}

export function RegionCascader({ data, value, onChange }: Props) {
  const [province, city, area] = value

  const provinces = data
  const cities = useMemo(
    () => provinces.find((p) => p.value === province)?.children ?? [],
    [provinces, province],
  )
  const areas = useMemo(
    () => cities.find((c) => c.value === city)?.children ?? [],
    [cities, city],
  )

  const emit = (codes: string[]) => {
    const [p, c, a] = codes
    const pNode = data.find((x) => x.value === p)
    const cNode = pNode?.children?.find((x) => x.value === c)
    const aNode = cNode?.children?.find((x) => x.value === a)
    onChange(codes, [pNode?.label ?? '', cNode?.label ?? '', aNode?.label ?? ''])
  }

  return (
    <div className="cascader">
      <select
        value={province}
        onChange={(e) => {
          const nextProvince = e.target.value
          const nextCities = data.find((p) => p.value === nextProvince)?.children ?? []
          const nextCity = nextCities[0]?.value ?? ''
          const nextAreas = nextCities[0]?.children ?? []
          const nextArea = nextAreas[0]?.value ?? ''
          emit([nextProvince, nextCity, nextArea])
        }}
      >
        {provinces.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
      <select
        value={city}
        onChange={(e) => {
          const nextCity = e.target.value
          const nextAreas =
            cities.find((c) => c.value === nextCity)?.children ?? []
          const nextArea = nextAreas[0]?.value ?? ''
          emit([province, nextCity, nextArea])
        }}
      >
        {cities.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      <select
        value={area}
        onChange={(e) => emit([province, city, e.target.value])}
      >
        {areas.map((a) => (
          <option key={a.value} value={a.value}>
            {a.label}
          </option>
        ))}
      </select>
    </div>
  )
}
