export interface KnowledgeChunkItem {
  id: string;
  section: string;
  tokens: number;
  similarity: number;
  content: string;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  type: 'pdf' | 'url' | 'markdown';
  formatLabel: string;
  status?: 'ready' | 'processing' | 'failed' | 'deferred';
  chunkCount: number;
  totalTokens: number;
  avgSim: number;
  size: string;
  updatedAt: string;
  chunks: KnowledgeChunkItem[];
}

export interface KnowledgeLiveBridge {
  loading: boolean;
  docs: KnowledgeDoc[];
  selectedChunks?: KnowledgeChunkItem[];
  chunksLoading?: boolean;
  canManage: boolean;
  submitting: boolean;
  error: string | null;
  onSelectDoc: (id: string | null) => void;
  onIngestFile: (file: File) => Promise<void>;
  onIngestUrl: (url: string, title?: string) => Promise<void>;
  onIngestText: (title: string, content: string) => Promise<void>;
  onDeleteSource: (id: string) => Promise<void>;
}
