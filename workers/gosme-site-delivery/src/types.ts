export type SlugIndexEntry = {
  release_id: string;
  output_sha256?: string;
  updated_at: string;
};

export type Env = {
  PARENT_HOST: string;
  DELIVERY_MODE: "r2";
  /** Production publish delivery */
  RELEASES: R2Bucket;
  SLUG_INDEX: KVNamespace;
  /** Staging publish delivery (demo- slug prefix on gosme.my) */
  RELEASES_STAGING: R2Bucket;
  SLUG_INDEX_STAGING: KVNamespace;
  STAGING_SLUG_PREFIX?: string;
};