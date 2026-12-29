const CDN = 'https://cdn.jsdelivr.net/gh/punitr2007/Study-Material@main';

export const isroImage = (paper: string, number: number) => `${CDN}/ISRO_Previous_Year_Papers/Questions/${paper}/${number}.webp`;
export const examImage = (course: string, paperKey: string, name: string) => `${CDN}/PYQ_Questions/${course}/${paperKey}/${name}.webp`;
