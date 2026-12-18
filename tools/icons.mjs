// Four arithmetic signs on a green tile.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u = 40 * (x + .5) / n, v = 40 * (y + .5) / n;
    const dx = u - (u < 20 ? 12 : 28), dy = v - (v < 20 ? 12 : 28);
    const bar = (a, b) => Math.hypot(Math.max(0, Math.abs(a) - 5), b) < 1.3;
    const ink = v < 20 ? bar(dx, dy) || (u < 20 && bar(dy, dx))
      : u < 20 ? bar((dx+dy)/Math.SQRT2, (dx-dy)/Math.SQRT2) || bar((dx-dy)/Math.SQRT2, (dx+dy)/Math.SQRT2)
      : bar(dx,dy) || Math.hypot(dx,Math.abs(dy)-4.5)<1.55;
    data.writeUIntBE(ink ? 0xfffdf5 : 0x34765c, y*(n*3+1)+1+x*3, 3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
