import { NextRequest } from "next/server";
import { handleSaveReview } from "@/backend/controllers/reviews.controller";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  return handleSaveReview(request, params.id);
}
