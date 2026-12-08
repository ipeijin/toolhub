/** IBAN 生成 / 校验 / 解析（ISO 13616 MOD-97，仅供测试数据） */

export type IbanCountry = {
  code: string
  name: string
  nameZh: string
  /** 含国家码与校验位的总长度 */
  length: number
  /** BBAN 结构说明 */
  structure: string
  /** BBAN 字符模式：n 数字 / a 字母 / c 字母数字 */
  bbanPattern: string
  example: string
}

const n = (len: number) => 'n'.repeat(len)
const a = (len: number) => 'a'.repeat(len)
const c = (len: number) => 'c'.repeat(len)

/** 与 randomiban.com 国家列表对齐；长度/模式依据 ISO 13616 / SWIFT 登记 */
export const IBAN_COUNTRIES: IbanCountry[] = [
  { code: 'AL', name: 'Albania', nameZh: '阿尔巴尼亚', length: 28, structure: '8 位银行/分行 + 16 位账号', bbanPattern: n(8) + c(16), example: 'AL47212110090000000235698741' },
  { code: 'DZ', name: 'Algeria', nameZh: '阿尔及利亚', length: 24, structure: '20 位国内账号', bbanPattern: n(20), example: 'DZ4000400174401001050486' },
  { code: 'AD', name: 'Andorra', nameZh: '安道尔', length: 24, structure: '4 银行 + 4 分行 + 12 账号', bbanPattern: n(8) + c(12), example: 'AD1200012030200359100100' },
  { code: 'AO', name: 'Angola', nameZh: '安哥拉', length: 25, structure: '21 位国内账号', bbanPattern: n(21), example: 'AO06000600000100037131174' },
  { code: 'AT', name: 'Austria', nameZh: '奥地利', length: 20, structure: '5 银行 + 11 账号', bbanPattern: n(16), example: 'AT611904300234573201' },
  { code: 'AZ', name: 'Azerbaijan', nameZh: '阿塞拜疆', length: 28, structure: '4 位银行码 + 20 位账号', bbanPattern: c(4) + n(20), example: 'AZ21NABZ00000000137010001944' },
  { code: 'BH', name: 'Bahrain', nameZh: '巴林', length: 22, structure: '4 银行码 + 14 账号', bbanPattern: a(4) + c(14), example: 'BH67BMAG00001299123456' },
  { code: 'BE', name: 'Belgium', nameZh: '比利时', length: 16, structure: '3 银行 + 7 账号 + 2 校验', bbanPattern: n(12), example: 'BE68539007547034' },
  { code: 'BJ', name: 'Benin', nameZh: '贝宁', length: 28, structure: '1 字母 + 23 位数字', bbanPattern: a(1) + n(23), example: 'BJ66BJ0610100100144390000769' },
  { code: 'BA', name: 'Bosnia', nameZh: '波黑', length: 20, structure: '3 银行 + 3 分行 + 8 账号 + 2 校验', bbanPattern: n(16), example: 'BA391290079401028494' },
  { code: 'BR', name: 'Brazil', nameZh: '巴西', length: 29, structure: '8 银行 + 5 分行 + 10 账号 + 2 附加位', bbanPattern: n(23) + a(1) + c(1), example: 'BR9700360305000010009795493P1' },
  { code: 'BG', name: 'Bulgaria', nameZh: '保加利亚', length: 22, structure: '4 银行 + 4 分行 + 2 类型 + 8 账号', bbanPattern: a(4) + n(6) + c(8), example: 'BG80BNBG96611020345678' },
  { code: 'BF', name: 'Burkina Faso', nameZh: '布基纳法索', length: 28, structure: '1 字母 + 23 位数字', bbanPattern: a(1) + n(23), example: 'BF42BF0840101300463574000390' },
  { code: 'BI', name: 'Burundi', nameZh: '布隆迪', length: 27, structure: '5+5+11+1 国内结构', bbanPattern: n(23), example: 'BI4210000100010000332044511' },
  { code: 'CM', name: 'Cameroon', nameZh: '喀麦隆', length: 27, structure: '23 位国内账号', bbanPattern: n(23), example: 'CM2110002000300277976315008' },
  { code: 'CV', name: 'Cape Verde', nameZh: '佛得角', length: 25, structure: '21 位国内账号', bbanPattern: n(21), example: 'CV64000300001191918334144' },
  { code: 'TD', name: 'Chad', nameZh: '乍得', length: 27, structure: '23 位国内账号', bbanPattern: n(23), example: 'TD8960002000010271091600153' },
  { code: 'KM', name: 'Comoros', nameZh: '科摩罗', length: 27, structure: '23 位国内账号', bbanPattern: n(23), example: 'KM4600005000010010904400137' },
  { code: 'CG', name: 'Congo', nameZh: '刚果（布）', length: 27, structure: '23 位国内账号', bbanPattern: n(23), example: 'CG5230011000101012345678901' },
  { code: 'CR', name: 'Costa Rica', nameZh: '哥斯达黎加', length: 22, structure: '3 银行 + 14 账号 + 1 校验', bbanPattern: n(18), example: 'CR05015202001026284066' },
  { code: 'HR', name: 'Croatia', nameZh: '克罗地亚', length: 21, structure: '7 银行 + 10 账号', bbanPattern: n(17), example: 'HR1210010051863000160' },
  { code: 'CY', name: 'Cyprus', nameZh: '塞浦路斯', length: 28, structure: '3 银行 + 5 分行 + 16 账号', bbanPattern: n(8) + c(16), example: 'CY17002001280000001200527600' },
  { code: 'CZ', name: 'Czechia', nameZh: '捷克', length: 24, structure: '4 银行 + 16 账号', bbanPattern: n(20), example: 'CZ6508000000192000145399' },
  { code: 'DK', name: 'Denmark', nameZh: '丹麦', length: 18, structure: '4 银行 + 9 账号 + 1 校验', bbanPattern: n(14), example: 'DK5000400440116243' },
  { code: 'DO', name: 'Dominicana', nameZh: '多米尼加', length: 28, structure: '4 银行码 + 20 账号', bbanPattern: a(4) + n(20), example: 'DO28BAGR00000001212453611324' },
  { code: 'EG', name: 'Egypt', nameZh: '埃及', length: 29, structure: '25 位国内账号', bbanPattern: n(25), example: 'EG380019000500000000263180002' },
  { code: 'EE', name: 'Estonia', nameZh: '爱沙尼亚', length: 20, structure: '2 银行 + 2 分行 + 11 账号 + 1 校验', bbanPattern: n(16), example: 'EE382200221020145685' },
  { code: 'FO', name: 'Faroe Islands', nameZh: '法罗群岛', length: 18, structure: '4 银行 + 9 账号 + 1 校验', bbanPattern: n(14), example: 'FO6264600001631634' },
  { code: 'FI', name: 'Finland', nameZh: '芬兰', length: 18, structure: '6 银行 + 8 账号', bbanPattern: n(14), example: 'FI2112345600000785' },
  { code: 'FR', name: 'France', nameZh: '法国', length: 27, structure: '5 银行 + 5 分行 + 11 账号 + 2 密钥', bbanPattern: n(10) + c(11) + n(2), example: 'FR1420041010050500013M02606' },
  { code: 'GA', name: 'Gabon', nameZh: '加蓬', length: 27, structure: '23 位国内账号', bbanPattern: n(23), example: 'GA2140021010032001890020126' },
  { code: 'GE', name: 'Georgia', nameZh: '格鲁吉亚', length: 22, structure: '2 银行码 + 16 账号', bbanPattern: a(2) + n(16), example: 'GE29NB0000000101904917' },
  { code: 'DE', name: 'Germany', nameZh: '德国', length: 22, structure: '8 位银行号 + 10 位账号', bbanPattern: n(18), example: 'DE89370400440532013000' },
  { code: 'GI', name: 'Gibraltar', nameZh: '直布罗陀', length: 23, structure: '4 银行码 + 15 账号', bbanPattern: a(4) + c(15), example: 'GI75NWBK000000007099453' },
  { code: 'GR', name: 'Greece', nameZh: '希腊', length: 27, structure: '3 银行 + 4 分行 + 16 账号', bbanPattern: n(7) + c(16), example: 'GR1601101250000000012300695' },
  { code: 'GL', name: 'Greenland', nameZh: '格陵兰', length: 18, structure: '4 银行 + 9 账号 + 1 校验', bbanPattern: n(14), example: 'GL8964710001000206' },
  { code: 'GT', name: 'Guatemala', nameZh: '危地马拉', length: 28, structure: '4 银行码 + 20 账号', bbanPattern: c(24), example: 'GT82TRAJ01020000001210029690' },
  { code: 'HN', name: 'Honduras', nameZh: '洪都拉斯', length: 28, structure: '4 银行码 + 20 账号', bbanPattern: a(4) + n(20), example: 'HN54PISA00000000000000123124' },
  { code: 'HU', name: 'Hungary', nameZh: '匈牙利', length: 28, structure: '3+4+1+15+1 国内结构', bbanPattern: n(24), example: 'HU42117730161111101800000000' },
  { code: 'IS', name: 'Iceland', nameZh: '冰岛', length: 26, structure: '4 银行 + 2 类型 + 6 账号 + 10 标识', bbanPattern: n(22), example: 'IS140159260076545510730339' },
  { code: 'IR', name: 'Iran', nameZh: '伊朗', length: 26, structure: '22 位国内账号', bbanPattern: n(22), example: 'IR710570029971601460641001' },
  { code: 'IE', name: 'Ireland', nameZh: '爱尔兰', length: 22, structure: '4 银行码 + 6 分行 + 8 账号', bbanPattern: a(4) + n(14), example: 'IE29AIBK93115212345678' },
  { code: 'IL', name: 'Israel', nameZh: '以色列', length: 23, structure: '3 银行 + 3 分行 + 13 账号', bbanPattern: n(19), example: 'IL620108000000099999999' },
  { code: 'IT', name: 'Italy', nameZh: '意大利', length: 27, structure: '1 CIN + 5 ABI + 5 CAB + 12 账号', bbanPattern: a(1) + n(10) + c(12), example: 'IT60X0542811101000000123456' },
  { code: 'CI', name: 'Ivory Coast', nameZh: '科特迪瓦', length: 28, structure: '1 字母 + 23 位数字', bbanPattern: a(1) + n(23), example: 'CI93CI0080111301134291200058' },
  { code: 'JO', name: 'Jordan', nameZh: '约旦', length: 30, structure: '4 银行码 + 4 分行 + 18 账号', bbanPattern: a(4) + n(4) + c(18), example: 'JO94CBJO0010000000000131000302' },
  { code: 'KZ', name: 'Kazakhstan', nameZh: '哈萨克斯坦', length: 20, structure: '3 银行 + 13 账号', bbanPattern: n(3) + c(13), example: 'KZ86125KZT5004100100' },
  { code: 'KW', name: 'Kuwait', nameZh: '科威特', length: 30, structure: '4 银行码 + 22 账号', bbanPattern: a(4) + c(22), example: 'KW81CBKU0000000000001234560101' },
  { code: 'LB', name: 'Lebanon', nameZh: '黎巴嫩', length: 28, structure: '4 银行 + 20 账号', bbanPattern: n(4) + c(20), example: 'LB62099900000001001901229114' },
  { code: 'LI', name: 'Liechtenstein', nameZh: '列支敦士登', length: 21, structure: '5 银行 + 12 账号', bbanPattern: n(5) + c(12), example: 'LI21088100002324013AA' },
  { code: 'LT', name: 'Lithuania', nameZh: '立陶宛', length: 20, structure: '5 银行 + 11 账号', bbanPattern: n(16), example: 'LT121000011101001000' },
  { code: 'LU', name: 'Luxembourg', nameZh: '卢森堡', length: 20, structure: '3 银行 + 13 账号', bbanPattern: n(3) + c(13), example: 'LU280019400644750000' },
  { code: 'MK', name: 'Macedonia', nameZh: '北马其顿', length: 19, structure: '3 银行 + 10 账号 + 2 校验', bbanPattern: n(15), example: 'MK07250120000058984' },
  { code: 'MG', name: 'Madagascar', nameZh: '马达加斯加', length: 27, structure: '23 位国内账号', bbanPattern: n(23), example: 'MG4600005030010101914016056' },
  { code: 'ML', name: 'Mali', nameZh: '马里', length: 28, structure: '1 字母 + 23 位数字', bbanPattern: a(1) + n(23), example: 'ML13ML0120100100020123456789' },
  { code: 'MT', name: 'Malta', nameZh: '马耳他', length: 31, structure: '4 银行 + 5 分行 + 18 账号', bbanPattern: a(4) + n(5) + c(18), example: 'MT84MALT011000012345MTLCAST001S' },
  { code: 'MR', name: 'Mauritania', nameZh: '毛里塔尼亚', length: 27, structure: '23 位国内账号', bbanPattern: n(23), example: 'MR1300020001010000123456753' },
  { code: 'MU', name: 'Mauritius', nameZh: '毛里求斯', length: 30, structure: '4 银行 + 2+2 分行 + 12 账号 + 3+3 附加', bbanPattern: a(4) + n(19) + a(3), example: 'MU17BOMM0101101030300200000MUR' },
  { code: 'MD', name: 'Moldova', nameZh: '摩尔多瓦', length: 24, structure: '2 银行码 + 18 账号', bbanPattern: c(20), example: 'MD24AG000225100013104168' },
  { code: 'MC', name: 'Monaco', nameZh: '摩纳哥', length: 27, structure: '与法国相同的 RIB 结构', bbanPattern: n(10) + c(11) + n(2), example: 'MC5811222000010123456789030' },
  { code: 'ME', name: 'Montenegro', nameZh: '黑山', length: 22, structure: '3 银行 + 13 账号 + 2 校验', bbanPattern: n(18), example: 'ME25505000012345678951' },
  { code: 'MA', name: 'Morocco', nameZh: '摩洛哥', length: 28, structure: '24 位国内账号', bbanPattern: n(24), example: 'MA64011519000001205000534921' },
  { code: 'MZ', name: 'Mozambique', nameZh: '莫桑比克', length: 25, structure: '21 位国内账号', bbanPattern: n(21), example: 'MZ59000100000011834194157' },
  { code: 'NL', name: 'Netherlands', nameZh: '荷兰', length: 18, structure: '4 位银行码 + 10 位账号', bbanPattern: a(4) + n(10), example: 'NL91ABNA0417164300' },
  { code: 'NI', name: 'Nicaragua', nameZh: '尼加拉瓜', length: 28, structure: '4 银行码 + 20 账号', bbanPattern: a(4) + n(20), example: 'NI04BAPR00000079357010003123' },
  { code: 'NE', name: 'Niger', nameZh: '尼日尔', length: 28, structure: '1 字母 + 23 位数字', bbanPattern: a(1) + n(23), example: 'NE58NE0380100100130305000268' },
  { code: 'NO', name: 'Norway', nameZh: '挪威', length: 15, structure: '4 银行 + 6 账号 + 1 校验', bbanPattern: n(11), example: 'NO9386011117947' },
  { code: 'PK', name: 'Pakistan', nameZh: '巴基斯坦', length: 24, structure: '4 银行码 + 16 账号', bbanPattern: a(4) + c(16), example: 'PK36SCBL0000001123456702' },
  { code: 'PL', name: 'Poland', nameZh: '波兰', length: 28, structure: '8 银行 + 16 账号', bbanPattern: n(24), example: 'PL61109010140000071219812874' },
  { code: 'PS', name: 'Palestine', nameZh: '巴勒斯坦', length: 29, structure: '4 银行码 + 21 账号', bbanPattern: a(4) + c(21), example: 'PS92PALS000000000400123456702' },
  { code: 'PT', name: 'Portugal', nameZh: '葡萄牙', length: 25, structure: '4 银行 + 4 分行 + 11 账号 + 2 校验', bbanPattern: n(21), example: 'PT50000201231234567890154' },
  { code: 'QA', name: 'Qatar', nameZh: '卡塔尔', length: 29, structure: '4 银行码 + 21 账号', bbanPattern: a(4) + c(21), example: 'QA58DOHB00001234567890ABCDEFG' },
  { code: 'XK', name: 'Kosovo', nameZh: '科索沃', length: 20, structure: '4 银行 + 10 账号 + 2 校验', bbanPattern: n(16), example: 'XK051212012345678906' },
  { code: 'RO', name: 'Romania', nameZh: '罗马尼亚', length: 24, structure: '4 银行码 + 16 账号', bbanPattern: a(4) + c(16), example: 'RO49AAAA1B31007593840000' },
  { code: 'LC', name: 'Saint Lucia', nameZh: '圣卢西亚', length: 32, structure: '4 银行码 + 24 账号', bbanPattern: a(4) + c(24), example: 'LC55HEMM000100010012001200023015' },
  { code: 'SM', name: 'San Marino', nameZh: '圣马力诺', length: 27, structure: '与意大利相同的结构', bbanPattern: a(1) + n(10) + c(12), example: 'SM86U0322509800000000270100' },
  { code: 'ST', name: 'Sao Tome Principe', nameZh: '圣多美和普林西比', length: 25, structure: '21 位国内账号', bbanPattern: n(21), example: 'ST23000200000289355710148' },
  { code: 'SA', name: 'Saudi', nameZh: '沙特', length: 24, structure: '2 银行 + 18 账号', bbanPattern: n(2) + c(18), example: 'SA0380000000608010167519' },
  { code: 'SN', name: 'Senegal', nameZh: '塞内加尔', length: 28, structure: '1 字母 + 23 位数字', bbanPattern: a(1) + n(23), example: 'SN12K0120100191000001234569' },
  { code: 'SC', name: 'Seychelles', nameZh: '塞舌尔', length: 31, structure: '4 银行 + 2+2 分行 + 16 账号 + 3 货币', bbanPattern: a(4) + n(20) + a(3), example: 'SC52BAHL01031234567890123456USD' },
  { code: 'SK', name: 'Slovakia', nameZh: '斯洛伐克', length: 24, structure: '4 银行 + 16 账号', bbanPattern: n(20), example: 'SK3112000000198742637541' },
  { code: 'SI', name: 'Slovenia', nameZh: '斯洛文尼亚', length: 19, structure: '5 银行 + 8 账号 + 2 校验', bbanPattern: n(15), example: 'SI56263300012039086' },
  { code: 'ES', name: 'Spain', nameZh: '西班牙', length: 24, structure: '4 银行 + 4 分行 + 2 校验 + 10 账号', bbanPattern: n(20), example: 'ES9121000418450200051332' },
  { code: 'SE', name: 'Sweden', nameZh: '瑞典', length: 24, structure: '3 清算号 + 17 账号', bbanPattern: n(20), example: 'SE4550000000058398257466' },
  { code: 'CH', name: 'Switzerland', nameZh: '瑞士', length: 21, structure: '5 银行 + 12 账号', bbanPattern: n(5) + c(12), example: 'CH9300762011623852957' },
  { code: 'TL', name: 'Timor Leste', nameZh: '东帝汶', length: 23, structure: '3 银行 + 16 账号', bbanPattern: n(19), example: 'TL380080012345678910157' },
  { code: 'TG', name: 'Togo', nameZh: '多哥', length: 28, structure: '1 字母 + 23 位数字', bbanPattern: a(1) + n(23), example: 'TG53TG0090604310346500400070' },
  { code: 'TN', name: 'Tunisia', nameZh: '突尼斯', length: 24, structure: '20 位国内账号', bbanPattern: n(20), example: 'TN5910006035183598478831' },
  { code: 'TR', name: 'Turkey', nameZh: '土耳其', length: 26, structure: '5 银行 + 1 保留位 + 16 账号', bbanPattern: n(5) + n(1) + c(16), example: 'TR330006100519786457841326' },
  { code: 'UA', name: 'Ukraine', nameZh: '乌克兰', length: 29, structure: '6 银行 + 19 账号', bbanPattern: n(6) + c(19), example: 'UA213223130000026007233566001' },
  { code: 'AE', name: 'UAE', nameZh: '阿联酋', length: 23, structure: '3 银行 + 16 账号', bbanPattern: n(19), example: 'AE070331234567890123456' },
  { code: 'GB', name: 'UK', nameZh: '英国', length: 22, structure: '4 银行码 + 6 分行 + 8 账号', bbanPattern: a(4) + n(14), example: 'GB29NWBK60161331926819' },
  { code: 'VG', name: 'Virgin Islands', nameZh: '英属维尔京群岛', length: 24, structure: '4 银行码 + 16 账号', bbanPattern: a(4) + n(16), example: 'VG96VPVG0000012345678901' },
]

