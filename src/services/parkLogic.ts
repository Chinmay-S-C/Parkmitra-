import { PUNE_LOCALITIES } from '../data/puneSeedData';
import type {
  Booking,
  LaneIQResult,
  ParkFitResult,
  ParkingListing,
  ParkingPricing,
  ParkPulseLocalityMetric,
  SupportedLanguage,
  UserRole,
  Vehicle,
} from '../types';

export const PLATFORM_FEE_RATE = 0.1; // 10% platform service fee

/**
 * Enforces core business rule:
 * - An owner cannot book their own parking space.
 * - Listing must be open/available.
 */
export function canUserBookListing(
  userId: string | null | undefined,
  listing: ParkingListing
): { allowed: boolean; reason?: string } {
  if (!userId) {
    return { allowed: false, reason: 'Please sign in to book this parking space.' };
  }
  if (listing.ownerId === userId) {
    return {
      allowed: false,
      reason: 'Owners cannot book their own parking space. Switch to another Pune listing.',
    };
  }
  if (!listing.availability.isOpen) {
    return {
      allowed: false,
      reason: 'This parking space is currently marked unavailable by the owner.',
    };
  }
  return { allowed: true };
}

/**
 * Role-based permission check: protects owner-only management actions from driver accounts.
 */
export function canAccessOwnerManagement(
  activeRole: UserRole | null | undefined,
  userId?: string | null,
  ownerId?: string
): boolean {
  if (activeRole !== 'owner') return false;
  if (ownerId && userId && ownerId !== userId) return false;
  return true;
}

/**
 * ParkFit AI: evaluates vehicle dimensions against parking slot dimensions and entrance width.
 */
export function evaluateParkFit(vehicle: Vehicle, listing: ParkingListing): ParkFitResult {
  const lengthClearanceCm = listing.dimensions.lengthCm - vehicle.lengthCm;
  const widthClearanceCm = listing.dimensions.widthCm - vehicle.widthCm;
  const entranceClearanceCm = listing.entranceWidthCm - vehicle.widthCm;
  const hasHeightLimit =
    listing.dimensions.heightCm > 0 && listing.dimensions.heightCm < 380;
  const heightClearanceCm = hasHeightLimit
    ? listing.dimensions.heightCm - vehicle.heightCm
    : null;

  const warnings: string[] = [];

  if (lengthClearanceCm < 15) {
    warnings.push(
      lengthClearanceCm < 0
        ? `Vehicle is ${Math.abs(lengthClearanceCm)} cm longer than bay length.`
        : `Tight length margin (${lengthClearanceCm} cm).`
    );
  }
  if (widthClearanceCm < 28) {
    warnings.push(
      widthClearanceCm < 0
        ? `Vehicle width exceeds bay width by ${Math.abs(widthClearanceCm)} cm.`
        : `Narrow door-opening margin (${widthClearanceCm} cm side clearance).`
    );
  }
  if (entranceClearanceCm < 25) {
    warnings.push(
      entranceClearanceCm < 0
        ? `Gate width (${listing.entranceWidthCm} cm) is narrower than vehicle (${vehicle.widthCm} cm).`
        : `Tight gate clearance (${entranceClearanceCm} cm total across mirrors).`
    );
  }
  if (heightClearanceCm !== null && heightClearanceCm < 15) {
    warnings.push(
      heightClearanceCm < 0
        ? `Overhead height (${listing.dimensions.heightCm} cm) is lower than vehicle.`
        : `Low overhead clearance (${heightClearanceCm} cm).`
    );
  }

  const fits =
    lengthClearanceCm >= 10 &&
    widthClearanceCm >= 18 &&
    entranceClearanceCm >= 15 &&
    (heightClearanceCm === null || heightClearanceCm >= 10);

  // Score calculation out of 100
  let score = 100;
  if (lengthClearanceCm < 50) score -= Math.max(0, (50 - lengthClearanceCm) * 0.7);
  if (widthClearanceCm < 60) score -= Math.max(0, (60 - widthClearanceCm) * 0.8);
  if (entranceClearanceCm < 60) score -= Math.max(0, (60 - entranceClearanceCm) * 0.9);
  if (heightClearanceCm !== null && heightClearanceCm < 35) {
    score -= Math.max(0, (35 - heightClearanceCm) * 1.1);
  }
  if (!fits) score = Math.min(score, 44);
  score = Math.max(5, Math.min(99, Math.round(score)));

  let verdict: ParkFitResult['verdict'] = 'Perfect Fit';
  if (!fits || score < 55) {
    verdict = 'Not Recommended';
  } else if (score < 78 || warnings.length > 0) {
    verdict = 'Tight Fit';
  }

  const recommendation =
    verdict === 'Perfect Fit'
      ? `${vehicle.name} fits comfortably with ${widthClearanceCm} cm side width & ${entranceClearanceCm} cm gate margin.`
      : verdict === 'Tight Fit'
        ? `${vehicle.name} can enter, but fold side mirrors at the ${listing.entranceWidthCm} cm gate.`
        : `${vehicle.name} is not recommended for this bay. Try a wider ParkFit-verified space.`;

  return {
    score,
    verdict,
    fits,
    lengthClearanceCm,
    widthClearanceCm,
    heightClearanceCm,
    entranceClearanceCm,
    warnings,
    recommendation,
  };
}

