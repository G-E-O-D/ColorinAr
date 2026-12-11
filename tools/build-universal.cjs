const fs = require('node:fs');
const path = require('node:path');
const { encode, decode } = require('@msgpack/msgpack');

const root = path.resolve(__dirname, '..');
const resolve = p => path.join(root, p);

const groups = [
  {
    file: 'public/assets/markers/cuento.mind',
    targets: [
      {
        id: 'benja-pesca',
        book: 'benja',
        kind: 'flow',
        playbackMode: 'ar',
        videoSrc: './assets/videos/benja-color-alpha.mp4'
      },
      {
        id: 'benja-elefantes',
        book: 'benja',
        kind: 'elephant',
        playbackMode: 'ar',
        videoSrc: './assets/videos/elefantes.mp4'
      }
    ]
  }
];

if (process.argv.includes('--include-pragmi')) {
  groups.push({
    file: 'public/assets/pragmi/markers/pragmi.mind',
    targets: [
      {
        id: 'pragmi-01',
        book: 'pragmi',
        kind: 'video',
        playbackMode: 'immersive',
        videoSrc: './assets/pragmi/videos/pagina-01.mp4'
      },
      {
        id: 'pragmi-03',
        book: 'pragmi',
        kind: 'video',
        playbackMode: 'immersive',
        videoSrc: './assets/pragmi/videos/pagina-03.mp4'
      }
    ]
  });
}

const dataList = [];
const catalog = [];

for (const group of groups) {
  const source = resolve(group.file);

  if (!fs.existsSync(source)) {
    throw new Error('Marcador faltante: ' + group.file);
  }

  const content = decode(fs.readFileSync(source));

  if (content.v !== 2 || !Array.isArray(content.dataList)) {
    throw new Error('Formato incompatible: ' + group.file);
  }

  if (content.dataList.length !== group.targets.length) {
    throw new Error('Cantidad de marcadores incorrecta: ' + group.file);
  }

  content.dataList.forEach((item, i) => {
    const target = group.targets[i];
    const image = item.targetImage;

    if (!image || !image.width || !image.height ||
        !item.trackingData || !item.matchingData) {
      throw new Error('Marcador incompleto: ' + target.id);
    }

    const videoPath = resolve(
      target.videoSrc.replace('./', 'public/')
    );

    if (!fs.existsSync(videoPath)) {
      throw new Error('Video faltante: ' + videoPath);
    }

    const index = dataList.length;

    dataList.push(item);

    catalog.push({
      ...target,
      index,
      width: image.width,
      height: image.height
    });

    console.log(
      '[' + index + '] ' + target.id +
      ' | ' + image.width + 'x' + image.height +
      ' | ' + target.playbackMode
    );
  });
}

const binary = encode({ v: 2, dataList });

const verified = decode(binary);

if (verified.dataList.length !== catalog.length) {
  throw new Error('Error de validacion del catalogo');
}

fs.writeFileSync(
  resolve('public/assets/markers/universal.mind'),
  binary
);

fs.writeFileSync(
  resolve('src/clients/catalog.generated.ts'),
  'export const universalCatalog = ' +
  JSON.stringify(catalog, null, 2) +
  ' as const;\n'
);

console.log('');
console.log('CATALOGO UNIVERSAL GENERADO');
console.log('Marcadores: ' + catalog.length);
console.log('Peso: ' + (binary.length / 1024 / 1024).toFixed(2) + ' MB');
console.log('Validacion: OK');