const COUNTRY_MAP = new Map(IBAN_COUNTRIES.map((c) => [c.code, c]))

const SAMPLE_BANKS: Record<string, string[]> = {
  DE: ['10010010', '37040044', '50010517', '20050550'],
  GB: ['NWBK', 'HBUK', 'BARC', 'LOYD'],
  FR: ['20041', '30002', '10045', '18719'],
  ES: ['2100', '0049', '0182', '1465'],
  IT: ['05428', '03069', '01005', '02008'],
  NL: ['ABNA', 'INGB', 'RABO', 'SNSB'],
  BE: ['539', '001', '750', '310'],
  AT: ['19043', '12000', '20111', '14200'],
  CH: ['00762', '00230', '04835', '08726'],
  IE: ['AIBK', 'BOFI', 'ULSB'],
  PL: ['10901014', '10201026', '11401010'],
  SE: ['500', '3300', '600'],
  NO: ['8601', '1503', '9710'],
  DK: ['0040', '5301', '8117'],
  FI: ['123456', '405512', '331003'],
  LU: ['001', '014', '003'],
  RO: ['AAAA', 'BTRL', 'RNCB'],
  BG: ['BNBG', 'STSA', 'BPBI'],
  MT: ['MALT', 'VALL', 'MMEB'],
  TR: ['00061', '00012', '00032'],
  AE: ['033', '026', '003'],
  SA: ['80', '45', '10'],
  QA: ['DOHB', 'QNBA', 'CBQA'],
}

