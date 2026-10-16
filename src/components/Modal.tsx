import { useEffect, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

/** 画面全体に重ねて表示する入力画面 */
export default function Modal({ title, onClose, children }: Props) {
  // 後ろの画面がスクロールしないようにする
  useEffect(() => {
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [])

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <header className="modal-header">
        <button type="button" className="modal-close" onClick={onClose}>
          閉じる
        </button>
        <span>{title}</span>
        <span className="modal-close-spacer" />
      </header>
      <div className="modal-body">{children}</div>
    </div>
  )
}
