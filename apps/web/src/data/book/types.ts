export type BookItem = {
  hindi: string;
  tamil: string;
  roman?: string;
  english?: string;
  example?: string;
  exampleTamil?: string;
  cat?: string;
};

export type BookGroup = {
  title: string;
  note?: string;
  items: BookItem[];
};

export type BookTable = {
  title: string;
  headers: string[];
  rows: string[][];
};

export type BookQuiz = {
  q: string;
  options: string[];
  answer: number;
};

export type BookSection = {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
  layout: 'letters' | 'words' | 'sentences' | 'grammar';
  intro: string;
  groups?: BookGroup[];
  cards?: BookItem[];
  tables?: BookTable[];
  tips?: string[];
  quiz: BookQuiz[];
};