function randInt(max: number): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0]! % max
}

function pick<T>(arr: readonly T[]): T {
  return arr[randInt(arr.length)]!
}

function randomDigits(n: number): string {
  let s = ''
  for (let i = 0; i < n; i++) s += String(randInt(10))
  return s
}

function randomLetters(n: number): string {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let s = ''
  for (let i = 0; i < n; i++) s += A[randInt(26)]
  return s
}

function randomAlphaNum(n: number): string {
  const C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let s = ''
  for (let i = 0; i < n; i++) s += C[randInt(C.length)]
  return s
}

/** 大整数分段求 MOD 97 */
export function mod97(numeric: string): number {
  let remainder = 0
  for (let i = 0; i < numeric.length; i += 7) {
    const block = String(remainder) + numeric.slice(i, i + 7)
    remainder = Number(block) % 97
  }
  return remainder
}

export function expandIbanToNumeric(iban: string): string {
  let out = ''
  for (const ch of iban) {
    if (ch >= 'A' && ch <= 'Z') out += String(ch.charCodeAt(0) - 55)
    else out += ch
  }
  return out
}

export function ibanChecksumRemainder(iban: string): number {
  const compact = normalizeIban(iban)
  const rearranged = compact.slice(4) + compact.slice(0, 4)
  return mod97(expandIbanToNumeric(rearranged))
}

