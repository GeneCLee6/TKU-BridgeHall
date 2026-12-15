import { localized, type Widen } from './lib/i18n.ts'

/** All user-facing UI copy, in 繁體中文 and English (lib/i18n.ts). Content text lives in src/content instead. */
const zh = {
  appNameEn: 'TKU BridgeHall',
  appNameZh: '淡江橋館',
  /** The site's name in running text and the tab title: 淡江橋館, or TKU BridgeHall in English */
  appName: '淡江橋館',
  /** Between a page's name and the site's in the tab title */
  titleSeparator: '｜',
  /** After the tagline, before the next sentence */
  sentenceEnd: '。',
  tagline: '橋藝社的制度與牌局',
  /** The header's EN / 中 switch (lib/i18n.ts) */
  language: '介面語言',
  searchLabel: '搜尋特約、標籤或叫品',
  searchPlaceholder: '特約名稱或叫品，如 2♦',
  searchEmpty: '找不到符合的內容',
  /** Under the search results: the same words as a question to 問手冊 (E12, /ask) */
  askHandbook: (query: string) => `問手冊（AI）：「${query}」`,
  searchResults: (n: number) => `${n} 筆結果`,
  expandAll: '全部展開',
  collapseAll: '全部收合',
  expandConvention: '展開本特約',
  collapseConvention: '收合本特約',
  print: '列印',
  /** The 閱讀設定 panel (e9-t03) that holds what the header used to: theme, 字級, expand, print */
  reading: {
    open: '閱讀設定',
    close: '關閉閱讀設定',
    theme: '主題',
    themes: { system: '跟隨系統', light: '淺色', dark: '深色' },
    thisPage: '本頁',
    printPage: '列印本頁',
    printBook: '印整本',
    more: '更多顯示設定',
    unsaved: '預覽中，按儲存才保留',
  },
  /** The pages split out of the one-page handbook (e9-t04) */
  pages: {
    home: '首頁',
    book: '全書目錄',
    bookIntro: '整本橋譜在同一頁：每個特約都可以展開，也可以一次印整本。',
    toBook: '看全書目錄（整本一頁）',
    homeIntro: '從左邊的目錄或下面的分類挑一個特約開始讀；每個段落都有可分享的連結。',
    trail: '目前位置',
    sections: '本頁段落',
  },
  textSize: '字級',
  textSizeNames: { small: '小', medium: '中', large: '大', xlarge: '特大' },
  catalogue: '特約目錄',
  levelFilter: '依程度篩選',
  allLevels: '全部',
  conventionCount: (n: number) => `${n} 個特約`,
  copyLink: '複製連結',
  copied: '已複製連結',
  copyFailed: '無法複製，請手動複製網址',
  pending: '待確認',
  pendingCount: (n: number) => `${n} 項待確認`,
  pendingJump: '跳到第一個待確認',
  pendingAll: '待確認',
  pendingAllHint: '所有需要幹部確認的原文疑點',
  originalTitle: '原文標題',
  tags: '標籤',
  /** Convention.kind and Convention.level (CONTENT_GUIDE.md §2.1) */
  kinds: { system: '制度章節', convention: '特約', signal: '信號', defense: '防禦' },
  levels: { basic: '入門', intermediate: '進階', advanced: '高階' },
  /** Read before the visible name by screen readers */
  kindPrefix: '種類：',
  levelPrefix: '程度：',
  source: '來源文件',
  updated: '最後校對',
  call: '叫品',
  meaning: '意義',
  auction: '叫牌過程',
  /** A --- or -- cell in an auction diagram: the handouts' way of writing pass */
  auctionDash: 'Pass（原文寫作 ---）',
  notFound: '找不到這個特約或段落，可能網址有誤或內容已調整。',
  skipToContent: '跳到主要內容',
  references: '外部參考',
  referencesHint: '其他網站的橋牌參考資料',
  opensInNewTab: '（在新分頁開啟）',
  installApp: '安裝 App',
  installTitle: '安裝成手機 App',
  installIntro: '把淡江橋館放到手機主畫面，之後點圖示就能全螢幕開啟，沒有網路也能看。',
  installIos: 'iPhone／iPad：用 Safari 開啟本站，按下方的「分享」按鈕，再選「加入主畫面」。',
  installAndroid:
    'Android：用 Chrome 開啟本站，按右上角「⋮」，再選「安裝應用程式」或「加到主畫面」。',
  installClose: '關閉',
  updateAvailable: '有新版本可以使用。',
  updateReload: '重新整理',
  updateLater: '稍後',
  crashTitle: '這一頁出了點問題',
  crashBody: '錯誤已自動回報給幹部。重新整理通常就會好；如果一直發生，請告訴幹部你在做什麼。',

  loading: '載入中…',
  /** When a request fails without a message of its own (lib/api.ts) */
  networkError: '連不上伺服器，請確認網路後再試一次',
  serverError: (status: number) => `伺服器回應 ${status}`,
  /** A server error with no words in the interface language (lib/api.ts), by HTTP status */
  httpError: (status: number) =>
    status === 401
      ? '請先登入。'
      : status === 403
        ? '你沒有權限做這件事。'
        : status === 404
          ? '找不到這個項目，可能已經被刪除。'
          : status === 409
            ? '有人剛改過這個項目，請重新整理後再試。'
            : status === 413
              ? '檔案或內容太大了。'
              : status === 429
                ? '太頻繁了，請稍後再試。'
                : status >= 500
                  ? `伺服器發生錯誤（${status}），請稍後再試。`
                  : `伺服器不接受這個請求（${status}）。`,
  save: '儲存',
  saved: '已儲存',
  cancel: '取消',
  confirm: '確定',
  never: '—',
  backToBook: '回到橋譜',

  // Header: account menu
  // The header's sections (SiteNav)
  nav: {
    label: '網站導覽',
    book: '橋譜',
    library: '叢書',
    learn: '學習',
    practice: '練習',
    forum: '討論區',
    teams: '隊伍',
  },

  account: {
    signIn: '登入',
    menu: (name: string) => `${name} 的帳號選單`,
    mine: '我的帳號',
    teams: '隊伍與搭檔',
    admin: '社團管理',
    adminPending: (n: number) => `社團管理（${n} 筆待審核）`,
    newConvention: '新增特約',
    importFiles: '匯入檔案',
    signOut: '登出',
  },

  // Sign in, register, forgot password (the accounts are TKU BridgeTable's)
  auth: {
    login: '登入',
    register: '註冊',
    reset: '重設密碼',
    /** Under the login page's title: one line on what the site is; 這是什麼？ opens `aboutSite` */
    subtitle: '淡江橋藝社的社員手冊',
    whatIsThis: '這是什麼？',
    aboutSite:
      '淡江橋館是淡江大學橋藝社的線上社員手冊：社團的叫牌制度與特約、文章、練習與討論區。社員登入後閱讀；有權限的幹部也能線上編輯或匯入檔案。',
    resetIntro: '輸入帳號和社團邀請碼送出申請；管理員確認是你本人、核准後，會當面或私訊給你一組重設代碼。管理員帳號不能用這個方式，請用 Email 重設或請其他管理員重設。',
    // 忘記密碼 (TKU-BridgeTable e1-t36): ask the admins, then enter the code they hand over
    resetRequestButton: '送出申請',
    resetRequested: '已送出申請。管理員核准後會當面或私訊給你一組重設代碼，拿到後按下面的「輸入重設代碼」。',
    haveResetCode: '已經拿到重設代碼？',
    enterResetCode: '輸入重設代碼',
    resetCodeIntro: '輸入管理員給你的重設代碼和新密碼。改好後，你的帳號在所有裝置都會登出。',
    resetCode: '重設代碼',
    resetCodeHint: '例如 ABCDE-FGH23，3 天內有效，只能用一次',
    // 忘記密碼 by email (TKU-BridgeTable e1-t30), only when the club sends mail
    emailResetTitle: '用 Email 重設密碼',
    emailResetIntro: '輸入帳號或驗證過的 Email，重設連結會寄到你驗證過的 Email（30 分鐘內有效），在淡江橋牌桌設定新密碼。沒有驗證 Email 的帳號請改用「請管理員核准」。',
    emailAccount: '帳號或 Email',
    sendLink: '寄重設連結',
    linkSent: '如果這個帳號有驗證過的 Email，重設連結已經寄出，請到信箱查看（30 分鐘內有效）。沒收到的話，請改用「請管理員核准」。',
    haveEmail: '驗證過 Email？',
    resetByEmail: '用 Email 重設',
    byAdmin: '請管理員核准',
    shared: '淡江橋館與淡江橋牌桌共用一組帳號。',
    username: '帳號',
    usernameHint: (min: number, max: number) => `${min}–${max} 個字，中英文、數字與 _ . -`,
    password: '密碼',
    passwordHint: (min: number) => `至少 ${min} 個字`,
    newPassword: '新密碼',
    confirmPassword: '再輸入一次新密碼',
    passwordMismatch: '兩次輸入的新密碼不一樣',
    inviteCode: '邀請碼',
    inviteHint: '向社團幹部索取',
    note: '自我介紹（選填）',
    noteHint: '例如姓名、系級，方便管理員確認是社員',
    showPassword: '顯示密碼',
    hidePassword: '隱藏密碼',
    forgot: '忘記密碼？',
    backToLogin: '回到登入',
    noAccount: '還沒有帳號？',
    haveAccount: '已經有帳號？',
    applicationSent: (name: string) =>
      `已送出 ${name} 的申請。管理員核准後，就能用這個帳號登入淡江橋館和淡江橋牌桌。`,
    resetDone: '密碼已重設，請用新密碼登入。',
    signInFirst: '請先登入。',
    noPermission: '你的帳號還沒有這項權限，請管理員在「社團管理」開給你。',
    // 兩步驟登入 (TKU-BridgeTable e11-t31): set up on 淡江牌桌
    code: '驗證碼',
    codeHint: '這個帳號開了兩步驟登入：輸入驗證 App 上的 6 位數驗證碼；手機不見的話，輸入一組備用碼。',
    adminTwoFactorRequired: '管理員要先在淡江橋牌桌開啟兩步驟登入，才能使用管理與編輯功能。',
    adminTwoFactorSetup: '到淡江橋牌桌的「我的帳號」設定',
  },

  // 我的帳號
  me: {
    title: '我的帳號',
    permissions: '你的權限',
    admin: '管理員（可以使用全部功能）',
    none: '一般社員：可以閱讀。要線上編輯或匯入檔案，請管理員開權限。',
    changePassword: '修改密碼',
    currentPassword: '目前的密碼',
    toTable: '到淡江橋牌桌打牌',
  },

  permission: { bookEdit: '線上編輯', bookReview: '審核發布', bookImport: '匯入檔案', forumModerate: '討論區幹部' },

  // 社團管理
  admin: {
    title: '社團管理',
    intro: '這裡和淡江橋牌桌的管理頁管理同一批帳號。',
    tools: '其他工具',
    applications: '待審核的申請',
    noApplications: '目前沒有待審核的申請',
    about: '自我介紹',
    applied: '申請時間',
    from: (site: 'table' | 'book') => (site === 'book' ? '從淡江橋館申請' : '從淡江橋牌桌申請'),
    approve: '核准',
    reject: '拒絕',
    confirmReject: (name: string) => `確定拒絕 ${name} 的申請？`,
    members: '社員',
    memberCount: (n: number, max: number) => `${n} / ${max} 人`,
    role: '身分',
    adminRole: '管理員',
    memberRole: '社員',
    permissions: '橋譜權限',
    adminHasAll: '管理員有全部權限',
    joined: '加入',
    lastLogin: '最後登入',
    actions: '操作',
    resetPassword: '重設密碼',
    savePermissions: (n: number) => `儲存權限變更（${n} 人）`,
    permissionsUnsaved: '權限還沒儲存。',
    newPasswordFor: (name: string) => `${name} 的新密碼`,
    selfReset: (time: string) => `自行重設密碼：${time}`,
    resetRequestedAt: (time: string) => `申請重設密碼：${time}（到淡江橋牌桌管理頁核准）`,
    settings: '社團設定',
    maxUsers: '帳號上限',
    inviteCodeHint: '留空表示不需要邀請碼；社員申請重設忘記的密碼時也要填',
    more: '新增或刪除社員、設定管理員、關閉牌桌，請到淡江橋牌桌的管理頁。',
    tableAdmin: '淡江橋牌桌管理頁',
    adminOnly: '只有管理員可以使用這一頁。',
    editorIntro: '帳號、申請與社團設定只有管理員看得到；其他管理功能編輯者都能使用。',
  },






  // The handbook page, for editors
  online: {
    edit: (name: string) => `編輯：${name}`,
    edited: (by: string, time: string) => `線上修改：${by}，${time}`,
    added: (by: string, time: string) => `線上新增：${by}，${time}`,
    offline: '目前連不上伺服器，顯示的是上次載入的內容。',
    loadFailed: '這個特約的內容載入失敗，請檢查網路後再試一次。',
    retry: '再試一次',
    skipped: (n: number) => `有 ${n} 個線上修改的特約格式有誤，暫時沒有顯示，請到編輯器修正。`,
  },
  profiles: {
    /** The club profile's name when the Worker has not sent one (lib/profiles.ts) */
    club: '社團預設',
    /** The header's profile menu (e1-t12) */
    label: '制度集',
    scopes: { club: '社團', team: '隊伍', partnership: '搭檔' },
    loading: '正在載入制度集…',
    failed: '制度集載入失敗，暫時顯示社團版內容',
    showing: (name: string) => `目前顯示「${name}」`,
    /** Next to whatever a profile changed (e1-t13); text, not only colour */
    overridden: { club: '社團覆寫', team: '隊伍覆寫', partnership: '搭檔覆寫' },
    notes: { club: '社團備忘', team: '隊伍備忘', partnership: '搭檔備忘' },
  },
} as const

