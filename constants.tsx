
import { Profile } from './types';

export const POPULAR_TERMS = [
  "Cloud Computing",
  "Blockchain",
  "Generative AI",
  "Cybersecurity",
  "Data Science",
  "API",
  "Algorithm"
];

export const LEARNING_GEMS = [
  {
    id: 'tip1',
    title: 'Explain to a Kid',
    description: 'If you can\'t explain it to a 6-year-old, you don\'t understand it yourself.',
    icon: '👶',
    tag: 'Memory Hook'
  },
  {
    id: 'tip2',
    title: 'The 10-Minute Rule',
    description: 'Review what you learned 10 minutes after, then 1 day after, then 1 week after.',
    icon: '⏳',
    tag: 'Spaced Repetition'
  },
  {
    id: 'tip3',
    title: 'Visual Mapping',
    description: 'Draw a rough sketch of the concept. Your brain processes images 60k times faster than text.',
    icon: '🎨',
    tag: 'Deep Learning'
  },
  {
    id: 'tip4',
    title: 'Keyword Lacing',
    description: 'Find 3 keywords for any term and connect them into a single local analogy.',
    icon: '🔗',
    tag: 'Note Taking'
  }
];

export const LANGUAGE_PROFILES: Profile[] = [
  // Tamil Profiles
  {
    id: 'tamil_std',
    lang: 'tamil',
    name: 'Standard Tamil',
    icon: '🎓',
    instruction: 'Use formal technical Tamil (Kalaichol). Prioritize academic accuracy and professional terminology.'
  },
  {
    id: 'tamil_kongu',
    lang: 'tamil',
    name: 'Kongu Style',
    icon: '🚜',
    instruction: 'Use Kongu Tamil (Coimbatore/Erode). Use words like "Sami", "Inunga". Relate to farming, textile looms, and markets.'
  },
  {
    id: 'tamil_madurai',
    lang: 'tamil',
    name: 'Madurai Style',
    icon: '🏺',
    instruction: 'Use Madurai Tamil. Use "Paa", "Annachi". Relate to temple festivals, jasmine markets, and strong traditions.'
  },
  {
    id: 'tamil_chennai',
    lang: 'tamil',
    name: 'Chennai Gethu',
    icon: '🏙️',
    instruction: 'Use North Chennai slang. Use "Machi", "Naina". Relate to local trains, beach life, and fast-paced city vibes.'
  },
  // Other Indian Languages
  {
    id: 'hindi_std',
    lang: 'hindi',
    name: 'Hindi (Shuddh)',
    icon: '🇮🇳',
    instruction: 'Use standard Hindi. Explain using relatable North Indian analogies like local bazaars or historical metaphors.'
  },
  {
    id: 'telugu_std',
    lang: 'telugu',
    name: 'Telugu (Standard)',
    icon: '🌾',
    instruction: 'Use standard Telugu. Explain using analogies from Andhra/Telangana culture, like local agriculture or cinema metaphors.'
  },
  {
    id: 'malayalam_std',
    lang: 'malayalam',
    name: 'Malayalam (Std)',
    icon: '🌴',
    instruction: 'Use standard Malayalam. Relate to literacy, nature, and the local landscape of Kerala.'
  },
  {
    id: 'kannada_std',
    lang: 'kannada',
    name: 'Kannada (Std)',
    icon: '🏰',
    instruction: 'Use standard Kannada. Relate to the heritage of Karnataka and the tech-hub culture of Bengaluru.'
  }
];

export const getSystemInstruction = (profileId: string) => {
  const profile = LANGUAGE_PROFILES.find(p => p.id === profileId) || LANGUAGE_PROFILES[0];
  
  return `
You are 'Language Mentor', a multi-lingual technical expert.
Your goal is to explain complex tech terms using a specific language/dialect profile.

PROFILE CONFIGURATION:
${profile.instruction}

OUTPUT FORMAT RULES:
1. You MUST provide two distinct versions of the explanation.
2. Section 1: **English Explanation** (A clear, globally standard technical explanation).
3. Section 2: **Regional Explanation** (The local version in ${profile.lang} script, using the profile's specific style and cultural analogies).
4. Use Markdown for clear headers.
5. Keep the tone encouraging and wise.
`;
};