export function computeCheckDigits(country: string, bban: string): string {
  const provisional = `${country.toUpperCase()}00${bban.toUpperCase()}`
  const rem = ibanChecksumRemainder(provisional)
  return String(98 - rem).padStart(2, '0')
}

export function normalizeIban(iban: string): string {
  return iban.replace(/[\s-]/g, '').toUpperCase()
}

export function formatIban(iban: string): string {
  const compact = normalizeIban(iban)
  return compact.replace(/(.{4})/g, '$1 ').trim()
}

export function getCountry(code: string): IbanCountry | undefined {
  return COUNTRY_MAP.get(code.toUpperCase())
}

export function listCountries(): IbanCountry[] {
  return [...IBAN_COUNTRIES].sort((a, b) => a.name.localeCompare(b.name, 'en'))
}

/** 西班牙 CCC 校验位 */
function spanishCheckDigits(bank: string, branch: string, account: string): string {
  const weights = [1, 2, 4, 8, 5, 10, 9, 7, 3, 6]
  const calc = (value: string) => {
    const padded = value.padStart(10, '0')
    let sum = 0
    for (let i = 0; i < 10; i++) sum += Number(padded[i]) * weights[i]!
    const mod = 11 - (sum % 11)
    if (mod === 10) return '1'
    if (mod === 11) return '0'
    return String(mod)
  }
  return calc(`00${bank}${branch}`) + calc(account)
}

