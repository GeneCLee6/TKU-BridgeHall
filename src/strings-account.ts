import { localized, type Widen } from './lib/i18n.ts'
/**
 * 個人檔案、頭像與他人檔案頁的介面文字（E11 `e11-t03`、`e11-t04`）. Kept apart from `strings.ts`, which the home page
 * carries in full: only the lazy account page and the forum import this (CLAUDE.md rule 4, the
 * home page's JS budget).
 */
const accountStringsZh = {
  avatar: '頭像',
  avatarHint: '兩站共用，淡江橋牌桌的名牌也會顯示。JPG、PNG 或 WebP；裁成正方形後上傳。',
  avatarChoose: '選擇圖片…',
  avatarRemove: '改回預設頭像',
  avatarRemoveConfirm: '確定改回預設頭像？目前的照片會刪掉。',
  avatarSaved: '頭像已更新',
  avatarRemoved: '已改回預設頭像',
  avatarBadFormat: '頭像只能是 JPEG、PNG 或 WebP 圖片',
  avatarUnreadable: '讀不出這張圖片，請換一張',
  avatarTooLarge: (kb: number) => `裁好的圖片超過 ${kb} KB，請放大一點或換一張`,
  cropTitle: '裁切頭像',
  cropHint: '拖曳圖片調整位置，用滑桿縮放；圓圈內是別人看到的樣子。也可以用方向鍵移動、＋／－縮放。',
  cropFrame: '頭像裁切範圍',
  cropZoom: '縮放',
  saving: '儲存中…',

  // 我的帳號 › 個人檔案 (e11-t04)
  profile: '個人檔案',
  profileHint: '兩站共用：淡江橋牌桌的名牌、社員分頁和你的檔案頁都會顯示。每一項都可以留空。',
  displayName: '顯示名稱',
  displayNameHint: (max: number) => `社團怎麼稱呼你，例如真名；登入仍用帳號名稱。最多 ${max} 字`,
  level: '自評程度',
  levelNone: '不填',
  levels: { beginner: '初學者', college: '大專', open: '公開組', master: '橋士組' },
  system: '常用制度',
  systemHint: (max: number) => `例如「淡江制度」或「2/1」，最多 ${max} 字`,
  bio: '自我介紹',
  bioCount: (n: number, max: number) => `${n} / ${max} 字`,
  profileSaved: '個人檔案已儲存',
  myPage: '看我的檔案頁',

  // 我的帳號 › 通知 (F4 靜音)
  notices: '通知',
  noticesHint: '通知在淡江橋牌桌的鈴鐺裡。',
  muteAdopted: '不接收採用特約的發布通知',
  muteAdoptedHint:
    '你的隊伍或搭檔制度集採用的特約發布新版本時，預設會通知你。勾選後不再收到這一類；你關注的特約、你送審的特約、改到你們覆寫段落的通知與建議統一照常。',
  noticesSaved: '通知設定已儲存',

  // 他人檔案頁 /u/:id (e11-t04)
  memberTitle: '社員檔案',
  memberGone: '找不到這位社員',
  username: (name: string) => `帳號 ${name}`,
  noBio: '還沒有自我介紹。',
  teams: '隊伍',
  noTeams: '不在任何隊伍裡',
  captain: '隊長',
  archived: '已封存',
  pairs: '搭檔',
  noPairs: '沒有現役的搭檔',
  pairWith: (name: string) => `與 ${name}`,
  pairTeam: (name: string) => `（${name}）`,
  postsLater: '最近貼文在討論區上線後顯示。',
  editMine: '在「我的帳號」編輯個人檔案',
  you: '（你）',
} as const

const accountStringsEn: Widen<typeof accountStringsZh> = {
  avatar: 'Avatar',
  avatarHint: 'Shared by both sites; your TKU BridgeTable name tag shows it too. JPG, PNG or WebP, cropped to a square before upload.',
  avatarChoose: 'Choose a picture…',
  avatarRemove: 'Use the default avatar',
  avatarRemoveConfirm: 'Go back to the default avatar? Your current photo will be deleted.',
  avatarSaved: 'Avatar updated',
  avatarRemoved: 'Default avatar restored',
  avatarBadFormat: 'The avatar must be a JPEG, PNG or WebP picture',
  avatarUnreadable: 'This picture cannot be read; please choose another',
  avatarTooLarge: (kb: number) => `The cropped picture is over ${kb} KB; zoom in a little or choose another`,
  cropTitle: 'Crop avatar',
  cropHint: 'Drag the picture to move it and use the slider to zoom; the circle is what others see. Arrow keys move it, + / − zoom.',
  cropFrame: 'Avatar crop area',
  cropZoom: 'Zoom',
  saving: 'Saving…',

  profile: 'Profile',
  profileHint: 'Shared by both sites: shown on your TKU BridgeTable name tag, the members tab and your profile page. Every field is optional.',
  displayName: 'Display name',
  displayNameHint: (max: number) => `What the club calls you, e.g. your real name; you still sign in with your username. Up to ${max} characters`,
  level: 'Self-assessed level',
  levelNone: 'Not given',
  levels: { beginner: 'Beginner', college: 'College', open: 'Open', master: 'Master' },
  system: 'Usual system',
  systemHint: (max: number) => `e.g. “TKU system” or “2/1”, up to ${max} characters`,
  bio: 'About me',
  bioCount: (n: number, max: number) => `${n} / ${max} characters`,
  profileSaved: 'Profile saved',
  myPage: 'See my profile page',

  notices: 'Notifications',
  noticesHint: 'Notifications are under the bell on TKU BridgeTable.',
  muteAdopted: 'No notifications when adopted conventions are published',
  muteAdoptedHint:
    "By default you are told when a convention adopted by your team's or partnership's system profile publishes a new version. Tick this to stop those; notices about conventions you follow, ones you sent for review, changes to sections you override, and suggestions still come as usual.",
  noticesSaved: 'Notification settings saved',

  memberTitle: 'Member profile',
  memberGone: 'This member was not found',
  username: (name: string) => `Username ${name}`,
  noBio: 'No introduction yet.',
  teams: 'Teams',
  noTeams: 'Not in any team',
  captain: 'Captain',
  archived: 'Archived',
  pairs: 'Partners',
  noPairs: 'No current partnerships',
  pairWith: (name: string) => `With ${name}`,
  pairTeam: (name: string) => ` (${name})`,
  postsLater: 'Recent posts will show here once the forum is live.',
  editMine: 'Edit your profile in My account',
  you: ' (you)',
}

export const accountStrings = localized('accountStrings', { 'zh-TW': accountStringsZh, en: accountStringsEn })
