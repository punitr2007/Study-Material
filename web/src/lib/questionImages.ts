const CDN = 'https://cdn.jsdelivr.net/gh/punitr2007/Study-Material@main';

export const isroImage = (paper: string, number: number) => `${CDN}/ISRO_Previous_Year_Papers/Questions/${paper}/${number}.webp`;
export const examImage = (course: string, paperKey: string, name: string) => `${CDN}/PYQ_Questions/${course}/${paperKey}/${name}.webp`;
export const gateImage = (year: number, name: string) => `${CDN}/GATE_ECE_Previous_Year_Papers/${year}/Questions/${name}.webp`;