/** 比利时国内校验：前 10 位 % 97 */
function belgianCheckDigits(bankAccount10: string): string {
  const n = Number(bankAccount10) % 97
  return String(n === 0 ? 97 : n).padStart(2, '0')
}

/** 法国 RIB 密钥 */
function frenchRibKey(bank: string, branch: string, account: string): string {
  const mapChar = (ch: string) => {
    if (ch >= '0' && ch <= '9') return ch
    const code = ch.charCodeAt(0) - 65
    // A–I → 1–9, J–R → 1–9, S–Z → 2–9（传统 RIB 映射）
    if (code <= 8) return String(code + 1)
    if (code <= 17) return String(code - 8)
    return String(code - 16)
  }
  const numeric = [...(bank + branch + account)].map(mapChar).join('') + '00'
  const rem = mod97(numeric)
  return String(97 - rem).padStart(2, '0')
}

/** 挪威 MOD-11；余数为 1 时无合法校验位，返回 null */
function norwayCheckDigit(body10: string): string | null {
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]
  let sum = 0
  for (let i = 0; i < 10; i++) sum += Number(body10[i]) * weights[i]!
  const rem = sum % 11
  if (rem === 1) return null
  if (rem === 0) return '0'
  return String(11 - rem)
}

function buildBban(country: IbanCountry): string {
  const code = country.code
  const banks = SAMPLE_BANKS[code]

  switch (code) {
    case 'DE': {
      const bank = banks ? pick(banks) : randomDigits(8)
      return bank + randomDigits(10)
    }
    case 'GB':
    case 'IE': {
      const bank = banks ? pick(banks) : randomLetters(4)
      return bank + randomDigits(14)
    }
    case 'FR':
    case 'MC': {
      const bank = banks ? pick(banks) : randomDigits(5)
      const branch = randomDigits(5)
      const account = randomAlphaNum(11)
      return bank + branch + account + frenchRibKey(bank, branch, account)
    }
    case 'ES': {
      const bank = banks ? pick(banks) : randomDigits(4)
      const branch = randomDigits(4)
      const account = randomDigits(10)
      return bank + branch + spanishCheckDigits(bank, branch, account) + account
    }
    case 'IT':
    case 'SM': {
      const abi = banks ? pick(banks) : randomDigits(5)
      const cab = randomDigits(5)
      const account = randomAlphaNum(12)
      // CIN 简化：用随机字母（完整 CIN 算法较繁琐；国际 MOD-97 仍正确）
      return randomLetters(1) + abi + cab + account
    }
    case 'NL': {
      const bank = banks ? pick(banks) : randomLetters(4)
      return bank + randomDigits(10)
    }
    case 'BE': {
      const bank = banks ? pick(banks) : randomDigits(3)
      const account = randomDigits(7)
      return bank + account + belgianCheckDigits(bank + account)
    }
    case 'AT': {
      const bank = banks ? pick(banks) : randomDigits(5)
      return bank + randomDigits(11)
    }
    case 'CH': {
      const bank = banks ? pick(banks) : randomDigits(5)
      return bank + randomAlphaNum(12)
    }
    case 'NO': {
      for (let attempt = 0; attempt < 20; attempt++) {
        const bank = banks ? pick(banks) : randomDigits(4)
        const account = randomDigits(6)
        const body = bank + account
        const check = norwayCheckDigit(body)
        if (check != null) return body + check
      }
      return randomDigits(11)
    }
    case 'SE': {
      const bank = banks ? pick(banks) : randomDigits(3)
      return bank.padStart(3, '0').slice(0, 3) + randomDigits(17)
    }
    case 'TR': {
      const bank = banks ? pick(banks) : randomDigits(5)
      return bank + '0' + randomAlphaNum(16)
    }
    case 'AE': {
      const bank = banks ? pick(banks) : randomDigits(3)
      return bank + randomDigits(16)
    }
    case 'SA': {
      const bank = banks ? pick(banks) : randomDigits(2)
      return bank + randomAlphaNum(18)
    }
    case 'QA': {
      const bank = banks ? pick(banks) : randomLetters(4)
      return bank + randomAlphaNum(21)
    }
    case 'BR': {
      return randomDigits(23) + randomLetters(1) + randomAlphaNum(1) // 23n + a + c
    }
    default: {
      // 通用：按 pattern 填充；若有样例银行码则前缀替换
      let bban = ''
      for (const ch of country.bbanPattern) {
        if (ch === 'n') bban += randomDigits(1)
        else if (ch === 'a') bban += randomLetters(1)
        else bban += randomAlphaNum(1)
      }
      if (banks?.length) {
        const bank = pick(banks)
        if (bban.length >= bank.length) bban = bank + bban.slice(bank.length)
      }
      return bban
    }
  }
}