const en: Widen<typeof zh> = {
  appNameEn: 'TKU BridgeHall',
  appNameZh: 'TKU BridgeHall',
  appName: 'TKU BridgeHall',
  titleSeparator: ' | ',
  sentenceEnd: '. ',
  tagline: "The bridge club's system and tables",
  language: 'Language',
  searchLabel: 'Search conventions, tags or calls',
  searchPlaceholder: 'A convention or a call, e.g. 2♦',
  searchEmpty: 'Nothing matches',
  askHandbook: (query: string) => `Ask the handbook (AI): “${query}”`,
  searchResults: (n: number) => `${n} ${n === 1 ? 'result' : 'results'}`,
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  expandConvention: 'Expand this convention',
  collapseConvention: 'Collapse this convention',
  print: 'Print',
  reading: {
    open: 'Reading settings',
    close: 'Close reading settings',
    theme: 'Theme',
    themes: { system: 'System', light: 'Light', dark: 'Dark' },
    thisPage: 'This page',
    printPage: 'Print this page',
    printBook: 'Print the whole book',
    more: 'More display settings',
    unsaved: 'Previewing; press Save to keep it',
  },
  pages: {
    home: 'Home',
    book: 'Contents',
    bookIntro: 'The whole handbook on one page: every convention can be expanded, and the whole book printed at once.',
    toBook: 'See the full contents (whole book on one page)',
    homeIntro: 'Pick a convention from the contents on the left or the categories below; every section has a link you can share.',
    trail: 'You are here',
    sections: 'On this page',
  },
  textSize: 'Text size',
  textSizeNames: { small: 'S', medium: 'M', large: 'L', xlarge: 'XL' },
  catalogue: 'Conventions',
  levelFilter: 'Filter by level',
  allLevels: 'All',
  conventionCount: (n: number) => `${n} ${n === 1 ? 'convention' : 'conventions'}`,
  copyLink: 'Copy link',
  copied: 'Link copied',
  copyFailed: 'Could not copy; please copy the address by hand',
  pending: 'To confirm',
  pendingCount: (n: number) => `${n} to confirm`,
  pendingJump: 'Jump to the first item to confirm',
  pendingAll: 'To confirm',
  pendingAllHint: 'Every point in the original text that officers need to confirm',
  originalTitle: 'Original title',
  tags: 'Tags',
  kinds: { system: 'System chapter', convention: 'Convention', signal: 'Signal', defense: 'Defence' },
  levels: { basic: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
  kindPrefix: 'Type: ',
  levelPrefix: 'Level: ',
  source: 'Source document',
  updated: 'Last checked',
  call: 'Call',
  meaning: 'Meaning',
  auction: 'Auction',
  auctionDash: 'Pass (written --- in the original)',
  notFound: 'This convention or section was not found; the address may be wrong or the content has moved.',
  skipToContent: 'Skip to main content',
  references: 'External references',
  referencesHint: 'Bridge references on other websites',
  opensInNewTab: ' (opens in a new tab)',
  installApp: 'Install app',
  installTitle: 'Install as a phone app',
  installIntro: 'Put TKU BridgeHall on your home screen: tap the icon to open it full screen, even offline.',
  installIos: 'iPhone / iPad: open this site in Safari, tap the Share button, then “Add to Home Screen”.',
  installAndroid: 'Android: open this site in Chrome, tap “⋮” at the top right, then “Install app” or “Add to Home screen”.',
  installClose: 'Close',
  updateAvailable: 'A new version is available.',
  updateReload: 'Reload',
  updateLater: 'Later',
  crashTitle: 'Something went wrong on this page',
  crashBody: 'The error was reported to the officers automatically. Reloading usually fixes it; if it keeps happening, tell an officer what you were doing.',

  loading: 'Loading…',
  networkError: 'Cannot reach the server; check your connection and try again',
  serverError: (status: number) => `The server answered ${status}`,
  httpError: (status: number) =>
    status === 401
      ? 'Please sign in first.'
      : status === 403
        ? 'You do not have permission to do that.'
        : status === 404
          ? 'Not found; it may have been deleted.'
          : status === 409
            ? 'Someone changed this just now; reload and try again.'
            : status === 413
              ? 'The file or text is too large.'
              : status === 429
                ? 'Too many requests; please try again later.'
                : status >= 500
                  ? `Server error (${status}); please try again later.`
                  : `The server did not accept this request (${status}).`,
  save: 'Save',
  saved: 'Saved',
  cancel: 'Cancel',
  confirm: 'OK',
  never: '—',
  backToBook: 'Back to the handbook',

  nav: {
    label: 'Site navigation',
    book: 'Handbook',
    library: 'Library',
    learn: 'Learn',
    practice: 'Practice',
    forum: 'Forum',
    teams: 'Teams',
  },

  account: {
    signIn: 'Sign in',
    menu: (name: string) => `Account menu for ${name}`,
    mine: 'My account',
    teams: 'Teams and partners',
    admin: 'Club admin',
    adminPending: (n: number) => `Club admin (${n} waiting for review)`,
    newConvention: 'New convention',
    importFiles: 'Import files',
    signOut: 'Sign out',
  },

  auth: {
    login: 'Sign in',
    register: 'Register',
    reset: 'Reset password',
    subtitle: "The TKU Bridge Club's members' handbook",
    whatIsThis: 'What is this?',
    aboutSite:
      'TKU BridgeHall is the members-only online handbook of the Tamkang University Bridge Club (Taiwan): our bidding system and conventions, articles, practice and a forum. Officers with permission can also edit it online or import files.',
    resetIntro: "Enter your username and the club's invite code to send a request. Once an admin confirms it is you and approves, they will give you a reset code in person or by message. Admin accounts cannot use this; reset by email or ask another admin.",
    resetRequestButton: 'Send request',
    resetRequested: 'Request sent. Once an admin approves it they will give you a reset code in person or by message; then press “Enter reset code” below.',
    haveResetCode: 'Already have a reset code?',
    enterResetCode: 'Enter reset code',
    resetCodeIntro: 'Enter the reset code an admin gave you and a new password. After the change your account is signed out on every device.',
    resetCode: 'Reset code',
    resetCodeHint: 'e.g. ABCDE-FGH23; valid for 3 days, once only',
    emailResetTitle: 'Reset password by email',
    emailResetIntro: 'Enter your username or verified email. A reset link goes to your verified email (valid for 30 minutes), and you set the new password on TKU BridgeTable. Accounts without a verified email should use “Ask an admin”.',
    emailAccount: 'Username or email',
    sendLink: 'Send reset link',
    linkSent: 'If this account has a verified email, a reset link has been sent; check your inbox (valid for 30 minutes). If nothing arrives, use “Ask an admin”.',
    haveEmail: 'Verified your email?',
    resetByEmail: 'Reset by email',
    byAdmin: 'Ask an admin',
    shared: 'One account for TKU BridgeHall and TKU BridgeTable.',
    username: 'Username',
    usernameHint: (min: number, max: number) => `${min}–${max} characters: letters (including Chinese), digits and _ . -`,
    password: 'Password',
    passwordHint: (min: number) => `At least ${min} characters`,
    newPassword: 'New password',
    confirmPassword: 'New password again',
    passwordMismatch: 'The two new passwords do not match',
    inviteCode: 'Invite code',
    inviteHint: 'Ask a club officer',
    note: 'About you (optional)',
    noteHint: 'e.g. your name and department, so an admin can tell you are a member',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    forgot: 'Forgot password?',
    backToLogin: 'Back to sign in',
    noAccount: 'No account yet?',
    haveAccount: 'Already have an account?',
    applicationSent: (name: string) =>
      `Your application for ${name} has been sent. Once an admin approves it, you can sign in to TKU BridgeHall and TKU BridgeTable with it.`,
    resetDone: 'Your password has been reset; sign in with the new one.',
    signInFirst: 'Please sign in first.',
    noPermission: 'Your account does not have this permission yet; ask an admin to grant it in Club admin.',
    code: 'Verification code',
    codeHint: 'This account uses two-step sign-in: enter the 6-digit code from your authenticator app, or a backup code if you lost your phone.',
    adminTwoFactorRequired: 'Admins must turn on two-step sign-in on TKU BridgeTable before using admin and editing tools.',
    adminTwoFactorSetup: 'Set it up in My account on TKU BridgeTable',
  },

  me: {
    title: 'My account',
    permissions: 'Your permissions',
    admin: 'Admin (every feature)',
    none: 'Member: can read. To edit online or import files, ask an admin for permission.',
    changePassword: 'Change password',
    currentPassword: 'Current password',
    toTable: 'Play on TKU BridgeTable',
  },

  permission: { bookEdit: 'Edit online', bookReview: 'Review and publish', bookImport: 'Import files', forumModerate: 'Forum moderator' },

  admin: {
    title: 'Club admin',
    intro: 'This page manages the same accounts as the admin page on TKU BridgeTable.',
    tools: 'Other tools',
    applications: 'Applications waiting for review',
    noApplications: 'No applications waiting',
    about: 'About',
    applied: 'Applied',
    from: (site: 'table' | 'book') => (site === 'book' ? 'Applied on TKU BridgeHall' : 'Applied on TKU BridgeTable'),
    approve: 'Approve',
    reject: 'Reject',
    confirmReject: (name: string) => `Reject the application from ${name}?`,
    members: 'Members',
    memberCount: (n: number, max: number) => `${n} / ${max}`,
    role: 'Role',
    adminRole: 'Admin',
    memberRole: 'Member',
    permissions: 'Handbook permissions',
    adminHasAll: 'Admins have every permission',
    joined: 'Joined',
    lastLogin: 'Last sign-in',
    actions: 'Actions',
    resetPassword: 'Reset password',
    savePermissions: (n: number) => `Save permission changes (${n} ${n === 1 ? 'member' : 'members'})`,
    permissionsUnsaved: 'Permissions not saved yet.',
    newPasswordFor: (name: string) => `New password for ${name}`,
    selfReset: (time: string) => `Reset own password: ${time}`,
    resetRequestedAt: (time: string) => `Asked for a password reset: ${time} (approve on the TKU BridgeTable admin page)`,
    settings: 'Club settings',
    maxUsers: 'Account limit',
    inviteCodeHint: 'Leave empty for no invite code; members also enter it when asking to reset a forgotten password',
    more: 'To add or delete members, make admins or close the tables, use the TKU BridgeTable admin page.',
    tableAdmin: 'TKU BridgeTable admin page',
    adminOnly: 'Only admins can use this page.',
    editorIntro: 'Accounts, applications and club settings are for admins only; editors can use the other admin tools.',
  },

  online: {
    edit: (name: string) => `Edit: ${name}`,
    edited: (by: string, time: string) => `Edited online: ${by}, ${time}`,
    added: (by: string, time: string) => `Added online: ${by}, ${time}`,
    offline: 'Cannot reach the server; showing what was last loaded.',
    loadFailed: 'This convention failed to load; check your connection and try again.',
    retry: 'Try again',
    skipped: (n: number) => `${n} ${n === 1 ? 'convention edited online has' : 'conventions edited online have'} errors and ${n === 1 ? 'is' : 'are'} hidden for now; fix ${n === 1 ? 'it' : 'them'} in the editor.`,
  },
  profiles: {
    club: 'Club default',
    label: 'System profile',
    scopes: { club: 'Club', team: 'Team', partnership: 'Partnership' },
    loading: 'Loading system profiles…',
    failed: 'System profiles failed to load; showing the club version for now',
    showing: (name: string) => `Showing “${name}”`,
    overridden: { club: 'Club override', team: 'Team override', partnership: 'Partnership override' },
    notes: { club: 'Club note', team: 'Team note', partnership: 'Partnership note' },
  },
}

export const strings = localized('strings', { 'zh-TW': zh, en })
