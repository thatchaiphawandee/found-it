// Hand-written to match supabase/migrations. If the schema grows, generate these
// instead with `npx supabase gen types typescript`.

export type Role = "student" | "admin";
export type ItemType = "lost" | "found";
export type ItemStatus = "active" | "pending" | "returned" | "closed";
// finder: the finder keeps it. office_pending: on its way to the discipline office. office: staff has it.
export type Custody = "finder" | "office_pending" | "office";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  created_at: string;
};

export type Item = {
  id: string;
  user_id: string;
  type: ItemType;
  title: string;
  description: string;
  category: string;
  color: string;
  location: string;
  event_date: string; // YYYY-MM-DD
  image_url: string | null;
  status: ItemStatus;
  custody: Custody;
  received_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ClaimStatus = "pending" | "approved" | "rejected" | "returned";

// Row returned by get_item_claims(): what a finder sees. Email only after approval.
export type ItemClaim = {
  id: string;
  status: ClaimStatus;
  verified: boolean;
  message: string;
  created_at: string;
  claimant_name: string;
  claimant_email: string | null;
};

// Row returned by get_my_claims(): what a claimant sees. Finder contact only after approval.
export type MyClaim = {
  id: string;
  status: ClaimStatus;
  verified: boolean;
  created_at: string;
  item_id: string;
  item_title: string;
  item_image_url: string | null;
  item_location: string;
  finder_name: string | null;
  finder_email: string | null;
  custody: Custody;
  pickup_code: string | null; // office items, once approved
};

// Row returned by get_office_queue(): the staff desk.
export type OfficeClaim = {
  claim_id: string;
  claim_status: "pending" | "approved";
  verified: boolean;
  message: string;
  claimed_at: string;
  claimant_name: string;
  claimant_email: string;
  pickup_code: string;
  item_id: string;
  item_title: string;
  item_image_url: string | null;
  custody: Custody;
  claimant_answer: string | null; // what the claimant typed
  secret_question: string | null;
  secret_answer: string | null; // the finder's answer; null for items reported before answers were kept
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};
