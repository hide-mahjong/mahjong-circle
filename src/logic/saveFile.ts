/**
 * ファイルを端末に保存する。
 * iPhoneなどのタッチ端末では共有メニューを開き、「"ファイル"に保存」などを選んでもらう。
 * PCではそのままダウンロードする
 */
export async function saveFile(filename: string, content: string, type: string): Promise<void> {
  const file = new File([content], filename, { type })
  const isTouch = window.matchMedia('(pointer: coarse)').matches
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (e) {
      // 共有メニューを閉じただけのときは何もしない
      if (e instanceof DOMException && e.name === 'AbortError') return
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
}