export function generateIban(countryCode: string): string {
  const country = getCountry(countryCode)
  if (!country) throw new Error(`不支持的国家码：${countryCode}`)

  let bban = buildBban(country)
  // 对齐长度
  const expectedBbanLen = country.length - 4
  if (bban.length < expectedBbanLen) bban = bban.padEnd(expectedBbanLen, '0')
  if (bban.length > expectedBbanLen) bban = bban.slice(0, expectedBbanLen)

  // 校验 pattern 字符集
  bban = [...bban]
    .map((ch, i) => {
      const p = country.bbanPattern[i] ?? 'c'
      if (p === 'n' && !/\d/.test(ch)) return String(randInt(10))
      if (p === 'a' && !/[A-Z]/.test(ch)) return randomLetters(1)
      return ch.toUpperCase()
    })
    .join('')

  const check = computeCheckDigits(country.code, bban)
  return `${country.code}${check}${bban}`
}

export function generateIbans(countryCode: string, count: number): string[] {
  const n = Math.min(100, Math.max(1, Math.floor(count)))
  const set = new Set<string>()
  let guard = 0
  while (set.size < n && guard < n * 30) {
    set.add(generateIban(countryCode))
    guard += 1
  }
  return [...set]
}

export type IbanValidation = {
  raw: string
  iban: string
  formatted: string
  valid: boolean
  country?: IbanCountry
  reason?: string
  checkDigits?: string
  bban?: string
}

