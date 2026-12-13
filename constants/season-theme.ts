import { getKoreanSeason, Season } from '@/utils/season';

const themes = {
  spring: { accent: '#C44F78', pale: '#FFF2F6', header: ['#B34872', '#8B315D'] as const, ink: '#3B2631', image: require('../assets/seasons/spring.png'), trackerImage: require('../assets/seasons/tracker/spring.png') },
  summer: { accent: '#218543', pale: '#F0F9ED', header: ['#238946', '#146333'] as const, ink: '#193927', image: require('../assets/seasons/summer.png'), trackerImage: require('../assets/seasons/tracker/summer.png') },
  autumn: { accent: '#B65727', pale: '#FFF4E9', header: ['#B75D27', '#873A1C'] as const, ink: '#422C20', image: require('../assets/seasons/autumn.png'), trackerImage: require('../assets/seasons/tracker/autumn.png') },
  winter: { accent: '#2878AE', pale: '#EFF7FC', header: ['#377BA6', '#215579'] as const, ink: '#203A50', image: require('../assets/seasons/winter.png'), trackerImage: require('../assets/seasons/tracker/winter.png') },
};

export const getSeasonTheme = (season: Season = getKoreanSeason()) => themes[season];
