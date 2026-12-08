import { useEffect, useState } from 'react'
import type { JsonValue } from '../lib/jsonTool'

interface Props {
  value: JsonValue
  expandAll: boolean
  /** 每次点击「全部折叠/展开」递增，用于强制同步所有节点 */
  syncKey: number
  fontSize: number
}

export function JsonTreeView({ value, expandAll, syncKey, fontSize }: Props) {
  return (
    <div className="json-tree" style={{ fontSize }}>
      <TreeNode
        name={null}
        value={value}
        depth={0}
        expandAll={expandAll}
        syncKey={syncKey}
      />
    </div>
  )
}

function TreeNode({
  name,
  value,
  depth,
  expandAll,
  syncKey,
}: {
  name: string | null
  value: JsonValue
  depth: number
  expandAll: boolean
  syncKey: number
}) {
  const isArray = Array.isArray(value)
  const isObject = !!value && typeof value === 'object' && !isArray
  const isExpandable = isArray || isObject
  const [open, setOpen] = useState(expandAll)

  useEffect(() => {
    setOpen(expandAll)
  }, [expandAll, syncKey])

  if (!isExpandable) {
    return (
      <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
        {name !== null && <span className="json-key">"{name}"</span>}
        {name !== null && <span className="json-colon">: </span>}
        <Leaf value={value} />
      </div>
    )
  }

  const entries = isArray
    ? (value as JsonValue[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, JsonValue>)

  const openBracket = isArray ? '[' : '{'
  const closeBracket = isArray ? ']' : '}'

  return (
    <div className="json-tree-node">
      <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
        <button
          type="button"
          className="json-fold"
          onClick={(e) => {
            e.stopPropagation()
            setOpen((v) => !v)
          }}
          aria-label={open ? '折叠' : '展开'}
        >
          {open ? '▼' : '▶'}
        </button>
        {name !== null && <span className="json-key">"{name}"</span>}
        {name !== null && <span className="json-colon">: </span>}
        <span className="json-bracket">{openBracket}</span>
        {!open && (
          <>
            <span className="json-preview">
              {isArray ? `${entries.length} items` : `${entries.length} keys`}
            </span>
            <span className="json-bracket">{closeBracket}</span>
          </>
        )}
      </div>
      {open && (
        <>
          {entries.map(([k, v]) => (
            <TreeNode
              key={`${depth}-${k}`}
              name={isArray ? null : k}
              value={v}
              depth={depth + 1}
              expandAll={expandAll}
              syncKey={syncKey}
            />
          ))}
          <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
            <span className="json-bracket">{closeBracket}</span>
          </div>
        </>
      )}
    </div>
  )
}

function Leaf({ value }: { value: JsonValue }) {
  if (value === null) return <span className="json-null">null</span>
  if (typeof value === 'boolean') return <span className="json-bool">{String(value)}</span>
  if (typeof value === 'number') return <span className="json-number">{value}</span>
  if (typeof value === 'string') return <span className="json-string">"{value}"</span>
  return <span className="json-null">unknown</span>
}