/**
 * LaneIQ: Pune approach-road & turning difficulty analyzer.
 */
export function evaluateLaneIQ(listing: ParkingListing, vehicle?: Vehicle): LaneIQResult {
  const roadW = listing.roadWidthMeters;
  const turns = listing.laneTurns;
  const radiusPenalty = vehicle ? Math.max(0, (vehicle.turningRadiusM - 4.8) * 8) : 0;

  let score = 95;
  if (roadW < 7) score -= (7 - roadW) * 10;
  if (roadW < 4.5) score -= (4.5 - roadW) * 12;
  score -= turns * 6;
  score -= radiusPenalty;

  score = Math.max(20, Math.min(98, Math.round(score)));

  const difficulty: LaneIQResult['difficulty'] =
    score >= 78 ? 'Easy' : score >= 55 ? 'Moderate' : 'Narrow / Expert';

  const guidance: string[] = [];
  if (roadW < 4.5) {
    guidance.push(
      `Narrow ${roadW.toFixed(1)}m Pune inner lane — avoid approach during 5:30 PM – 8:00 PM peak.`
    );
  } else if (roadW < 7) {
    guidance.push(`Moderate ${roadW.toFixed(1)}m two-way street; watch for two-wheeler traffic.`);
  } else {
    guidance.push(`Wide ${roadW.toFixed(1)}m road with smooth straight approach.`);
  }

  if (turns >= 2) {
    guidance.push(`${turns} sharp turns before gate; reverse-in recommended for quick exit.`);
  } else {
    guidance.push('Direct entry with minimal turning effort.');
  }

  if (vehicle && vehicle.turningRadiusM >= 5.3 && roadW < 5.0) {
    guidance.push(
      `${vehicle.name} (${vehicle.turningRadiusM}m turning radius) may need a 3-point turn.`
    );
  }

  const estimatedManeuverMinutes = difficulty === 'Easy' ? 1 : difficulty === 'Moderate' ? 2 : 4;

  return {
    score,
    difficulty,
    roadWidthMeters: roadW,
    estimatedManeuverMinutes,
    guidance,
  };
}

/**
 * Calculates Fixed-Time booking price + fee split.
 */
export function calculateFixedTimePrice(hours: number, pricing: ParkingPricing) {
  const safeHours = Math.max(1, Math.round(hours));
  let gross = 0;
  if (safeHours >= 6) {
    const halfDays = Math.floor(safeHours / 6);
    const remHours = safeHours % 6;
    gross = halfDays * pricing.fixedHalfDayRate + remHours * pricing.fixedHourlyRate;
  } else {
    gross = safeHours * pricing.fixedHourlyRate;
  }
  const platformFee = Math.round(gross * PLATFORM_FEE_RATE);
  const ownerPayout = gross - platformFee;
  return { gross, platformFee, ownerPayout };
}

/**
 * Calculates Actual-Time bill directly from recorded check-in and check-out timestamps.
 * Used identically by Driver live timer/checkout and Owner session settlement.
 */
export function calculateActualTimeBill(
  checkInIso: string,
  checkOutIso: string,
  pricing: ParkingPricing
) {
  const startMs = new Date(checkInIso).getTime();
  const endMs = new Date(checkOutIso).getTime();
  const diffMs = Math.max(0, endMs - startMs);
  const rawMinutes = Math.max(1, Math.ceil(diffMs / 60000));
  const billableMinutes = Math.max(pricing.minimumMinutes, rawMinutes);

  const rawTotal = pricing.actualBaseFee + billableMinutes * pricing.actualPerMinuteRate;
  const totalAmount = Math.round(rawTotal);
  const platformFee = Math.round(totalAmount * PLATFORM_FEE_RATE);
  const ownerPayout = totalAmount - platformFee;

  return {
    elapsedMinutes: rawMinutes,
    billableMinutes,
    totalAmount,
    platformFee,
    ownerPayout,
  };
}

/**
 * Computes ParkPulse demand analytics per Pune locality from shared listings and bookings.
 */
