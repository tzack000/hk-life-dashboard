export interface BlogRetweet {
  user: string | null;
  text: string;
  deleted: boolean;
}

export interface BlogPost {
  id: string;
  url: string;
  createdAt: string;
  year: string;
  month: string;
  source: string;
  region: string | null;
  isRetweet: boolean;
  text: string;
  retweet: BlogRetweet | null;
  picCount: number;
  images: string[];
  likes: number;
  comments: number;
  reposts: number;
  tags: string[];
}

export interface BlogYearSummary {
  year: string;
  total: number;
  original: number;
  retweet: number;
}

export interface BlogArchiveMeta {
  uid: string;
  author: string;
  bio: string;
  location: string;
  profileUrl: string;
  statusesCount: number;
  fetchedCount: number;
  originalCount: number;
  retweetCount: number;
  totalPics: number;
  postsWithPics?: number;
  dateRange: {
    oldest: string;
    newest: string;
  };
  fetchedAt: string;
  years: BlogYearSummary[];
}

export interface BlogArchivePayload {
  meta: BlogArchiveMeta;
  posts: BlogPost[];
}
