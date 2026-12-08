interface Props {
  label: string
  value: string
  onChange: (hex: string) => void
  swatches?: string[]
}

const DEFAULT_SWATCHES = [
  '#111111',
  '#ffffff',
  '#1d4ed8',
  '#0f766e',
  '#c2410c',
  '#6d28d9',
  '#be123c',
  '#334155',
  '#eff6ff',
  '#f0fdfa',
  '#fff7ed',
  '#f5f3ff',
]

export function ColorField({ label, value, onChange, swatches = DEFAULT_SWATCHES }: Props) {
  const hex = value.toLowerCase()

  return (
    <div className="color-field">
      <div className="color-field-head">
        <span>{label}</span>
        <span className="color-hex">{hex}</span>
      </div>
      <div className="color-field-main">
        <label className="color-picker-wrap" title="打开取色器">
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
            onChange={(e) => onChange(e.target.value)}
          />
          <span className="color-swatch-large" style={{ background: value }} />
        </label>
        <input
          className="color-hex-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          placeholder="#000000"
        />
      </div>
      <div className="color-swatches">
        {swatches.map((c) => (
          <button
            key={c}
            type="button"
            className={c.toLowerCase() === hex ? 'color-chip active' : 'color-chip'}
            style={{ background: c }}
            title={c}
            onClick={() => onChange(c)}
            aria-label={c}
          />
        ))}
      </div>
    </div>
  )
}
