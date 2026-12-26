/**
 * ファイルを端末に保存する。
 * iPhoneなどのタッチ端末では共有メニューを開き、「"ファイル"に保存」などを選んでもらう。
 * PCではそのままダウンロードする。
 * 共有メニューを閉じて中止したときは false を返す
 */
export async function saveFile(filename: string, content: string, type: string): Promise<boolean> {
  const file = new File([content], filename, { type })
  const isTouch = window.matchMedia('(pointer: coarse)').matches
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
