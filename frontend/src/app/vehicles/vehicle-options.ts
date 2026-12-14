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

const regions = new Intl.DisplayNames(['hr'], { type: 'region' });
const codes =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';
export const countries = codes
  .split(' ')
  .map((code) => ({ code, name: regions.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name, 'hr'));

const kwPerKs = 0.73549875;
export function horsepower(kw: number | null) {
  return kw === null ? null : Math.round(kw / kwPerKs);
}
export function kilowatts(ks: number | null) {
  return ks === null ? null : Number((ks * kwPerKs).toFixed(2));
}
