// A job card (GET /api/jobs)
export type JobKind = "local" | "remote";

export type Job = {
  id: number;
  kind: JobKind;
  title: string | null;
  company: string | null;
  location: string | null;
  salary: string | null;
  deadline: string | null;
  category: string | null;
  region: string | null; // remote jobs: Worldwide | Africa | EMEA
  jobType: string | null;
  sourceChannel: string;
  applyEmail: string | null;
  applyLink: string | null;
  applyPhone: string | null;
  postedAt: string | null;
};

export type JobsPage = {
  jobs: Job[];
  total: number;
  page: number;
  pages: number;
  hasMore: boolean;
};

export type Category = {
  name: string;
  count: number;
};

export type Facets = { regions: Category[]; jobTypes: Category[] };
export type Counts = { local: number; remote: number };

// The "Read more" part made by the collector's parser
export type JobSection = {
  title: string;
  items: { text: string; bullet: boolean }[];
};

export type JobDetails = {
  facts: Record<string, string>;
  sections: JobSection[];
  coverage: number;
};

// One full job (GET /api/jobs/:id)
export type JobDetail = Job & {
  rawText: string;
  details: JobDetails | null;
};