export function computeParkPulseAnalytics(
  listings: ParkingListing[],
  bookings: Booking[]
): ParkPulseLocalityMetric[] {
  const localityNames = Array.from(
    new Set([
      ...PUNE_LOCALITIES.map((l) => l.name),
      ...listings.map((l) => l.locality),
    ])
  );

  return localityNames
    .map((locality) => {
      const locListings = listings.filter((l) => l.locality === locality);
      const locBookings = bookings.filter((b) => b.listingLocality === locality);
      const meta = PUNE_LOCALITIES.find((l) => l.name === locality);

      const activeListings = locListings.length;
      const totalBookings = locBookings.length;
      const avgHourlyRate =
        activeListings > 0
          ? Math.round(
              locListings.reduce((sum, l) => sum + l.pricing.fixedHourlyRate, 0) / activeListings
            )
          : 45;

      // Combine Pune baseline congestion + live booking volume
      const baseDemand =
        meta?.congestion === 'High' ? 76 : meta?.congestion === 'Medium' ? 60 : 46;
      const bookingBoost = Math.min(22, totalBookings * 6);
      const supplyAdjustment = activeListings <= 1 ? 8 : 0;
      const demandScore = Math.min(98, baseDemand + bookingBoost + supplyAdjustment);

      const utilizationPct = Math.min(
        96,
        Math.round(42 + totalBookings * 12 + (meta?.congestion === 'High' ? 18 : 6))
      );

      const multiplier = demandScore >= 82 ? 1.15 : demandScore >= 65 ? 1.06 : 0.95;
      const suggestedHourlyRate = Math.max(25, Math.round((avgHourlyRate * multiplier) / 5) * 5);

      const peakHours =
        locality === 'Hinjewadi' || locality === 'Baner'
          ? '9:00 AM – 11:30 AM & 5:30 PM – 8:00 PM'
          : locality === 'FC Road' || locality === 'Koregaon Park'
            ? '12:30 PM – 3:00 PM & 6:30 PM – 10:30 PM'
            : '10:30 AM – 1:30 PM & 5:00 PM – 8:30 PM';

      return {
        locality,
        demandScore,
        activeListings,
        totalBookings,
        avgHourlyRate,
        suggestedHourlyRate,
        peakHours,
        utilizationPct,
      };
    })
    .filter((m) => m.activeListings > 0 || m.demandScore >= 60)
    .sort((a, b) => b.demandScore - a.demandScore);
}

/**
 * Generates a realistic 4-digit OTP and unique QR token for check-in/checkout verification.
 */
export function generateSessionCodes(listingId: string): { otpCode: string; qrToken: string } {
  const otpCode = String(Math.floor(1000 + Math.random() * 9000));
  const shortId = listingId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return {
    otpCode,
    qrToken: `PM-${shortId}-${rand}`,
  };
}

/**
 * Multilingual Gemini Assistant (English, Hindi, Marathi) grounded in live ParkMitra Pune inventory.
 */
