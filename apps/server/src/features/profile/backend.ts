/** What the photo endpoints need from Supabase Storage. Tests use an in-memory fake. */
export interface AvatarBackend {
  /** Signed URL to upload exactly this path once. */
  createUploadUrl(path: string): Promise<string>;
  createDownloadUrl(path: string, expiresInSeconds: number): Promise<string>;
  /** Names of the files in the user's folder. */
  list(userId: string): Promise<string[]>;
  remove(paths: string[]): Promise<void>;
  /** `prefs.avatar.path` of the user's profile, or null. */
  currentPath(userId: string): Promise<string | null>;
}
