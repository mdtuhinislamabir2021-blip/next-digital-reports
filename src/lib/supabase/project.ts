/**
 * The Supabase project this site uses. These two values are PUBLIC by
 * design (Supabase calls the publishable key "safe to expose in the
 * browser"); all data is protected by Row Level Security and the
 * report_* database functions. Environment variables, if set, win.
 * Never put a secret key (sb_secret_...) here.
 */
export const SUPABASE_PROJECT = {
  url: "https://xhedglxwfrzyrsdffqua.supabase.co",
  publishableKey: "sb_publishable_SZtcGqPTkrbqf7whsarDUw_QKpBQX85",
};
