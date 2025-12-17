import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface RequestBody {
  inputs: Record<string, unknown>;
  breakdown: Record<string, number>;
  results: {
    lowEstimateMinutes: number;
    likelyEstimateMinutes: number;
    highEstimateMinutes: number;
    crewHours: number;
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    
    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({ error: "Gemini API key not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body: RequestBody = await req.json();
    const { inputs, breakdown, results } = body;

    const prompt = `You are an expert moving consultant analyzing a time estimate for a moving job. 

Provide a concise explanation (3-4 paragraphs) covering:
1. Why this estimate makes sense given the job parameters
2. Key time drivers (what's adding the most time)
3. Risk factors that could affect the estimate

Important: You must NOT change or recalculate any numbers. The calculations are already done and are the source of truth. Your role is only to explain them in plain English.

Job Details:
- Crew Size: ${inputs.crewSize}
- Bedrooms: ${inputs.bedrooms}
- Boxes: ${inputs.boxes}
- Large Furniture: ${inputs.largeFurniture}
- Appliances: ${inputs.appliances}
- Specialty Items: ${inputs.specialtyItems}
- Travel Time: ${breakdown.travel} minutes
- Origin Floor: ${inputs.originFloor}, Elevator: ${inputs.originHasElevator ? "Yes" : "No"}
- Destination Floor: ${inputs.destinationFloor}, Elevator: ${inputs.destinationHasElevator ? "Yes" : "No"}
- Packing: ${inputs.needsPacking ? "Yes" : "No"}
- Unpacking: ${inputs.needsUnpacking ? "Yes" : "No"}

Time Breakdown:
- Travel: ${breakdown.travel} min
- Base Setup: ${breakdown.baseSetup} min
- Inventory: ${breakdown.inventory} min
- Bedrooms: ${breakdown.bedrooms} min
- Origin Access: ${breakdown.originAccess} min
- Destination Access: ${breakdown.destinationAccess} min
- Services: ${breakdown.services} min
- Specialty Items: ${breakdown.specialtyItems} min

Estimates:
- Low: ${results.lowEstimateMinutes} minutes
- Likely: ${results.likelyEstimateMinutes} minutes
- High: ${results.highEstimateMinutes} minutes
- Total Crew Hours: ${results.crewHours}

Provide your explanation now:`;

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 800,
          },
        }),
      }
    );

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      console.error("Gemini API error:", errorText);
      return new Response(
        JSON.stringify({ error: "Failed to generate explanation" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const geminiData = await geminiResponse.json();
    const explanation = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to generate explanation.";

    return new Response(
      JSON.stringify({ explanation }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});