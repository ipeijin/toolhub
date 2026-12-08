const SURNAMES = [
  '王', '李', '张', '刘', '陈', '杨', '黄', '赵', '周', '吴',
  '徐', '孙', '马', '朱', '胡', '郭', '何', '林', '罗', '高',
  '梁', '郑', '谢', '宋', '唐', '许', '韩', '冯', '邓', '曹',
  '彭', '曾', '肖', '田', '董', '袁', '潘', '于', '蒋', '蔡',
  '余', '杜', '叶', '程', '苏', '魏', '吕', '丁', '任', '沈',
  '姚', '卢', '姜', '崔', '钟', '谭', '陆', '汪', '范', '金',
  '石', '廖', '贾', '夏', '韦', '付', '方', '白', '邹', '孟',
]

const GIVEN_CHARS_MALE = [
  '伟', '强', '磊', '军', '勇', '杰', '涛', '明', '超', '亮',
  '刚', '平', '辉', '鹏', '华', '飞', '鑫', '波', '斌', '浩',
  '宇', '轩', '泽', '凯', '俊', '豪', '晨', '阳', '博', '文',
]

const GIVEN_CHARS_FEMALE = [
  '芳', '娜', '敏', '静', '丽', '艳', '娟', '霞', '秀', '英',
  '婷', '雪', '梅', '琳', '莹', '倩', '慧', '洁', '佳', '欣',
  '怡', '悦', '颖', '璐', '瑶', '梦', '诗', '雨', '萌', '彤',
]

const GIVEN_CHARS_NEUTRAL = [
  '安', '然', '一', '可', '宁', '乐', '思', '远', '辰', '希',
  '言', '书', '清', '和', '嘉', '予', '行', '知', '成', '立',
]

function pick<T>(arr: readonly T[]): T {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return arr[buf[0]! % arr.length]!
}

export type NameSex = '男' | '女' | '随机'

export function generateChineseName(sex: NameSex = '随机'): string {
  const surname = pick(SURNAMES)
  const resolved: '男' | '女' =
    sex === '随机' ? (Math.random() < 0.5 ? '男' : '女') : sex
  const pool =
    resolved === '男'
      ? [...GIVEN_CHARS_MALE, ...GIVEN_CHARS_NEUTRAL]
      : [...GIVEN_CHARS_FEMALE, ...GIVEN_CHARS_NEUTRAL]
  const len = Math.random() < 0.65 ? 2 : 1
  let given = ''
  for (let i = 0; i < len; i++) given += pick(pool)
  return surname + given
}

export function generateChineseNames(count: number, sex: NameSex = '随机'): string[] {
  const n = Math.min(100, Math.max(1, Math.floor(count)))
  return Array.from({ length: n }, () => generateChineseName(sex))
}
