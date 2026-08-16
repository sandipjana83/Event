export async function fetchEstimatedWait(tokenId: number, currentServingId: number): Promise<number | null> {
  try {
    const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "";
    const response = await fetch(`${BACKEND_URL}/api/estimate_wait?token_id=${tokenId}&current_serving_id=${currentServingId}`);
    if (!response.ok) {
      console.error("Failed to fetch estimate");
      return null;
    }
    const data = await response.json();
    return data.estimated_wait;
  } catch (error) {
    console.error("Error fetching wait estimate:", error);
    return null;
  }
}
