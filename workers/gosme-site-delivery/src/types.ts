export type SlugIndexEntry = {
  release_id: string;
  output_sha256?: string;
  updated_at: string;
};

export type Env = {
  PARENT_HOST: string;
  DELIVERY_MODE: "r2";
  RELEASES: R2Bucket;
  SLUG_INDEX: KVNamespace;
};