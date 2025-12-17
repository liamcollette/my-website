import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface Address {
  street: string;
  unit?: string;
  city: string;
  state: string;
  zipCode: string;
}

interface RequestBody {
  origin: Address;
  destination: Address;
}

interface GeocodingResult {
  lat: number;
  lon: number;
}

function formatAddress(address: Address): string {
  return `${address.street}, ${address.city}, ${address.state} ${address.zipCode}, USA`;
}

async function geocodeWithCensus(address: Address): Promise<GeocodingResult | null> {
  try {
    const params = new URLSearchParams({
      street: address.street,
      city: address.city,
      state: address.state,
      zip: address.zipCode,
      benchmark: "Public_AR_Current",
      format: "json",
    });

    const url = `https://geocoding.geo.census.gov/geocoder/locations/address?${params.toString()}`;
    console.log("Census API request:", url);

    const response = await fetch(url, {
      headers: {
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      console.error("Census API error:", response.status, response.statusText);
      return null;
    }

    const data = await response.json();
    console.log("Census API response:", JSON.stringify(data));

    const matches = data?.result?.addressMatches;
    if (matches && matches.length > 0) {
      const coords = matches[0].coordinates;
      return {
        lat: coords.y,
        lon: coords.x,
      };
    }

    console.log("No matches found from Census API");
    return null;
  } catch (error) {
    console.error("Census geocoding error:", error);
    return null;
  }
}

async function geocodeWithPhoton(address: Address): Promise<GeocodingResult | null> {
  try {
    const query = `${address.street}, ${address.city}, ${address.state} ${address.zipCode}`;
    const params = new URLSearchParams({
      q: query,
      limit: "1",
      lang: "en",
    });

    const url = `https://photon.komoot.io/api/?${params.toString()}`;
    console.log("Photon API request:", url);

    const response = await fetch(url, {
      headers: {
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      console.error("Photon API error:", response.status, response.statusText);
      return null;
    }

    const data = await response.json();
    console.log("Photon API response:", JSON.stringify(data));

    if (data?.features && data.features.length > 0) {
      const coords = data.features[0].geometry.coordinates;
      return {
        lat: coords[1],
        lon: coords[0],
      };
    }

    console.log("No matches found from Photon API");
    return null;
  } catch (error) {
    console.error("Photon geocoding error:", error);
    return null;
  }
}

async function geocodeAddress(address: Address): Promise<GeocodingResult | null> {
  let result = await geocodeWithCensus(address);
  
  if (!result) {
    console.log("Census failed, trying Photon fallback...");
    result = await geocodeWithPhoton(address);
  }
  
  return result;
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function estimateDrivingDistance(straightLineDistance: number): number {
  const roadFactor = 1.3;
  return Math.round(straightLineDistance * roadFactor * 10) / 10;
}

function estimateDrivingTime(distanceMiles: number): number {
  const averageSpeedMph = 35;
  const hours = distanceMiles / averageSpeedMph;
  return Math.round(hours * 60);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const body: RequestBody = await req.json();
    const { origin, destination } = body;

    if (!origin || !destination) {
      return new Response(
        JSON.stringify({ error: "Both origin and destination addresses are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log("Geocoding origin:", JSON.stringify(origin));
    console.log("Geocoding destination:", JSON.stringify(destination));

    const [originCoords, destCoords] = await Promise.all([
      geocodeAddress(origin),
      geocodeAddress(destination),
    ]);

    console.log("Origin coords:", originCoords);
    console.log("Destination coords:", destCoords);

    if (!originCoords) {
      return new Response(
        JSON.stringify({ 
          error: "Could not find origin address. Please verify the street address, city, state, and ZIP code are correct.",
          details: "Both US Census and Photon geocoders failed to locate this address."
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!destCoords) {
      return new Response(
        JSON.stringify({ 
          error: "Could not find destination address. Please verify the street address, city, state, and ZIP code are correct.",
          details: "Both US Census and Photon geocoders failed to locate this address."
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const straightLineDistance = haversineDistance(
      originCoords.lat,
      originCoords.lon,
      destCoords.lat,
      destCoords.lon
    );

    const drivingDistanceMiles = estimateDrivingDistance(straightLineDistance);
    const drivingTimeMinutes = estimateDrivingTime(drivingDistanceMiles);

    console.log("Calculated distance:", drivingDistanceMiles, "miles");
    console.log("Estimated time:", drivingTimeMinutes, "minutes");

    return new Response(
      JSON.stringify({
        distanceMiles: drivingDistanceMiles,
        estimatedMinutes: drivingTimeMinutes,
        originFormatted: formatAddress(origin),
        destinationFormatted: formatAddress(destination),
      }),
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