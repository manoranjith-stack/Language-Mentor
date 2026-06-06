
export type Language = 'tamil' | 'hindi' | 'telugu' | 'malayalam' | 'kannada';

export interface Profile {
  id: string;
  lang: Language;
  name: string;
  icon: string;
  instruction: string;
}

export interface Explanation {
  id: string;
  term: string;
  englishResponse: string;
  regionalResponse: string;
  timestamp: number;
  profileId: string;
}
