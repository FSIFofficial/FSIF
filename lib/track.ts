import { useEffect, useRef } from 'react'

// GA4 に独自の操作を記録する（計測タグは app/layout.tsx）。フォームの入力内容は送らない。
type TrackedEvent =
  | 'contact_submit' // お問い合わせの送信（すべての種類）
  | 'join_entry_submit' // うち「参加・エントリー」
  | 'partner_inquiry_submit' // うち「企業・団体との連携」
  | 'ohsumi_inquiry_submit' // うち「Ohsumi導入相談」
  | 'search' // サイト内検索
  | 'search_no_results' // サイト内検索で見つからなかった
  | 'share' // ニュースなどのシェア

export function trackEvent(name: TrackedEvent, params: Record<string, string> = {}) {
  const w = window as unknown as { gtag?: (...args: unknown[]) => void }
  w.gtag?.('event', name, params)
}

/** メールアドレスや電話番号らしいものは Google に送らない */
function safeSearchTerm(input: string) {
  const term = input.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
  const isPersonal = term.includes('@') || /\d{9,}/.test(term.replace(/[\s()+.-]/g, ''))
  return isPersonal ? '(除外)' : term.slice(0, 100)
}

/** 検索を記録する。入力の途中を送らないよう、2秒止まったときかページを離れたときに1回だけ送る */
export function useTrackSearch(query: string, resultCount: number) {
  const pending = useRef<(() => void) | null>(null)
  const lastSent = useRef('')

  useEffect(() => {
    const term = query.trim()
    pending.current = null
    if (!term || term === lastSent.current) return
    const send = () => {
      pending.current = null
      lastSent.current = term
      const params = { search_term: safeSearchTerm(term) }
      trackEvent('search', params)
      if (resultCount === 0) trackEvent('search_no_results', params)
    }
    pending.current = send
    const timer = setTimeout(send, 2000)
    return () => clearTimeout(timer)
  }, [query, resultCount])

  useEffect(() => {
    const flush = () => pending.current?.()
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])
}
