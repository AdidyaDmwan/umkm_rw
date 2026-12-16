// Foto dari kamera HP biasanya 3–8 MB dan berukuran besar. Sebelum diunggah,
// foto dikecilkan di HP warga: unggahan lebih cepat, hemat kuota, dan tidak
// melewati batas 2 MB di server.

const MAX_SIDE = 1600 // piksel, sisi terpanjang; cukup tajam untuk layar HP
const QUALITY = 0.82
const SMALL_ENOUGH = 400 * 1024 // foto di bawah ini yang sudah kecil dibiarkan

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Foto tidak bisa dibaca.'))
    }
    image.src = url
  })
}

function canvasToBlob(canvas, type) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY))
}

/**
 * Kecilkan foto ke sisi terpanjang 1600 px dalam format WebP (atau JPEG bila
 * browser tidak mendukung WebP). Bila gagal, foto asli dikembalikan apa adanya
 * dan server yang akan menolaknya bila terlalu besar.
 */
export async function compressImage(file) {
  if (!file?.type?.startsWith('image/')) return file

  try {
    const image = await loadImage(file)
    const longestSide = Math.max(image.naturalWidth, image.naturalHeight)
    if (file.size <= SMALL_ENOUGH && longestSide <= MAX_SIDE) return file

    const scale = Math.min(1, MAX_SIDE / longestSide)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const context = canvas.getContext('2d')
    // Latar putih supaya bagian transparan PNG tidak menjadi hitam di JPEG
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    let blob = await canvasToBlob(canvas, 'image/webp')
    if (!blob || blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg')
    if (!blob || blob.size >= file.size) return file

    const extension = blob.type === 'image/webp' ? 'webp' : 'jpg'
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto'
    return new File([blob], `${baseName}.${extension}`, { type: blob.type, lastModified: Date.now() })
  } catch {
    return file
  }
}
