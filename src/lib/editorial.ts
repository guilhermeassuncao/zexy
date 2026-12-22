export interface ArchiveRecord {
  date: string;
  price: number;
  regular?: number;
  source: string;
  url: string;
  correctionUrl?: string;
}

export interface PriceObservation {
  time: number;
  price: number;
  regular?: number;
  reference?: ArchiveRecord;
}

export interface GameEditorial {
  id: string;
  summary?: string;
  fileSize?: string;
  priceArchive?: ArchiveRecord[];
  earlierHistory?: string;
  trailer?: { videoId: string; url: string };
  duration?: {
    url: string;
    source?: string;
    mainLabel?: string;
    extrasLabel?: string;
    main?: number;
    extras?: number;
    completion?: number;
    range?: { label: string; min: number; max: number };
  };
  ratings?: {
    source: string;
    scope: string;
    url: string;
    metrics: { label: string; value: number; unit: string; sample?: string }[];
  }[];
  reviews?: { source: string; author?: string; score?: string; url: string; takeaway?: string }[];
}
