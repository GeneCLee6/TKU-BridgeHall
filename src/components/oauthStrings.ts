// Text of 用 Google 登入 and 用 LINE 登入 on the login page (TKU-BridgeTable e1-t31, e1-t32). Kept
// out of strings.ts so the home page's download does not grow.

import { localized, type Widen } from '../lib/i18n.ts'

/** What the button and the code step say, per provider */
const provider = (name: 'Google' | 'LINE', signIn: string) => ({
  signIn,
  codeIntro: `這個帳號開了兩步驟登入，用 ${name} 登入也要輸入驗證 App 上的 6 位數驗證碼；手機不見的話，輸入一組備用碼。`,
  error: `${name} 登入沒有完成，請再試一次。`,
})

const oauthStringsZh = {
  or: '或',
  codeTitle: '輸入驗證碼',
  code: '驗證碼',
  submit: '登入',
  usePassword: '改用帳號密碼登入',
  /** The button texts follow each brand's guidelines (Google's own Traditional Chinese wording) */
  google: provider('Google', '使用 Google 帳戶登入'),
  line: provider('LINE', '用 LINE 登入'),
  /** The Worker sends the browser back with a message code; these are the ones it can send here */
  errors: {
    googleOff: '社團還沒有開放 Google 登入。',
    googleFailed: 'Google 登入沒有完成，請再試一次。',
    googleNotLinked:
      '這個 Google 帳號還沒有綁定社團帳號：請用帳號密碼登入，到淡江橋牌桌的「我的帳號」綁定 Google；新社員請先申請加入。',
    googleTaken: '這個 Google 帳號已經綁定在另一個社團帳號。',
    lineOff: '社團還沒有開放 LINE 登入。',
    lineFailed: 'LINE 登入沒有完成，請再試一次。',
    lineNotLinked: '這個 LINE 帳號還沒有綁定社團帳號：請用帳號密碼登入，到淡江橋牌桌的「我的帳號」綁定 LINE；新社員請先申請加入。',
    lineTaken: '這個 LINE 帳號已經綁定在另一個社團帳號。',
    awaitingApproval: '你的申請還在等管理員核准。',
    slowDown: '太頻繁了，請稍後再試。',
  } as Record<string, string>,
}

const providerEn = (name: 'Google' | 'LINE', signIn: string) => ({
  signIn,
  codeIntro: `This account uses two-step sign-in, so signing in with ${name} also needs the 6-digit code from your authenticator app, or a backup code if you lost your phone.`,
  error: `${name} sign-in did not finish; please try again.`,
})

const oauthStringsEn: Widen<typeof oauthStringsZh> = {
  or: 'or',
  codeTitle: 'Enter verification code',
  code: 'Verification code',
  submit: 'Sign in',
  usePassword: 'Sign in with username and password instead',
  google: providerEn('Google', 'Sign in with Google'),
  line: providerEn('LINE', 'Log in with LINE'),
  errors: {
    googleOff: 'The club has not turned on Google sign-in yet.',
    googleFailed: 'Google sign-in did not finish; please try again.',
    googleNotLinked:
      'This Google account is not linked to a club account: sign in with your username and password and link Google in My account on TKU BridgeTable. New members, please apply to join first.',
    googleTaken: 'This Google account is already linked to another club account.',
    lineOff: 'The club has not turned on LINE sign-in yet.',
    lineFailed: 'LINE sign-in did not finish; please try again.',
    lineNotLinked:
      'This LINE account is not linked to a club account: sign in with your username and password and link LINE in My account on TKU BridgeTable. New members, please apply to join first.',
    lineTaken: 'This LINE account is already linked to another club account.',
    awaitingApproval: 'Your application is still waiting for an admin to approve it.',
    slowDown: 'Too many attempts; please try again later.',
  },
}

export const oauthStrings = localized('oauthStrings', { 'zh-TW': oauthStringsZh, en: oauthStringsEn })
