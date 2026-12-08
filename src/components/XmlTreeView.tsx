import { useEffect, useState } from 'react'
import type { XmlTreeModel } from '../lib/xmlJson'

interface Props {
  root: XmlTreeModel
  expandAll: boolean
  syncKey: number
  fontSize: number
}

export function XmlTreeView({ root, expandAll, syncKey, fontSize }: Props) {
  return (
    <div className="json-tree" style={{ fontSize }}>
      <XmlNode node={root} depth={0} expandAll={expandAll} syncKey={syncKey} />
    </div>
  )
}

function XmlNode({
  node,
  depth,
  expandAll,
  syncKey,
}: {
  node: XmlTreeModel
  depth: number
  expandAll: boolean
  syncKey: number
}) {
  if (node.kind === 'text') {
    return (
      <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
        <span className="json-string">"{node.value}"</span>
      </div>
    )
  }
  if (node.kind === 'cdata') {
    return (
      <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
        <span className="json-preview">CDATA</span>
        <span className="json-string"> {node.value}</span>
      </div>
    )
  }
  if (node.kind === 'comment') {
    return (
      <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
        <span className="json-null">&lt;!--{node.value}--&gt;</span>
      </div>
    )
  }

  const hasKids = node.children.length > 0
  const [open, setOpen] = useState(expandAll)

  useEffect(() => {
    setOpen(expandAll)
  }, [expandAll, syncKey])

  const attrText =
    node.attrs.length > 0
      ? ' ' + node.attrs.map(([k, v]) => `${k}="${v}"`).join(' ')
      : ''

  if (!hasKids) {
    return (
      <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
        <span className="json-key">&lt;{node.name}{attrText}/&gt;</span>
      </div>
    )
  }

  const onlyText =
    node.children.length === 1 && node.children[0]!.kind === 'text'

  if (onlyText) {
    const text = (node.children[0] as { kind: 'text'; value: string }).value
    return (
      <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
        <span className="json-bracket">&lt;{node.name}{attrText}&gt;</span>
        <span className="json-string">{text}</span>
        <span className="json-bracket">&lt;/{node.name}&gt;</span>
      </div>
    )
  }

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
        <span className="json-bracket">&lt;{node.name}{attrText}&gt;</span>
        {!open && (
          <span className="json-preview">{node.children.length} nodes</span>
        )}
      </div>
      {open && (
        <>
          {node.children.map((child, i) => (
            <XmlNode
              key={`${depth}-${i}-${child.kind === 'element' ? child.name : child.kind}`}
              node={child}
              depth={depth + 1}
              expandAll={expandAll}
              syncKey={syncKey}
            />
          ))}
          <div className="json-tree-row" style={{ paddingLeft: depth * 14 }}>
            <span className="json-bracket">&lt;/{node.name}&gt;</span>
          </div>
        </>
      )}
    </div>
  )
}
