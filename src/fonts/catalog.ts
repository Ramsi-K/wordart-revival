// Metadata for the bundled starter fonts. Values come from each
// public/fonts/<id>/CREDITS.md. A test checks the files and reserved names.

export type StarterFont = {
  id: string; // folder name in public/fonts
  displayName: string;
  file: string;
  designer: string;
  copyright: string;
  sourceUrl: string;
  license: 'OFL-1.1';
  licenseFile: string;
  reservedNames: string[];
};

export const STARTER_FONTS: readonly StarterFont[] = [
  {
    id: 'poppins',
    displayName: 'Poppins',
    file: 'Poppins-Regular.ttf',
    designer: 'Indian Type Foundry, Jonny Pinhorn, Ninad Kale',
    copyright: 'Copyright 2020 The Poppins Project Authors',
    sourceUrl: 'https://github.com/itfoundry/Poppins',
    license: 'OFL-1.1',
    licenseFile: 'OFL.txt',
    reservedNames: [],
  },
  {
    id: 'bungee',
    displayName: 'Bungee',
    file: 'Bungee-Regular.ttf',
    designer: 'David Jonathan Ross',
    copyright: 'Copyright 2023 The Bungee Project Authors',
    sourceUrl: 'https://github.com/djrrb/Bungee',
    license: 'OFL-1.1',
    licenseFile: 'OFL.txt',
    reservedNames: [],
  },
  {
    id: 'abrilfatface',
    displayName: 'Abril Fatface',
    file: 'AbrilFatface-Regular.ttf',
    designer: 'TypeTogether',
    copyright:
      'Copyright (c) 2011, TypeTogether, with Reserved Font Names "Abril" and "Abril Fatface"',
    sourceUrl: 'https://github.com/googlefonts/abrilfatface',
    license: 'OFL-1.1',
    licenseFile: 'OFL.txt',
    reservedNames: ['Abril', 'Abril Fatface'],
  },
  {
    id: 'creepster',
    displayName: 'Creepster',
    file: 'Creepster-Regular.ttf',
    designer: 'Sideshow (Font Diner)',
    copyright:
      'Copyright (c) 2011, Font Diner, Inc DBA Sideshow, with Reserved Font Names "Creepster"',
    sourceUrl: 'https://github.com/googlefonts/creepster',
    license: 'OFL-1.1',
    licenseFile: 'OFL.txt',
    reservedNames: ['Creepster'],
  },
  {
    id: 'sourcesans3',
    displayName: 'Source Sans 3',
    file: 'SourceSans3-Regular.otf',
    designer: 'Paul D. Hunt (Adobe)',
    copyright: "Copyright 2010-2024 Adobe, with Reserved Font Name 'Source'",
    sourceUrl: 'https://github.com/adobe-fonts/source-sans',
    license: 'OFL-1.1',
    licenseFile: 'OFL.txt',
    reservedNames: ['Source'],
  },
  {
    id: 'zillaslab',
    displayName: 'Zilla Slab',
    file: 'ZillaSlab-Regular.ttf',
    designer: 'Typotheque (for Mozilla)',
    copyright: 'Copyright 2017, The Mozilla Foundation',
    sourceUrl: 'https://github.com/google/fonts/tree/main/ofl/zillaslab',
    license: 'OFL-1.1',
    licenseFile: 'OFL.txt',
    reservedNames: [],
  },
];
