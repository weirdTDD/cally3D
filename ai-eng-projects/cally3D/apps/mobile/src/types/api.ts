export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
}

export interface PersonalWorkspace {
  id: string;
  owner_id: string;
}

export interface BootstrapResponse {
  profile: Profile;
  workspace: PersonalWorkspace;
}

export interface JournalEntry {
  id: string;
  workspace_id: string;
  owner_id: string;
  title: string;
  body: string;
  entry_type: "note";
  occurred_at: string;
  created_at: string;
  updated_at: string;
}

export interface JournalEntryPage {
  items: JournalEntry[];
  limit: number;
  offset: number;
}
