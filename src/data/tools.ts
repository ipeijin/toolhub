export type ToolCategory = '号码' | '开发' | '媒体' | '理财' | '生活'

export interface ToolItem {
  id: string
  /** 站内路径，或外链完整 URL（配合 external） */
  to: string
  title: string
  desc: string
  category: ToolCategory
  keywords: string[]
  shortcut?: string
  /** 外链工具：新开标签页跳转，不走站内路由 */
  external?: boolean
}

export const TOOLS: ToolItem[] = [
  {
    id: 'id-number',
    to: '/id-number',
    title: '身份证号生成',
    desc: '地区 / 生日 / 年龄生成，农历生辰（按需加载）。',
    category: '号码',
    keywords: ['身份证', 'id', '生成', '测试数据', 'gb11643'],
    shortcut: '1',
  },
  {
    id: 'id-verify',
    to: '/id-verify',
    title: '身份证校验',
    desc: '单号即时解析，批量校验与 CSV 报告。',
    category: '号码',
    keywords: ['身份证', '校验', '解析', '批量'],
    shortcut: '2',
  },
  {
    id: 'bank-number',
    to: '/bank-number',
    title: '银行卡号生成',
    desc: '180+ 银行 BIN，借记 / 贷记测试卡号。',
    category: '号码',
    keywords: ['银行', '卡号', 'bin', 'luhn', '生成'],
    shortcut: '3',
  },
  {
    id: 'bank-verify',
    to: '/bank-verify',
    title: '银行卡校验',
    desc: '批量 Luhn 校验，复制 / 导出报告。',
    category: '号码',
    keywords: ['银行', '校验', 'luhn', '批量'],
    shortcut: '4',
  },
  {
    id: 'iban',
    to: '/iban',
    title: 'IBAN 生成 / 校验',
    desc: '多国 IBAN 测试号生成、MOD-97 校验与结构解析。',
    category: '号码',
    keywords: [
      'iban',
      '国际银行账号',
      'sepa',
      'mod97',
      '生成',
      '校验',
      'randomiban',
      '银行',
    ],
  },
  {
    id: 'json',
    to: '/json',
    title: 'JSON 格式化',
    desc: '格式化/压缩/转义/树视图/排序，支持 JSON↔XML。',
    category: '开发',
    keywords: ['json', '格式化', '美化', '压缩', '转义', '树视图', 'xml', '开发'],
    shortcut: '5',
  },
  {
    id: 'xml',
    to: '/xml',
    title: 'XML 格式化',
    desc: '格式化 / 压缩 / 树视图 / 校验，支持 XML↔JSON。',
    category: '开发',
    keywords: ['xml', '格式化', '美化', '压缩', '校验', 'json', '树视图', '开发'],
    shortcut: '8',
  },
  {
    id: 'base64',
    to: '/base64',
    title: 'Base64 互转',
    desc: '字符串 / 图片 / 文件 ↔ Base64，支持 Data URL 与 URL Safe。',
    category: '开发',
    keywords: ['base64', '编码', '解码', '图片', '文件', 'dataurl', '开发'],
    shortcut: '9',
  },
  {
    id: 'qrcode',
    to: '/qrcode',
    title: '二维码美化 / 解码',
    desc: '码点码眼样式、Logo、批量生成；图片/粘贴/摄像头解码。',
    category: '媒体',
    keywords: ['二维码', 'qr', 'logo', '美化', '解码', '扫码', '批量', 'png'],
    shortcut: '6',
  },
  {
    id: 'password',
    to: '/password',
    title: '随机密码生成',
    desc: '随机密码 / 可读口令，可选字符集、长度与批量导出。',
    category: '开发',
    keywords: ['密码', 'password', '口令', 'passphrase', '随机', '安全', '生成器'],
    shortcut: '7',
  },
  {
    id: 'diff',
    to: '/diff',
    title: '文本对比',
    desc: '并排对齐、字符级高亮，支持忽略空白/大小写与本地文件。',
    category: '开发',
    keywords: ['diff', '对比', '差异', '文本', '文件', '并排', '开发'],
  },
  {
    id: 'timestamp',
    to: '/timestamp',
    title: '时间戳 / 时区',
    desc: 'Unix 秒 / 毫秒与日期互转，多时区墙钟时间。',
    category: '开发',
    keywords: ['时间戳', 'timestamp', 'unix', '时区', '日期', 'iso', '开发'],
  },
  {
    id: 'url',
    to: '/url',
    title: 'URL 编解码',
    desc: '百分号编解码、Query 解析拼装、URL 结构拆解。',
    category: '开发',
    keywords: ['url', 'encode', 'decode', 'query', '编码', '解码', '开发'],
  },
  {
    id: 'mobile',
    to: '/mobile',
    title: '手机号生成 / 校验',
    desc: '按运营商与号段生成测试手机号，批量校验与导出。',
    category: '号码',
    keywords: ['手机号', 'mobile', '运营商', '号段', '生成', '校验', '测试数据'],
  },
  {
    id: 'uscc',
    to: '/uscc',
    title: '统一社会信用代码',
    desc: 'GB 32100 生成 / 校验，解析登记部门与行政区划。',
    category: '号码',
    keywords: ['信用代码', 'uscc', '企查', '工商', '生成', '校验', 'gb32100'],
  },
  {
    id: 'hash',
    to: '/hash',
    title: 'Hash 摘要',
    desc: 'MD5 / SHA 系列，文本与本地文件摘要，Hex / Base64 输出。',
    category: '开发',
    keywords: ['hash', 'md5', 'sha', 'sha256', '摘要', '校验', '开发'],
  },
  {
    id: 'jwt',
    to: '/jwt',
    title: 'JWT 解析',
    desc: '解码 Header / Payload，展示常见声明；不验签。',
    category: '开发',
    keywords: ['jwt', 'token', '解析', 'decode', 'bearer', '开发'],
  },
  {
    id: 'id-gen',
    to: '/id-gen',
    title: 'UUID / NanoID / 雪花',
    desc: '批量生成唯一 ID，雪花 ID 可解析时间与节点位。',
    category: '开发',
    keywords: ['uuid', 'nanoid', '雪花', 'snowflake', '唯一id', '生成', '开发'],
  },
  {
    id: 'regex',
    to: '/regex',
    title: '正则测试',
    desc: '匹配高亮、捕获组、替换预览，支持常用 flags。',
    category: '开发',
    keywords: ['正则', 'regex', 'regexp', '匹配', '替换', '开发'],
  },
  {
    id: 'yaml',
    to: '/yaml',
    title: 'YAML ↔ JSON',
    desc: 'YAML 与 JSON 本地互转，支持格式化与压缩。',
    category: '开发',
    keywords: ['yaml', 'yml', 'json', '互转', '开发'],
  },
  {
    id: 'interest-calc',
    to: '/interest-calc',
    title: '单利复利计算器',
    desc: '保险收益测算：通用 / 增额寿 / 年金，输出单利与复利（IRR）。',
    category: '理财',
    keywords: [
      '单利',
      '复利',
      'irr',
      '保险',
      '增额寿',
      '年金',
      '现金价值',
      '收益率',
      '理财',
    ],
  },
  {
    id: 'naming',
    to: '/naming',
    title: '八字起名 / 测名',
    desc: '生辰八字喜用、阴阳五行、三才五格、数理与音义综合起名测名。',
    category: '生活',
    keywords: [
      '起名',
      '测名',
      '八字',
      '五行',
      '三才五格',
      '姓名学',
      '宝宝起名',
      '改名',
      '打分',
    ],
  },
]

export function filterTools(query: string): ToolItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return TOOLS
  return TOOLS.filter((t) => {
    const hay = [t.title, t.desc, t.category, ...t.keywords].join(' ').toLowerCase()
    return hay.includes(q) || t.shortcut === q
  })
}

/** 顶栏常用入口（其余走搜索 / 分类菜单） */
export const NAV_PINNED_IDS = ['id-number', 'json', 'qrcode', 'hash', 'diff', 'password'] as const

export const CATEGORY_ORDER: ToolCategory[] = ['号码', '开发', '媒体', '理财', '生活']

export function getPinnedTools(): ToolItem[] {
  return NAV_PINNED_IDS.map((id) => TOOLS.find((t) => t.id === id)).filter(
    (t): t is ToolItem => Boolean(t),
  )
}

export function getToolsByCategory(): { category: ToolCategory; tools: ToolItem[] }[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    tools: TOOLS.filter((t) => t.category === category),
  })).filter((g) => g.tools.length > 0)
}

export function findToolByPath(pathname: string): ToolItem | undefined {
  const path = pathname.replace(/\/$/, '') || '/'
  return TOOLS.find((t) => {
    if (t.external) return false
    return t.to === path
  })
}