export function getMultilingualAssistantReply(
  query: string,
  lang: SupportedLanguage,
  context: {
    listings: ParkingListing[];
    vehicle?: Vehicle;
    userId?: string;
    activeBooking?: Booking;
  }
): string {
  const q = query.toLowerCase();
  const matchedLocality = PUNE_LOCALITIES.find((loc) =>
    q.includes(loc.name.toLowerCase())
  );

  const candidateListings = context.listings
    .filter((l) => l.availability.isOpen && l.ownerId !== context.userId)
    .filter((l) => (!matchedLocality ? true : l.locality === matchedLocality.name));

  const ranked = candidateListings
    .map((l) => ({
      listing: l,
      fit: context.vehicle ? evaluateParkFit(context.vehicle, l) : null,
      lane: evaluateLaneIQ(l, context.vehicle),
    }))
    .sort((a, b) => (b.fit?.score ?? 80) - (a.fit?.score ?? 80));

  const top = ranked[0];

  if (q.includes('rescue') || q.includes('emergency') || q.includes('flat') || q.includes('मदद') || q.includes('इमर्जन्सी')) {
    if (lang === 'hi') {
      return top
        ? `ParkRescue तैयार है! सबसे नज़दीकी सुरक्षित जगह ${top.listing.title} (${top.listing.locality}) है — ₹${top.listing.pricing.fixedHourlyRate}/घंटा। तुरंत प्रायोरिटी होल्ड के लिए Driver मेन्यू में ParkRescue खोलें।`
        : 'ParkRescue सक्रिय है। कृपया Driver मोड में ParkRescue टैब से नज़दीकी आपातकालीन पार्किंग चुनें।';
    }
    if (lang === 'mr') {
      return top
        ? `ParkRescue मदत तयार आहे! जवळची सुरक्षित जागा ${top.listing.title} (${top.listing.locality}) आहे — ₹${top.listing.pricing.fixedHourlyRate}/तास. तात्काळ होल्डसाठी ParkRescue उघडा.`
        : 'ParkRescue सक्रिय आहे. कृपया जवळच्या मदतीसाठी ParkRescue विभाग वापरा.';
    }
    return top
      ? `ParkRescue is ready! Nearest immediate safe bay is ${top.listing.title} in ${top.listing.locality} (₹${top.listing.pricing.fixedHourlyRate}/hr, LaneIQ: ${top.lane.difficulty}). Open ParkRescue for 1-tap priority hold.`
      : 'ParkRescue is standing by. Open the ParkRescue tab for instant nearest-bay allocation.';
  }

  if (q.includes('price') || q.includes('bill') || q.includes('actual') || q.includes('किराया') || q.includes('दर') || q.includes('भाडे')) {
    if (lang === 'hi') {
      return 'ParkMitra AI दो बिलिंग विकल्प देता है: 1) Fixed-Time (₹30–₹60/घंटा या 6-घंटे का पास), 2) Actual-Time (बेस शुल्क + ₹0.50–₹1.00 प्रति मिनट — सिर्फ़ चेक-इन से चेक-आउट तक का भुगतान)।';
    }
    if (lang === 'mr') {
      return 'ParkMitra AI मध्ये दोन बिलिंग पर्याय आहेत: 1) Fixed-Time (₹30–₹60/तास किंवा हाफ-डे पास), 2) Actual-Time (चेक-इन ते चेक-आउट पर्यंत प्रति मिनिट अचूक बिलिंग).';
    }
    return 'ParkMitra AI offers two transparent modes: Fixed-Time (hourly or 6-hour passes) and Actual-Time Billing (small base fee + per-minute rate calculated strictly between your Check-In and Check-Out timestamps).';
  }

  if (top) {
    const fitText = top.fit
      ? `${top.fit.verdict} (${top.fit.score}% ParkFit for ${context.vehicle?.name})`
      : 'Verified dimensions';
    if (lang === 'hi') {
      return `${matchedLocality ? matchedLocality.name : 'पुणे'} के लिए सर्वश्रेष्ठ सुझाव: **${top.listing.title}** (${top.listing.locality})। किराया ₹${top.listing.pricing.fixedHourlyRate}/घंटा या ₹${top.listing.pricing.actualPerMinuteRate}/मिनट। ParkFit: ${top.fit?.score ?? 90}%, LaneIQ: ${top.lane.difficulty} (${top.lane.roadWidthMeters}m सड़क)।`;
    }
    if (lang === 'mr') {
      return `${matchedLocality ? matchedLocality.name : 'पुणे'} साठी सर्वोत्तम पर्याय: **${top.listing.title}** (${top.listing.locality}). दर ₹${top.listing.pricing.fixedHourlyRate}/तास किंवा ₹${top.listing.pricing.actualPerMinuteRate}/मिनिट. ParkFit: ${top.fit?.score ?? 90}%, LaneIQ: ${top.lane.difficulty} (${top.lane.roadWidthMeters}m रस्ता).`;
    }
    return `Best match${matchedLocality ? ` near ${matchedLocality.name}` : ' in Pune'}: **${top.listing.title}** (${top.listing.locality}). Rate: ₹${top.listing.pricing.fixedHourlyRate}/hr or ₹${top.listing.pricing.actualPerMinuteRate}/min Actual-Time. ${fitText} • LaneIQ: ${top.lane.difficulty} (${top.lane.roadWidthMeters}m road).`;
  }

  if (lang === 'hi') {
    return 'मैं पुणे में आपके वाहन के आकार (ParkFit AI), संकीर्ण गलियों (LaneIQ) और वास्तविक समय बिलिंग के आधार पर पार्किंग खोजने में मदद कर सकता हूँ। कृपया क्षेत्र का नाम बताएं (जैसे कसबा पेठ, एफसी रोड, कोथरूड)।';
  }
  if (lang === 'mr') {
    return 'मी तुम्हाला पुण्यात तुमच्या गाडीच्या आकारानुसार (ParkFit AI), रस्त्याच्या रुंदीनुसार (LaneIQ) आणि अचूक वेळेच्या बिलिंगसह पार्किंग शोधण्यात मदत करू शकतो. कृपया भाग सांगा (उदा. कसबा पेठ, एफसी रोड, कोथरूड).';
  }
  return 'I can help you find ParkFit-verified parking in Pune (Kasba Peth, FC Road, Koregaon Park, Kothrud, Baner, Shivajinagar), check LaneIQ approach roads, or explain Actual-Time billing. Ask me about any locality!';
}