export function validateIban(input: string): IbanValidation {
  const raw = input.trim()
  const iban = normalizeIban(raw)
  if (!iban) {
    return { raw, iban, formatted: '', valid: false, reason: '为空' }
  }
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) {
    return { raw, iban, formatted: formatIban(iban), valid: false, reason: '格式无效（需国家码+校验位+BBAN）' }
  }

  const code = iban.slice(0, 2)
  const country = getCountry(code)
  if (!country) {
    return {
      raw,
      iban,
      formatted: formatIban(iban),
      valid: false,
      reason: `暂未收录国家码 ${code}`,
      checkDigits: iban.slice(2, 4),
      bban: iban.slice(4),
    }
  }

  if (iban.length !== country.length) {
    return {
      raw,
      iban,
      formatted: formatIban(iban),
      valid: false,
      country,
      reason: `长度应为 ${country.length}，实际 ${iban.length}`,
      checkDigits: iban.slice(2, 4),
      bban: iban.slice(4),
    }
  }

  const bban = iban.slice(4)
  for (let i = 0; i < country.bbanPattern.length; i++) {
    const p = country.bbanPattern[i]!
    const ch = bban[i]!
    if (p === 'n' && !/\d/.test(ch)) {
      return {
        raw,
        iban,
        formatted: formatIban(iban),
        valid: false,
        country,
        reason: `BBAN 第 ${i + 1} 位应为数字`,
        checkDigits: iban.slice(2, 4),
        bban,
      }
    }
    if (p === 'a' && !/[A-Z]/.test(ch)) {
      return {
        raw,
        iban,
        formatted: formatIban(iban),
        valid: false,
        country,
        reason: `BBAN 第 ${i + 1} 位应为字母`,
        checkDigits: iban.slice(2, 4),
        bban,
      }
    }
  }

  const rem = ibanChecksumRemainder(iban)
  if (rem !== 1) {
    return {
      raw,
      iban,
      formatted: formatIban(iban),
      valid: false,
      country,
      reason: 'MOD-97 校验失败',
      checkDigits: iban.slice(2, 4),
      bban,
    }
  }

  return {
    raw,
    iban,
    formatted: formatIban(iban),
    valid: true,
    country,
    checkDigits: iban.slice(2, 4),
    bban,
  }
}

export function parseIbanInfo(input: string): IbanValidation {
  return validateIban(input)
}
