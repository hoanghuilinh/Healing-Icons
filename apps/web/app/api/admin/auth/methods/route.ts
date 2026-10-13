import { NextResponse } from "next/server";
import { adminUser, loginMethods } from "@/lib/auth";
import { tagSuggestionsEnabled } from "@/lib/suggest-tags";

// Which sign-in options exist, and who is signed in (for the admin UI).
export async function GET() {
  return NextResponse.json({
    ...loginMethods(),
    user: await adminUser(),
    tagSuggestions: tagSuggestionsEnabled(),
  });
}
