// proje-4-aci.usdz: ilk dosya küçük bir metin katmanıdır (proje.usda) ve modeli "xformOp:rotateY = 000.0" ile çevirir.
// USDZ sıkıştırılmamış bir ZIP olduğundan açı aynı uzunlukta yazılır, yalnız o dosyanın CRC değeri yenilenir.
const MARK = 'xformOp:rotateY = ';

function crc32(bytes) {
  let c = ~0;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return ~c >>> 0;
}

/** Paketin kopyasını verilen açıyla (derece, tam sayı) döndürür */
export function turnUsdz(buffer, degrees) {
  const out = new Uint8Array(buffer.slice(0));
  const view = new DataView(out.buffer);
  const start = 30 + view.getUint16(26, true) + view.getUint16(28, true);
  const layer = out.subarray(start, start + view.getUint32(18, true));
  const at = new TextDecoder('latin1').decode(layer).indexOf(MARK);
  if (at < 0) throw new Error('Açı satırı bulunamadı');
  const angle = ((Math.round(degrees) % 360) + 360) % 360;
  layer.set(new TextEncoder().encode(String(angle).padStart(3, '0')), at + MARK.length);

  const crc = crc32(layer);
  view.setUint32(14, crc, true);
  const directory = view.getUint32(out.length - 22 + 16, true); // dosya sonu kaydı açıklamasız: 22 bayt
  if (view.getUint32(directory, true) !== 0x02014b50) throw new Error('ZIP dizini bulunamadı');
  view.setUint32(directory + 16, crc, true);
  return out;
}
