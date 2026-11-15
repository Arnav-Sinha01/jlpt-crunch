import sharp from 'sharp';
import fs from 'node:fs';
const svg = fs.readFileSync('public/icon.svg');
await sharp(svg).resize(192, 192).png().toFile('public/icon-192.png');
await sharp(svg).resize(512, 512).png().toFile('public/icon-512.png');
const pad = Buffer.from(fs.readFileSync('public/icon.svg', 'utf8').replace('rx="96"', 'rx="0"'));
await sharp(pad).resize(512, 512).png().toFile('public/icon-512-maskable.png');
console.log('icons ok');
