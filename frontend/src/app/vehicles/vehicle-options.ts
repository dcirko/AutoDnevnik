export const bodyTypes = {
  sedan: 'Limuzina',
  hatchback: 'Hatchback',
  liftback: 'Liftback',
  wagon: 'Karavan',
  suv: 'SUV / crossover',
  coupe: 'Coupé',
  convertible: 'Kabriolet',
  mpv: 'Monovolumen',
  pickup: 'Pick-up',
  van: 'Kombi',
  other: 'Ostalo',
};

export const transmissions = {
  manual: 'Ručni',
  automatic: 'Automatski',
  automated_manual: 'Automatizirani ručni',
  dct: 'S dvostrukom spojkom (DCT)',
  cvt: 'Bezstupanjski (CVT)',
  single_speed: 'Jednostupanjski',
  other: 'Ostalo',
};

export const driveTypes = {
  fwd: 'Prednji (FWD)',
  rwd: 'Stražnji (RWD)',
  awd: 'Svi kotači (AWD)',
  '4wd': 'Četiri kotača (4WD)',
};

export const emissionStandards = {
  none: 'Bez Euro norme',
  euro1: 'Euro 1',
  euro2: 'Euro 2',
  euro3: 'Euro 3',
  euro4: 'Euro 4',
  euro5: 'Euro 5',
  euro6: 'Euro 6',
  euro6b: 'Euro 6b',
  euro6c: 'Euro 6c',
  euro6d_temp: 'Euro 6d-TEMP',
  euro6d: 'Euro 6d',
  euro6e: 'Euro 6e',
  euro7: 'Euro 7',
  other: 'Ostalo',
};

const manufacturers = [
  { codes: ['WVW', 'WVG', 'WV1', 'WV2'], make: 'Volkswagen', country: 'Njemačka' },
  { codes: ['WAU', 'WA1', 'WUA'], make: 'Audi', country: 'Njemačka' },
  { codes: ['WBA', 'WBS', 'WBX', 'WBY'], make: 'BMW', country: 'Njemačka' },
  { codes: ['W0L', 'W0V'], make: 'Opel', country: 'Njemačka' },
  { codes: ['WDB', 'WDD', 'WDC', 'W1K', 'W1N'], make: 'Mercedes-Benz', country: 'Njemačka' },
  { codes: ['WF0'], make: 'Ford', country: 'Njemačka' },
  { codes: ['WP0', 'WP1'], make: 'Porsche', country: 'Njemačka' },
  { codes: ['TMB'], make: 'Škoda', country: 'Češka' },
  { codes: ['TMA'], make: 'Hyundai', country: 'Češka' },
  { codes: ['U5Y'], make: 'Kia', country: 'Slovačka' },
  { codes: ['VF1'], make: 'Renault', country: 'Francuska' },
  { codes: ['VF3'], make: 'Peugeot', country: 'Francuska' },
  { codes: ['VF7'], make: 'Citroën', country: 'Francuska' },
  { codes: ['VSS'], make: 'SEAT', country: 'Španjolska' },
  { codes: ['ZFA'], make: 'Fiat', country: 'Italija' },
  { codes: ['ZAR'], make: 'Alfa Romeo', country: 'Italija' },
  { codes: ['UU1'], make: 'Dacia', country: 'Rumunjska' },
  { codes: ['YV1', 'YV4'], make: 'Volvo', country: 'Švedska' },
  { codes: ['JTD', 'JTN'], make: 'Toyota', country: 'Japan' },
  { codes: ['JN1'], make: 'Nissan', country: 'Japan' },
  { codes: ['JHM'], make: 'Honda', country: 'Japan' },
  { codes: ['1HG'], make: 'Honda', country: 'SAD' },
  { codes: ['5YJ'], make: 'Tesla', country: 'SAD' },
  { codes: ['KMH'], make: 'Hyundai', country: 'Južna Koreja' },
];

export function vinManufacturer(vin?: string | null, make = '') {
  const code = vin?.trim().toUpperCase().slice(0, 3);
  if (!code || code.length < 3) return null;
  const manufacturer = manufacturers.find((item) => item.codes.includes(code));
  if (!manufacturer) return null;

  const normalized = (name: string) =>
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z0-9]/g, '');
  const brand = normalized(make);
  const matches =
    brand === normalized(manufacturer.make) ||
    (manufacturer.make === 'Volkswagen' && brand === 'vw') ||
    (manufacturer.make === 'Mercedes-Benz' && brand === 'mercedes');
  return { ...manufacturer, code, mismatch: !!brand && !matches };
}

const kwPerKs = 0.73549875;
export function horsepower(kw: number | null) {
  return kw === null ? null : Math.round(kw / kwPerKs);
}
export function kilowatts(ks: number | null) {
  return ks === null ? null : Number((ks * kwPerKs).toFixed(2));
}
