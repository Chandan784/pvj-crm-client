// QuotesPage.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    ChevronDown, Plus, Trash2, Download, Eye, BedDouble, Plane, Map,
    Users, ListChecks, Send, Save,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { getCompanyProfile, type CompanyProfile } from "@/data/company";
import { createPortal } from "react-dom";

interface ApiDestination { id: number; country: string; state: string; slug: string; bannerImage?: string; }
interface ApiPackage {
    id: number; destination_id: number; packageId?: string; title: string;
    duration?: string; startingFrom?: string; thumbnail?: string;
    inclusions?: string[]; exclusions?: string[]; itinerary?: unknown[];
}
interface ApiPackageDetail {
    package_id?: number; overview?: string; inclusions?: string[]; exclusions?: string[];
    itinerary?: Array<{ day?: string; title?: string; description?: string; meals?: string }>;
    startingFrom?: string; duration?: string; title?: string; thumbnail?: string;
}
interface HotelItem {
    id: string; name: string; category: string; room: string;
    checkIn: string; checkOut: string; breakfast: boolean; lunch: boolean; dinner: boolean;
}
interface FlightItem {
    id: string;
    mode: "snapshot" | "fields";
    label: string;
    image: string;
    route?: string;
    dateLine?: string;
    refundTag?: string;
    fareRules?: string;
    airline?: string;
    flightCode?: string;
    aircraft?: string;
    operatedBy?: string;
    cabinClass?: string;
    depTime?: string;
    depAirport?: string;
    duration?: string;
    arrTime?: string;
    arrAirport?: string;
    cabinBaggage?: string;
    checkInBaggage?: string;
}

interface QuotationDraftPayload {
    trip_data?: {
        clientName?: string; destination?: string; departureDate?: string;
        nights?: number; adults?: number; children?: number;
        hotel?: string; hotelStars?: string; room?: string;
        coverInclusions?: string;
    };
    itinerary?: typeof dummyItinerary;
    inclusions?: string[];
    exclusions?: string[];
    fare_summary?: { packagePerAdult?: number; flightPerAdult?: number };
    hotels?: HotelItem[];
    flights?: FlightItem[];
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "https://api.primevistajourney.com";

const loadImageForCapture = async (url: string): Promise<string> => {
    if (!url || url.startsWith("data:")) return url;
    try {
        const response = await fetch(url, { mode: "cors" });
        if (!response.ok) return "";
        const blob = await response.blob();
        return await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("Could not read image"));
            reader.readAsDataURL(blob);
        });
    } catch { return ""; }
};

const readDrafts = () => {
    try {
        return JSON.parse(localStorage.getItem("crm.quotationDrafts") ?? "{}") as Record<
            string, { payload?: QuotationDraftPayload }
        >;
    } catch { return {}; }
};

const writeDraft = (id: string, leadId: string, payload: unknown) => {
    try {
        const drafts = readDrafts();
        drafts[id] = { payload: payload as QuotationDraftPayload };
        localStorage.setItem("crm.quotationDrafts", JSON.stringify(drafts));
        (drafts[id] as { leadId?: string }).leadId = leadId;
    } catch { }
};

const cleanList = (items: string[]) =>
    items.map((v) => v.replace(/^[√✓•\-\s]+/, "").trim()).filter(Boolean);

const dummyItinerary = [
    {
        day: 1, date: "2026-02-22", title: "Arrival into Sharjah Airport - Check-in - Marina Dhow Cruise",
        description: "Meet at the airport and private transfer to the hotel. Evening Marina Dhow cruise with international buffet dinner and entertainment.",
        breakfast: false, lunch: false, dinner: true
    },
    {
        day: 2, date: "2026-02-23", title: "Half Day City Tour + Aquarium + Burj Khalifa",
        description: "Explore historic and modern Dubai, Dubai Aquarium and the 124th floor observation deck at Burj Khalifa.",
        breakfast: true, lunch: false, dinner: false
    },
    {
        day: 3, date: "2026-02-24", title: "Desert Safari with BBQ Dinner",
        description: "Dune bashing, camel ride, sandboarding and evening entertainment with BBQ dinner.",
        breakfast: true, lunch: false, dinner: true
    },
];

const defaultInclusions = [
    "Accommodation", "Daily breakfast", "Return airport transfers",
    "Sightseeing as per itinerary", "Visa", "All applicable transfers",
];
const defaultExclusions = ["5% TCS", "Any meals not mentioned", "Tourism dirham"];

const formatMoney = (value: number) => `INR ${Math.round(value).toLocaleString("en-IN")}`;
const formatDate = (value: string) =>
    new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
    });
const removeAt = <T,>(arr: T[], i: number) => arr.filter((_, idx) => idx !== i);

/* Curved brush underline for section headings */
function SectionHeading({ children }: { children: React.ReactNode }) {
    return (
        <div style={{ display: "inline-block", marginBottom: "14px", position: "relative" }}>
            <h3
                style={{
                    margin: 0,
                    fontSize: "20px",
                    fontWeight: 700,
                    color: "#202834",
                    letterSpacing: "-0.2px",
                    fontFamily: "Arial, sans-serif",
                }}
            >
                {children}
            </h3>
            <svg
                width="100%"
                height="8"
                viewBox="0 0 200 8"
                preserveAspectRatio="none"
                style={{ display: "block", marginTop: "2px" }}
            >
                <path
                    d="M2 5 Q 50 1, 100 4 T 198 3"
                    stroke="#ed5531"
                    strokeWidth="2.5"
                    fill="none"
                    strokeLinecap="round"
                />
            </svg>
        </div>
    );
}

/* Small gold baggage icon */
function BaggageIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 16 16" style={{ display: "inline-block", verticalAlign: "-2px", marginRight: "4px" }}>
            <rect x="2" y="5" width="11" height="9" rx="1.5" fill="#d4a017" />
            <rect x="5.5" y="2.5" width="4" height="3" rx="1" fill="none" stroke="#b8860b" strokeWidth="1.2" />
            <line x1="5" y1="7" x2="5" y2="12" stroke="#8a6508" strokeWidth="1" />
            <line x1="10" y1="7" x2="10" y2="12" stroke="#8a6508" strokeWidth="1" />
        </svg>
    );
}

export default function QuotesPage() {
    const [leadId, setLeadId] = useState("");
    const [leadName, setLeadName] = useState("");
    const [leadPhone, setLeadPhone] = useState("");
    const [quotationId, setQuotationId] = useState("");
    const [destinations, setDestinations] = useState<ApiDestination[]>([]);
    const [packages, setPackages] = useState<ApiPackage[]>([]);
    const [destinationId, setDestinationId] = useState("");
    const [packageId, setPackageId] = useState("");
    const [packageImage, setPackageImage] = useState("");
    const [destinationImage, setDestinationImage] = useState("");
    const [savedQuotations, setSavedQuotations] = useState<
        Array<{ id: number; title?: string; status?: string; updated_at?: string }>
    >([]);

    const [clientName, setClientName] = useState("Shivam Bajpai");
    const [destination, setDestination] = useState("Dubai");
    const [departureDate, setDepartureDate] = useState("2026-02-22");
    const [nights, setNights] = useState(6);
    const [adults, setAdults] = useState(2);
    const [children, setChildren] = useState(0);
    const [hotel, setHotel] = useState("Howard Johnson by Wyndham Bur Dubai");
    const [hotelStars, setHotelStars] = useState("4 Star");
    const [room, setRoom] = useState("1 x 1 Queen Bed, Non-Smoking");
    const [checkInDate, setCheckInDate] = useState("2026-02-22");
    const [checkOutDate, setCheckOutDate] = useState("2026-02-28");
    const [coverInclusions, setCoverInclusions] = useState(
        "Landpackage · Hotel · Flight · Visa"
    );
    const [packagePerAdult, setPackagePerAdult] = useState(94750);
    const [flightPerAdult, setFlightPerAdult] = useState(21700);
    const [itinerary, setItinerary] = useState(dummyItinerary);
    const [inclusions, setInclusions] = useState(defaultInclusions);
    const [exclusions, setExclusions] = useState(defaultExclusions);
    const [newInclusion, setNewInclusion] = useState("");
    const [newExclusion, setNewExclusion] = useState("");
    const [open, setOpen] = useState<Record<string, boolean>>({
        trip: true, hotel: true, itinerary: true, fare: true, flights: true,
    });
    const [company, setCompany] = useState<CompanyProfile>(getCompanyProfile());
    const [hotels, setHotels] = useState<HotelItem[]>([
        {
            id: "hotel-1", name: "Howard Johnson by Wyndham Bur Dubai", category: "4 Star",
            room: "1 x 1 Queen Bed, Non-Smoking", checkIn: "2026-02-22", checkOut: "2026-02-28",
            breakfast: true, lunch: false, dinner: false
        },
    ]);
    const [flights, setFlights] = useState<FlightItem[]>([
        {
            id: "flight-1",
            mode: "fields",
            label: "New Delhi → Sharjah",
            image: "/pvjflight.jpeg",
            route: "New Delhi → Sharjah",
            dateLine: "Sunday, Feb 22 · Non Stop · 4 h 0 m",
            refundTag: "NON REFUNDABLE",
            fareRules: "View Fare Rules",
            airline: "Air Arabia",
            flightCode: "G9 464",
            aircraft: "AB320",
            operatedBy: "Air Arabia",
            cabinClass: "Economy > Value",
            depTime: "03:15",
            depAirport: "New Delhi  Indira Gandhi International Airport, Terminal 3",
            duration: "4h 0m",
            arrTime: "05:45",
            arrAirport: "Sharjah  Sharjah",
            cabinBaggage: "7 Kgs / ADULT",
            checkInBaggage: "30 Kgs (2 piece only) / ADULT",
        },
    ]);
    const [flightName, setFlightName] = useState("");
    const [flightImage, setFlightImage] = useState("");
    const [pdfLoading, setPdfLoading] = useState(false);
    const [pdfProgress, setPdfProgress] = useState(0);
    const previewRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const controller = new AbortController();
        let alive = true;
        const frame = window.requestAnimationFrame(() => {
            const params = new URLSearchParams(window.location.search);
            setLeadId(params.get("leadId") ?? params.get("lead") ?? "");
            setQuotationId(params.get("quotationId") ?? "");
            const savedCompany = getCompanyProfile();
            setCompany(savedCompany);
            if (savedCompany.logo) {
                void loadImageForCapture(savedCompany.logo).then((logo) => {
                    if (alive) setCompany((current) => ({ ...current, logo }));
                });
            }
        });

        Promise.all([
            fetch(`${API_BASE}/api/destinations`, { signal: controller.signal }).catch(() => null),
            fetch(`${API_BASE}/api/packages`, { signal: controller.signal }).catch(() => null),
        ]).then(async ([d, p]) => {
            if (!alive) return;
            try {
                const dd = d?.ok ? await d.json() : [];
                if (alive) setDestinations(Array.isArray(dd) ? dd : []);
            } catch { if (alive) setDestinations([]); }
            try {
                const pd = p?.ok ? await p.json() : [];
                if (alive) setPackages(Array.isArray(pd) ? pd : []);
            } catch { if (alive) setPackages([]); }
        });

        return () => { alive = false; controller.abort(); window.cancelAnimationFrame(frame); };
    }, []);

    useEffect(() => {
        if (!leadId) return;
        let alive = true;
        const controller = new AbortController();
        fetch(`${API_BASE}/api/crm/leads/${leadId}/quotations`, { signal: controller.signal })
            .then((r) => (r.ok ? r.json() : null))
            .then((result) => { if (alive && result?.data) setSavedQuotations(result.data); })
            .catch(() => { if (alive) setSavedQuotations([]); });
        fetch(`${API_BASE}/api/crm/leads/${leadId}`, { signal: controller.signal })
            .then((r) => (r.ok ? r.json() : null))
            .then((result) => {
                if (!alive) return;
                const lead = result?.data ?? result;
                if (lead?.name) { setLeadName(lead.name); setClientName(lead.name); }
                if (lead?.phone) setLeadPhone(String(lead.phone));
            }).catch(() => undefined);
        return () => { alive = false; controller.abort(); };
    }, [leadId]);

    useEffect(() => {
        const out = new Date(`${departureDate}T12:00:00`);
        out.setDate(out.getDate() + nights);
        setCheckInDate(departureDate);
        setCheckOutDate(out.toISOString().slice(0, 10));
    }, [departureDate, nights]);

    const applyDraft = (payload: QuotationDraftPayload) => {
        const t = payload.trip_data;
        if (t?.clientName) setClientName(t.clientName);
        if (t?.destination) setDestination(t.destination);
        if (t?.departureDate) setDepartureDate(t.departureDate);
        if (t?.nights) setNights(t.nights);
        if (t?.adults) setAdults(t.adults);
        if (typeof t?.children === "number") setChildren(t.children);
        if (t?.hotel) setHotel(t.hotel);
        if (t?.hotelStars) setHotelStars(t.hotelStars);
        if (t?.room) setRoom(t.room);
        if (t?.coverInclusions) setCoverInclusions(t.coverInclusions);
        if (payload.itinerary) setItinerary(payload.itinerary);
        if (payload.inclusions) setInclusions(cleanList(payload.inclusions));
        if (payload.exclusions) setExclusions(cleanList(payload.exclusions));
        if (payload.fare_summary?.packagePerAdult) setPackagePerAdult(payload.fare_summary.packagePerAdult);
        if (payload.fare_summary?.flightPerAdult) setFlightPerAdult(payload.fare_summary.flightPerAdult);
        if (payload.hotels && payload.hotels.length > 0) setHotels(payload.hotels);
        if (payload.flights) setFlights(payload.flights);
    };

    useEffect(() => {
        if (!quotationId || !savedQuotations.length) return;
        const payload = readDrafts()[quotationId]?.payload;
        if (payload) applyDraft(payload);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quotationId, savedQuotations.length]);

    const filteredPackages = useMemo(
        () => destinationId
            ? packages.filter((i) => String(i.destination_id) === destinationId)
            : packages,
        [destinationId, packages],
    );
    const selectedPackage = useMemo(
        () => packages.find((i) => String(i.id) === packageId) ?? null,
        [packages, packageId],
    );

    const selectDestination = (id: string) => {
        setDestinationId(id);
        setPackageId("");
        const selected = destinations.find((i) => String(i.id) === id);
        if (selected) {
            setDestination(selected.state || selected.country);
            void loadImageForCapture(selected.bannerImage ?? "").then(setDestinationImage);
        }
    };

    const selectPackage = async (id: string) => {
        setPackageId(id);
        const selected = packages.find((i) => String(i.id) === id);
        if (!selected) return;
        setHotel(selected.title);
        updateHotel("hotel-1", { name: selected.title });
        void loadImageForCapture(selected.thumbnail ?? "").then(setPackageImage);
        if (selected.startingFrom) setPackagePerAdult(Number(selected.startingFrom) || 0);
        const durationMatch = selected.duration?.match(/(\d+)/);
        if (durationMatch) setNights(Math.max(1, Number(durationMatch[1]) - 1));

        const detailKey = selected.packageId && /^\d+$/.test(selected.packageId)
            ? selected.packageId : String(selected.id);
        try {
            const res = await fetch(`${API_BASE}/api/package-details/${detailKey}`);
            if (!res.ok) return;
            const result = await res.json();
            const detail: ApiPackageDetail | undefined = result?.data ?? result;
            if (!detail) return;
            if (Array.isArray(detail.inclusions)) setInclusions(cleanList(detail.inclusions));
            if (Array.isArray(detail.exclusions)) setExclusions(cleanList(detail.exclusions));
            if (Array.isArray(detail.itinerary)) {
                setItinerary(detail.itinerary.map((item, index) => {
                    const dayNumber = Number(String(item.day ?? "").match(/\d+/)?.[0]) || index + 1;
                    const meals = (item.meals ?? "").toLowerCase();
                    const date = new Date(`${departureDate}T12:00:00`);
                    date.setDate(date.getDate() + dayNumber - 1);
                    return {
                        day: dayNumber,
                        date: date.toISOString().slice(0, 10),
                        title: item.title ?? `Day ${dayNumber}`,
                        description: item.description ?? detail.overview ?? "",
                        breakfast: meals.includes("breakfast"),
                        lunch: meals.includes("lunch"),
                        dinner: meals.includes("dinner"),
                    };
                }));
            }
            if (detail.startingFrom) setPackagePerAdult(Number(detail.startingFrom) || 0);
            if (detail.duration) {
                const m = detail.duration.match(/(\d+)/);
                if (m) setNights(Math.max(1, Number(m[0]) - 1));
            }
        } catch { }
    };

    const duration = nights + 1;
    const travellers = adults + children;
    const packageTotal = useMemo(
        () => packagePerAdult * (adults + children * 0.75),
        [packagePerAdult, adults, children],
    );
    const flightTotal = useMemo(
        () => flightPerAdult * (adults + children * 0.75),
        [flightPerAdult, adults, children],
    );

    const toggle = (key: string) =>
        setOpen((c) => ({ ...c, [key]: !c[key] }));

    const updateHotel = (id: string, patch: Partial<HotelItem>) => {
        setHotels((current) =>
            current.map((h) => (h.id === id ? { ...h, ...patch } : h)),
        );
    };

    const addHotel = () => {
        setHotels((current) => [
            ...current,
            {
                id: `hotel-${Date.now()}`,
                name: hotel || "New Hotel",
                category: hotelStars || "4 Star",
                room: room || "1 Room",
                checkIn: checkInDate,
                checkOut: checkOutDate,
                breakfast: true,
                lunch: false,
                dinner: false,
            },
        ]);
    };

    const updateFlight = (id: string, patch: Partial<FlightItem>) => {
        setFlights((c) => c.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    };

    const addFlight = () => {
        setFlights((c) => [
            ...c,
            {
                id: `flight-${Date.now()}`,
                mode: "snapshot",
                label: flightName.trim() || "New Flight",
                image: flightImage.trim(),
                route: flightName.trim() || "New Delhi → Dubai",
                dateLine: "Non Stop",
                refundTag: "NON REFUNDABLE",
                fareRules: "View Fare Rules",
                airline: "Airline",
                flightCode: "",
                aircraft: "",
                operatedBy: "",
                cabinClass: "Economy",
                depTime: "00:00",
                depAirport: "Departure Airport",
                duration: "",
                arrTime: "00:00",
                arrAirport: "Arrival Airport",
                cabinBaggage: "7 Kgs / ADULT",
                checkInBaggage: "30 Kgs / ADULT",
            },
        ]);
        setFlightName("");
        setFlightImage("");
    };

    const quotationPayload = {
        title: `${destination} - ${clientName}`,
        currency: "INR",
        trip_data: {
            clientName, destination, destinationId, packageId,
            departureDate, nights, adults, children, hotel, hotelStars, room,
            coverInclusions,
        },
        itinerary,
        hotels: hotels.map((h) => ({ ...h })),
        flights: flights.map((f) => ({ ...f })),
        inclusions, exclusions,
        fare_summary: { packagePerAdult, packageTotal, flightPerAdult, flightTotal },
        policies: {}, notes: "",
    };

    const saveQuotation = async () => {
        if (!leadId) { toast.error("Open this quotation from a lead to save it"); return; }
        const endpoint = `${API_BASE}/api/crm/leads/${leadId}/quotations`;
        const saveResponse = await fetch(endpoint, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(quotationPayload),
        });
        if (!saveResponse.ok) { toast.error("Quotation API could not create a record"); return; }
        const result = await saveResponse.json();
        const savedQuotationId = result?.data?.id;
        if (savedQuotationId) {
            writeDraft(String(savedQuotationId), leadId, quotationPayload);
            setQuotationId(String(savedQuotationId));
            const updateResponse = await fetch(`${endpoint}/${savedQuotationId}`, {
                method: "PUT", headers: { "Content-Type": "application/json" },
                body: JSON.stringify(quotationPayload),
            });
            if (!updateResponse.ok) toast.warning("API record created; detailed fields stored locally.");
        }
        toast.success("Quotation record saved");
        const refresh = await fetch(endpoint);
        const refreshResult = refresh.ok ? await refresh.json() : null;
        if (refreshResult?.data) setSavedQuotations(refreshResult.data);
    };

    const sendToWhatsApp = () => {
        if (!leadPhone) { toast.error("This lead does not have a phone number"); return; }
        const message = [
            `Quotation for ${clientName}`,
            `${destination} · ${nights} nights / ${duration} days`,
            `Package: ${selectedPackage?.title || hotel}`,
            `Estimated package fare: ${formatMoney(packageTotal)}`,
            "Please reply to confirm and we will share the detailed quotation.",
        ].join("\n");
        window.open(
            `https://wa.me/${leadPhone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`,
            "_blank", "noopener,noreferrer",
        );
    };

    const downloadPdf = async () => {
        if (pdfLoading || !previewRef.current) {
            if (!previewRef.current) toast.error("Quotation preview is not ready");
            return;
        }
        const preview = previewRef.current;
        setPdfLoading(true);
        setPdfProgress(5);

        const prevStyles = {
            width: preview.style.width, minWidth: preview.style.minWidth,
            maxWidth: preview.style.maxWidth, margin: preview.style.margin,
            boxShadow: preview.style.boxShadow,
        };
        preview.style.width = "210mm";
        preview.style.minWidth = "210mm";
        preview.style.maxWidth = "210mm";
        preview.style.margin = "0";
        preview.style.boxShadow = "none";

        await new Promise<void>((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
        );

        try {
            const previewRect = preview.getBoundingClientRect();
            setPdfProgress(10);

            const canvas = await html2canvas(preview, {
                scale: 2,
                useCORS: true,
                allowTaint: false,
                backgroundColor: "#ffffff",
                width: preview.scrollWidth,
                height: preview.scrollHeight,
                windowWidth: preview.scrollWidth,
                windowHeight: preview.scrollHeight,
                onclone: (doc) => {
                    const cloned = doc.querySelector<HTMLElement>(".quotation-preview");
                    if (cloned) {
                        cloned.style.width = "210mm";
                        cloned.style.minWidth = "210mm";
                        cloned.style.maxWidth = "210mm";
                        cloned.style.margin = "0";
                        cloned.style.paddingBottom = "0";
                        cloned.style.boxShadow = "none";
                        cloned.style.overflow = "visible";
                    }
                },
            });

            setPdfProgress(45);
            const pdf = new jsPDF({
                orientation: "portrait", unit: "mm", format: "a4", compress: true,
            });
            const pageWidth = pdf.internal.pageSize.getWidth();
            const marginLeft = 10, marginRight = 10, marginTop = 6, marginBottom = 10;
            const printableWidth = pageWidth - marginLeft - marginRight;
            const printableHeight = pdf.internal.pageSize.getHeight() - marginTop - marginBottom;
            const sourcePageHeight = Math.floor((canvas.width * printableHeight) / printableWidth);

            const cssToCanvasScale = canvas.width / previewRect.width;
            const safeBreaks = Array.from(
                preview.querySelectorAll<HTMLElement>("[data-pdf-section]"),
            )
                .map((el) => {
                    const r = el.getBoundingClientRect();
                    return Math.round((r.top - previewRect.top) * cssToCanvasScale);
                })
                .filter((y) => y > 0 && y < canvas.height)
                .sort((a, b) => a - b);

            const newPageStarts = Array.from(
                preview.querySelectorAll<HTMLElement>("[data-pdf-newpage]"),
            )
                .map((el) => {
                    const r = el.getBoundingClientRect();
                    return Math.round((r.top - previewRect.top) * cssToCanvasScale);
                })
                .filter((y) => y > 0 && y < canvas.height)
                .sort((a, b) => a - b);

            let sourceY = 0, pageIndex = 0;
            while (sourceY < canvas.height) {
                const hardEnd = Math.min(sourceY + sourcePageHeight, canvas.height);
                let sourceEnd = hardEnd;
                if (hardEnd < canvas.height) {
                    const minFill = sourceY + Math.floor(sourcePageHeight * 0.55);
                    const candidates = safeBreaks.filter((p) => p >= minFill && p <= hardEnd);
                    if (candidates.length > 0) {
                        const latest = candidates[candidates.length - 1];
                        const gap = hardEnd - latest;
                        sourceEnd = gap > sourcePageHeight * 0.3 ? candidates[0] : latest;
                    }
                }
                for (const np of newPageStarts) {
                    if (np > sourceY && np < sourceEnd) {
                        sourceEnd = np;
                        break;
                    }
                }
                if (sourceEnd <= sourceY) sourceEnd = hardEnd;
                const sliceHeight = sourceEnd - sourceY;
                const pageCanvas = document.createElement("canvas");
                pageCanvas.width = canvas.width;
                pageCanvas.height = sliceHeight;
                const ctx = pageCanvas.getContext("2d");
                if (!ctx) throw new Error("Unable to prepare PDF page");
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
                ctx.drawImage(canvas, 0, sourceY, canvas.width, sliceHeight, 0, 0, pageCanvas.width, pageCanvas.height);
                if (pageIndex > 0) pdf.addPage();
                const renderedHeight = (sliceHeight * printableWidth) / canvas.width;
                pdf.addImage(
                    pageCanvas.toDataURL("image/jpeg", 0.95), "JPEG",
                    marginLeft, marginTop, printableWidth, Math.min(renderedHeight, printableHeight),
                    undefined, "FAST",
                );
                sourceY = sourceEnd;
                pageIndex++;
                const pageProgress = 45 + Math.round((sourceY / canvas.height) * 45);
                setPdfProgress(Math.min(pageProgress, 90));
                await new Promise<void>((r) => requestAnimationFrame(() => r()));
            }

            setPdfProgress(95);
            await new Promise<void>((r) => requestAnimationFrame(() => r()));
            pdf.save(`PVJ-Quotation-${clientName.replace(/[^a-z0-9]+/gi, "-")}.pdf`);
            setPdfProgress(100);
            toast.success("PDF downloaded successfully");
        } catch (error) {
            console.error("PDF generation failed:", error);
            toast.error("Unable to generate PDF. Please try again.");
        } finally {
            Object.assign(preview.style, prevStyles);
            window.setTimeout(() => { setPdfLoading(false); setPdfProgress(0); }, 900);
        }
    };

    const updateItinerary = (
        index: number,
        field: "title" | "description" | "breakfast" | "lunch" | "dinner",
        value: string | boolean,
    ) =>
        setItinerary((current) =>
            current.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
        );

    const addItineraryDay = () =>
        setItinerary((current) => {
            const day = current.length + 1;
            const d = new Date(`${departureDate}T12:00:00`);
            d.setDate(d.getDate() + day - 1);
            return [...current, {
                day, date: d.toISOString().slice(0, 10),
                title: "New activity", description: "Activity description",
                breakfast: true, lunch: false, dinner: false,
            }];
        });

    const removeItineraryDay = (index: number) =>
        setItinerary((current) =>
            removeAt(current, index).map((item, i) => ({ ...item, day: i + 1 })),
        );

    return (
        <>
            <Header title="Quotation Builder" subtitle="Create and preview travel quotations." />

            {pdfLoading && typeof document !== "undefined" && createPortal(
                <div className="pdf-loading-overlay">
                    <div role="dialog" aria-modal="true" aria-label="Generating quotation PDF" className="pdf-loading-card">
                        <div className="pdf-loading-icon"><Download size={27} /></div>
                        <h3>{pdfProgress === 100 ? "Download complete!" : "Generating your quotation"}</h3>
                        <p>{pdfProgress === 100 ? "Your PDF is ready." : "Please wait while we prepare your PDF."}</p>
                        <div className="pdf-progress-info">
                            <span>{pdfProgress === 100 ? "Completed" : "Processing"}</span>
                            <strong>{pdfProgress}%</strong>
                        </div>
                        <div className="pdf-progress-track">
                            <div className="pdf-progress-fill" style={{ width: `${pdfProgress}%` }} />
                        </div>
                        <small>Please don't close this page.</small>
                    </div>
                </div>,
                document.body,
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "24px", paddingBottom: "40px" }}>
                <aside className="quotation-editor" style={{ height: "auto" }}>
                    <div className="quotation-editor-heading">
                        <div>
                            <h1>New quotation</h1>
                            <p>Changes update the preview instantly.</p>
                        </div>
                    </div>

                    {leadId && (
                        <div className="quotation-lead-context">
                            <span>Lead #{leadId}</span>
                            <b>{leadName || clientName}</b>
                            {savedQuotations.length > 0 && (
                                <select
                                    aria-label="Saved quotations"
                                    value={quotationId}
                                    onChange={(e) => {
                                        const id = e.target.value;
                                        setQuotationId(id);
                                        if (!id) return;
                                        const payload = readDrafts()[id]?.payload;
                                        if (!payload) { toast.info(`Quotation #${id} selected`); return; }
                                        applyDraft(payload);
                                        toast.success(`Quotation #${id} loaded`);
                                    }}
                                >
                                    <option value="">Saved quotations ({savedQuotations.length})</option>
                                    {savedQuotations.map((q) => (
                                        <option value={String(q.id)} key={q.id}>
                                            #{q.id} · {q.status || "DRAFT"}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>
                    )}

                    <section className="quotation-section">
                        <div className="quotation-fields">
                            <label>
                                Destination
                                <select value={destinationId} onChange={(e) => selectDestination(e.target.value)}>
                                    <option value="">Select destination</option>
                                    {destinations.map((item) => (
                                        <option value={String(item.id)} key={item.id}>
                                            {item.state || item.country}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Package
                                <select
                                    value={packageId}
                                    onChange={(e) => void selectPackage(e.target.value)}
                                    disabled={!filteredPackages.length}
                                >
                                    <option value="">Select package</option>
                                    {filteredPackages.map((item) => (
                                        <option value={String(item.id)} key={item.id}>{item.title}</option>
                                    ))}
                                </select>
                            </label>
                        </div>
                    </section>

                    <section className="quotation-section">
                        <button className="quotation-section-heading" onClick={() => toggle("trip")}>
                            <span><Users size={17} /> Trip details</span>
                            <ChevronDown className={open.trip ? "open" : ""} size={18} />
                        </button>
                        {open.trip && (
                            <div className="quotation-fields">
                                <label>Client name
                                    <input value={clientName} onChange={(e) => setClientName(e.target.value)} />
                                </label>
                                <label>Destination
                                    <input value={destination} onChange={(e) => setDestination(e.target.value)} />
                                </label>
                                <div className="quotation-field-grid">
                                    <label>Departure date
                                        <input type="date" value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} />
                                    </label>
                                    <label>Nights
                                        <input type="number" min="1" value={nights}
                                            onChange={(e) => setNights(Math.max(1, Number(e.target.value) || 1))} />
                                    </label>
                                </div>
                                <div className="quotation-field-grid">
                                    <label>Adults
                                        <input type="number" min="1" value={adults}
                                            onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))} />
                                    </label>
                                    <label>Children
                                        <input type="number" min="0" value={children}
                                            onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))} />
                                    </label>
                                </div>
                                <label>
                                    Cover Inclusions
                                    <input
                                        value={coverInclusions}
                                        onChange={(e) => setCoverInclusions(e.target.value)}
                                        placeholder="Landpackage · Hotel · Flight · Visa"
                                    />
                                </label>
                                <div className="auto-summary">
                                    Auto: {duration} days · {nights} nights · {travellers} travellers
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="quotation-section">
                        <button className="quotation-section-heading" onClick={() => toggle("hotel")}>
                            <span><BedDouble size={17} /> Stay</span>
                            <ChevronDown className={open.hotel ? "open" : ""} size={18} />
                        </button>
                        {open.hotel && (
                            <div className="quotation-fields">
                                <div className="auto-summary">
                                    Set defaults below, then click <b>Add stay</b> to create a new card.
                                </div>
                                <div className="quotation-field-grid">
                                    <label>
                                        Default Check-In
                                        <input type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} />
                                    </label>
                                    <label>
                                        Default Check-Out
                                        <input type="date" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} />
                                    </label>
                                </div>
                                <button className="add-row-button" onClick={addHotel}>
                                    <Plus size={15} /> Add stay
                                </button>
                                <div className="quote-items-editor">
                                    {hotels.map((item, idx) => (
                                        <div
                                            key={item.id}
                                            className="quote-item-row"
                                            style={{ gridTemplateColumns: "1fr", gap: "10px", padding: "12px", alignItems: "stretch" }}
                                        >
                                            <div className="itinerary-editor-card-heading">
                                                <b>Stay {idx + 1}</b>
                                                <button
                                                    onClick={() => setHotels((c) => c.filter((h) => h.id !== item.id))}
                                                    aria-label={`Remove ${item.name}`}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                            <label>
                                                Hotel name
                                                <input value={item.name} onChange={(e) => updateHotel(item.id, { name: e.target.value })} />
                                            </label>
                                            <div className="quotation-field-grid">
                                                <label>
                                                    Category
                                                    <select value={item.category} onChange={(e) => updateHotel(item.id, { category: e.target.value })}>
                                                        {["3 Star", "4 Star", "5 Star", "Luxury"].map((v) => (
                                                            <option key={v}>{v}</option>
                                                        ))}
                                                    </select>
                                                </label>
                                                <label>
                                                    Room
                                                    <input value={item.room} onChange={(e) => updateHotel(item.id, { room: e.target.value })} />
                                                </label>
                                            </div>
                                            <div className="quotation-field-grid">
                                                <label>
                                                    Check-In
                                                    <input type="date" value={item.checkIn} onChange={(e) => updateHotel(item.id, { checkIn: e.target.value })} />
                                                </label>
                                                <label>
                                                    Check-Out
                                                    <input type="date" value={item.checkOut} onChange={(e) => updateHotel(item.id, { checkOut: e.target.value })} />
                                                </label>
                                            </div>
                                            <div className="meal-toggles">
                                                <span style={{ fontSize: 11, color: "#65748a", fontWeight: 600 }}>Meals:</span>
                                                {(["breakfast", "lunch", "dinner"] as const).map((meal) => (
                                                    <label key={meal}>
                                                        <input
                                                            type="checkbox"
                                                            checked={item[meal]}
                                                            onChange={(e) => updateHotel(item.id, { [meal]: e.target.checked } as Partial<HotelItem>)}
                                                        />
                                                        {meal}
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="quotation-section">
                        <button className="quotation-section-heading" onClick={() => toggle("flights")}>
                            <span><Plane size={17} /> Flights</span>
                            <ChevronDown className={open.flights ? "open" : ""} size={18} />
                        </button>
                        {open.flights && (
                            <div className="quotation-fields">
                                <div className="quote-items-editor">
                                    {flights.map((item, idx) => (
                                        <div
                                            key={item.id}
                                            className="quote-item-row"
                                            style={{ gridTemplateColumns: "1fr", gap: "10px", padding: "12px", alignItems: "stretch" }}
                                        >
                                            <div className="itinerary-editor-card-heading">
                                                <b>Flight {idx + 1}</b>
                                                <button
                                                    onClick={() => setFlights((c) => c.filter((f) => f.id !== item.id))}
                                                    aria-label={`Remove ${item.label}`}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>

                                            <div className="quotation-field-grid">
                                                <label>
                                                    <input
                                                        type="radio"
                                                        checked={item.mode === "snapshot"}
                                                        onChange={() => updateFlight(item.id, { mode: "snapshot" })}
                                                    />{" "}
                                                    Image Snapshot
                                                </label>
                                                <label>
                                                    <input
                                                        type="radio"
                                                        checked={item.mode === "fields"}
                                                        onChange={() => updateFlight(item.id, { mode: "fields" })}
                                                    />{" "}
                                                    Custom Fields
                                                </label>
                                            </div>

                                            {item.mode === "snapshot" ? (
                                                <>
                                                    <label>
                                                        Flight snapshot image URL
                                                        <input
                                                            value={item.image}
                                                            onChange={(e) => updateFlight(item.id, { image: e.target.value })}
                                                            placeholder="https://... or upload below"
                                                        />
                                                    </label>
                                                    <label>
                                                        Or upload flight image
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={(ev) => {
                                                                const file = ev.target.files?.[0];
                                                                if (!file) return;
                                                                const reader = new FileReader();
                                                                reader.onload = () => updateFlight(item.id, { image: String(reader.result) });
                                                                reader.readAsDataURL(file);
                                                            }}
                                                        />
                                                    </label>
                                                    {item.image && (
                                                        <img
                                                            src={item.image}
                                                            alt={item.label}
                                                            style={{ width: "100%", maxHeight: "110px", objectFit: "contain", border: "1px solid #dfe7f0", borderRadius: "8px", backgroundColor: "#fff", padding: "4px" }}
                                                        />
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    <label>
                                                        Route / Title
                                                        <input value={item.route || item.label} onChange={(e) => updateFlight(item.id, { route: e.target.value, label: e.target.value })} />
                                                    </label>
                                                    <div className="quotation-field-grid">
                                                        <label>
                                                            Date & Duration line
                                                            <input value={item.dateLine || ""} onChange={(e) => updateFlight(item.id, { dateLine: e.target.value })} />
                                                        </label>
                                                        <label>
                                                            Refund Tag
                                                            <input value={item.refundTag || ""} onChange={(e) => updateFlight(item.id, { refundTag: e.target.value })} />
                                                        </label>
                                                    </div>
                                                    <div className="quotation-field-grid">
                                                        <label>
                                                            Airline
                                                            <input value={item.airline || ""} onChange={(e) => updateFlight(item.id, { airline: e.target.value })} />
                                                        </label>
                                                        <label>
                                                            Flight Code
                                                            <input value={item.flightCode || ""} onChange={(e) => updateFlight(item.id, { flightCode: e.target.value })} />
                                                        </label>
                                                    </div>
                                                    <div className="quotation-field-grid">
                                                        <label>
                                                            Aircraft / Operated By
                                                            <input value={item.operatedBy || ""} onChange={(e) => updateFlight(item.id, { operatedBy: e.target.value })} />
                                                        </label>
                                                        <label>
                                                            Cabin Class
                                                            <input value={item.cabinClass || ""} onChange={(e) => updateFlight(item.id, { cabinClass: e.target.value })} />
                                                        </label>
                                                    </div>
                                                    <div className="quotation-field-grid">
                                                        <label>
                                                            Departure Time
                                                            <input value={item.depTime || ""} onChange={(e) => updateFlight(item.id, { depTime: e.target.value })} />
                                                        </label>
                                                        <label>
                                                            Departure Airport
                                                            <input value={item.depAirport || ""} onChange={(e) => updateFlight(item.id, { depAirport: e.target.value })} />
                                                        </label>
                                                    </div>
                                                    <div className="quotation-field-grid">
                                                        <label>
                                                            Duration
                                                            <input value={item.duration || ""} onChange={(e) => updateFlight(item.id, { duration: e.target.value })} />
                                                        </label>
                                                        <label>
                                                            Arrival Time
                                                            <input value={item.arrTime || ""} onChange={(e) => updateFlight(item.id, { arrTime: e.target.value })} />
                                                        </label>
                                                    </div>
                                                    <label>
                                                        Arrival Airport
                                                        <input value={item.arrAirport || ""} onChange={(e) => updateFlight(item.id, { arrAirport: e.target.value })} />
                                                    </label>
                                                    <div className="quotation-field-grid">
                                                        <label>
                                                            Cabin Baggage
                                                            <input value={item.cabinBaggage || ""} onChange={(e) => updateFlight(item.id, { cabinBaggage: e.target.value })} />
                                                        </label>
                                                        <label>
                                                            Check-In Baggage
                                                            <input value={item.checkInBaggage || ""} onChange={(e) => updateFlight(item.id, { checkInBaggage: e.target.value })} />
                                                        </label>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <label>
                                    New flight route label (for Add button)
                                    <input value={flightName} onChange={(e) => setFlightName(e.target.value)} placeholder="New Delhi → Sharjah" />
                                </label>
                                <label>
                                    New flight image URL (optional)
                                    <input value={flightImage} onChange={(e) => setFlightImage(e.target.value)} placeholder="https://..." />
                                </label>
                                <button className="add-row-button" onClick={addFlight}>
                                    <Plus size={15} /> Add flight
                                </button>
                            </div>
                        )}
                    </section>

                    <section className="quotation-section">
                        <button className="quotation-section-heading" onClick={() => toggle("itinerary")}>
                            <span><Map size={17} /> Itinerary</span>
                            <ChevronDown className={open.itinerary ? "open" : ""} size={18} />
                        </button>
                        {open.itinerary && (
                            <div className="itinerary-editor">
                                {itinerary.map((item, index) => (
                                    <div className="itinerary-editor-card" key={`${item.day}-${index}`}>
                                        <div className="itinerary-editor-card-heading">
                                            <b>Day {item.day}</b>
                                            <button onClick={() => removeItineraryDay(index)}>
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                        <input value={item.title} onChange={(e) => updateItinerary(index, "title", e.target.value)} />
                                        <textarea value={item.description} onChange={(e) => updateItinerary(index, "description", e.target.value)} />
                                        <div className="meal-toggles">
                                            {(["breakfast", "lunch", "dinner"] as const).map((meal) => (
                                                <label key={meal}>
                                                    <input type="checkbox" checked={item[meal]}
                                                        onChange={(e) => updateItinerary(index, meal, e.target.checked)} />{" "}
                                                    {meal}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                                <button className="add-row-button" onClick={addItineraryDay}>
                                    <Plus size={15} /> Add day
                                </button>
                            </div>
                        )}
                    </section>

                    <section className="quotation-section">
                        <button className="quotation-section-heading" onClick={() => toggle("fare")}>
                            <span><Plane size={17} /> Fare & inclusions</span>
                            <ChevronDown className={open.fare ? "open" : ""} size={18} />
                        </button>
                        {open.fare && (
                            <div className="quotation-fields">
                                <div className="quotation-field-grid">
                                    <label>Package / adult
                                        <input type="number" value={packagePerAdult}
                                            onChange={(e) => setPackagePerAdult(Math.max(0, Number(e.target.value) || 0))} />
                                    </label>
                                    <label>Flight / adult
                                        <input type="number" value={flightPerAdult}
                                            onChange={(e) => setFlightPerAdult(Math.max(0, Number(e.target.value) || 0))} />
                                    </label>
                                </div>
                                <div className="list-editor">
                                    <b><ListChecks size={15} /> Inclusions</b>
                                    {inclusions.map((item, index) => (
                                        <div className="editable-list-row" key={`${item}-${index}`}>
                                            <input value={item} onChange={(e) =>
                                                setInclusions((c) => c.map((v, i) => (i === index ? e.target.value : v)))} />
                                            <button onClick={() => setInclusions((c) => removeAt(c, index))}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}
                                    <div className="editable-list-row">
                                        <input value={newInclusion} onChange={(e) => setNewInclusion(e.target.value)} placeholder="Add inclusion" />
                                        <button onClick={() => {
                                            if (newInclusion.trim()) {
                                                setInclusions((c) => [...c, newInclusion.trim()]);
                                                setNewInclusion("");
                                            }
                                        }}><Plus size={14} /></button>
                                    </div>
                                </div>
                                <div className="list-editor">
                                    <b>Exclusions</b>
                                    {exclusions.map((item, index) => (
                                        <div className="editable-list-row" key={`${item}-${index}`}>
                                            <input value={item} onChange={(e) =>
                                                setExclusions((c) => c.map((v, i) => (i === index ? e.target.value : v)))} />
                                            <button onClick={() => setExclusions((c) => removeAt(c, index))}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}
                                    <div className="editable-list-row">
                                        <input value={newExclusion} onChange={(e) => setNewExclusion(e.target.value)} placeholder="Add exclusion" />
                                        <button onClick={() => {
                                            if (newExclusion.trim()) {
                                                setExclusions((c) => [...c, newExclusion.trim()]);
                                                setNewExclusion("");
                                            }
                                        }}><Plus size={14} /></button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>
                </aside>

                <main className="quotation-preview-shell" style={{ height: "auto", overflowX: "auto" }}>
                    <div className="quotation-preview-toolbar" style={{ position: "static" }}>
                        <span><Eye size={16} /> Live preview</span>
                        <div className="quotation-preview-actions">
                            {leadId && (
                                <Button variant="secondary" onClick={saveQuotation}>
                                    <Save size={14} /> Save
                                </Button>
                            )}
                            <Button variant="secondary" onClick={sendToWhatsApp}>
                                <Send size={14} /> WhatsApp
                            </Button>
                            <Button variant="primary" onClick={downloadPdf} disabled={pdfLoading}>
                                <Download size={14} />{pdfLoading ? "Generating PDF..." : "Download PDF"}
                            </Button>
                        </div>
                    </div>

                    <article className="quotation-preview" ref={previewRef}>
                        {/* Top PDF Header with left + right logos */}
                        <section
                            style={{
                                padding: "18px 38px",
                                borderBottom: "1px solid #edf1f5",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "14px",
                                backgroundColor: "#fff",
                            }}
                        >
                            <img
                                src="/l.png"
                                alt={company.name || "Company Logo"}
                                style={{ height: "52px", maxWidth: "220px", objectFit: "contain" }}
                            />
                            <img
                                src="/logo.PNG"
                                alt="Right Logo"
                                style={{ height: "44px", maxWidth: "180px", objectFit: "contain" }}
                            />
                        </section>

                        <section className="quotation-cover">
                            <div
                                className="quotation-cover-photo"
                                data-pdf-section
                                style={packageImage || destinationImage ? {
                                    backgroundImage: `linear-gradient(#15263a22,#15263a22), url("${packageImage || destinationImage}")`,
                                    backgroundSize: "cover",
                                    backgroundPosition: "center",
                                } : undefined}
                            >
                                <span className="quotation-script">days in</span>
                                <strong>{destination}</strong>
                            </div>

                            <div className="quotation-cover-content" data-pdf-section>
                                <h2 style={{ fontSize: "28px", fontWeight: 700, color: "#202834", margin: "0 0 4px", fontFamily: "Arial, sans-serif" }}>
                                    {clientName}&apos;s {duration} Days trip to
                                </h2>

                                <div style={{ fontSize: "46px", fontWeight: 700, color: "#ed5531", lineHeight: 1.1, marginBottom: "18px", fontFamily: "Arial, sans-serif" }}>
                                    {destination}
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
                                    <span style={{ fontSize: "44px", fontWeight: 700, color: "#9aa4b0", lineHeight: 1, fontFamily: "Arial, sans-serif" }}>
                                        {nights}
                                    </span>
                                    <span style={{ fontSize: "13px", fontWeight: 700, color: "#202834", lineHeight: 1.2, fontFamily: "Arial, sans-serif" }}>
                                        Nights in<br />
                                        <b>{destination}</b>
                                    </span>
                                </div>

                                <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #cfd6df", borderRadius: "8px", overflow: "hidden", fontFamily: "Arial, sans-serif", fontSize: "14px", marginBottom: "16px" }}>
                                    <tbody>
                                        <tr style={{ backgroundColor: "#eef1f4" }}>
                                            <td style={{ width: "170px", padding: "11px 14px", fontWeight: 700, color: "#59677b", borderBottom: "1px solid #cfd6df" }}>DEPARTURE:</td>
                                            <td style={{ padding: "11px 14px", fontWeight: 700, color: "#202834", borderBottom: "1px solid #cfd6df" }}>{formatDate(departureDate)}</td>
                                        </tr>
                                        <tr style={{ backgroundColor: "#ffffff" }}>
                                            <td style={{ padding: "11px 14px", fontWeight: 700, color: "#59677b", borderBottom: "1px solid #cfd6df" }}>DURATION:</td>
                                            <td style={{ padding: "11px 14px", fontWeight: 700, color: "#202834", borderBottom: "1px solid #cfd6df" }}>{nights} nights, {duration} days</td>
                                        </tr>
                                        <tr style={{ backgroundColor: "#eef1f4" }}>
                                            <td style={{ padding: "11px 14px", fontWeight: 700, color: "#59677b", borderBottom: "1px solid #cfd6df" }}>TRAVELLERS:</td>
                                            <td style={{ padding: "11px 14px", fontWeight: 700, color: "#202834", borderBottom: "1px solid #cfd6df" }}>{adults} Adults{children ? `, ${children} Children` : ""}</td>
                                        </tr>
                                        <tr style={{ backgroundColor: "#ffffff" }}>
                                            <td style={{ padding: "11px 14px", fontWeight: 700, color: "#59677b" }}>INCLUSIONS:</td>
                                            <td style={{ padding: "11px 14px" }}>
                                                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                                    {coverInclusions.split(/[·,]/).map((part, i) => (
                                                        <span key={i} style={{ backgroundColor: "#f2f4f7", border: "1px solid #d9dfe7", borderRadius: "4px", padding: "3px 8px", fontSize: "12px", color: "#4b5563", fontWeight: 500 }}>
                                                            {part.trim()}
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>

                                <div style={{ backgroundColor: "#fcefe8", border: "1px solid #e6c7b8", borderRadius: "8px", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontFamily: "Arial, sans-serif" }}>
                                    <div style={{ display: "grid", gap: "2px" }}>
                                        <small style={{ fontSize: "11px", color: "#59677b", fontWeight: 700 }}>Curated by</small>
                                        <b style={{ fontSize: "16px", color: "#202834" }}>{company.name}</b>
                                        <span style={{ fontSize: "12px", color: "#526074" }}>Call: {company.phone}</span>
                                        <span style={{ fontSize: "12px", color: "#526074" }}>Email: {company.email}</span>
                                    </div>
                                    <small style={{ fontSize: "11px", color: "#526074" }}>
                                        Quotation Created on{" "}
                                        {new Intl.DateTimeFormat("en-IN", {
                                            timeZone: "Asia/Kolkata", day: "2-digit", month: "short",
                                            year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true,
                                        }).format(new Date())}
                                    </small>
                                </div>
                            </div>
                        </section>

                        {/* STAYS — forced fresh page */}
                        <section className="quotation-document-section" data-pdf-section data-pdf-newpage>
                            <SectionHeading>STAYS</SectionHeading>
                            {hotels.map((item) => (
                                <div key={item.id} data-pdf-section style={{ backgroundColor: "#f6f8fb", borderRadius: "10px", padding: "16px 18px", marginBottom: "12px", fontFamily: "Arial, sans-serif" }}>
                                    <div style={{ fontSize: "18px", fontWeight: 700, color: "#202834", lineHeight: 1.3 }}>{item.name}</div>
                                    <div style={{ fontSize: "12px", color: "#65748a", marginTop: "4px" }}>{destination}</div>
                                    <div style={{ fontSize: "12px", fontWeight: 700, color: "#e59400", marginTop: "4px" }}>{item.category}</div>
                                    <div style={{ fontSize: "12px", fontWeight: 700, color: "#202834", marginTop: "8px" }}>
                                        Check-In: {formatDate(item.checkIn)} &nbsp;|&nbsp; Check-Out: {formatDate(item.checkOut)}
                                    </div>
                                    <div style={{ backgroundColor: "#eef4fb", borderRadius: "8px", padding: "12px 14px", marginTop: "12px" }}>
                                        <div style={{ backgroundColor: "#dbe8f8", borderRadius: "5px", padding: "6px 10px", fontSize: "12px", fontWeight: 700, color: "#3d6fa8", marginBottom: "8px" }}>Room 1</div>
                                        <div style={{ fontSize: "13px", fontWeight: 700, color: "#202834", marginBottom: "4px" }}>{item.room}</div>
                                        <div style={{ fontSize: "12px", color: "#4b5563", marginBottom: "8px" }}>{adults} Adults{children ? `, ${children} Children` : ""}</div>
                                        <div style={{ fontSize: "0", marginTop: "4px" }}>
                                            <span style={{ display: "inline-block", backgroundColor: item.breakfast ? "#dff3e4" : "#fce4e4", color: item.breakfast ? "#2f7d4a" : "#a94442", borderRadius: "4px", padding: "5px 10px", fontSize: "11px", marginRight: "8px", fontFamily: "Arial, sans-serif", whiteSpace: "nowrap" }}>Breakfast: {item.breakfast ? "Included" : "Not Included"}</span>
                                            <span style={{ display: "inline-block", backgroundColor: item.lunch ? "#dff3e4" : "#fce4e4", color: item.lunch ? "#2f7d4a" : "#a94442", borderRadius: "4px", padding: "5px 10px", fontSize: "11px", marginRight: "8px", fontFamily: "Arial, sans-serif", whiteSpace: "nowrap" }}>Lunch: {item.lunch ? "Included" : "Not Included"}</span>
                                            <span style={{ display: "inline-block", backgroundColor: item.dinner ? "#dff3e4" : "#fce4e4", color: item.dinner ? "#2f7d4a" : "#a94442", borderRadius: "4px", padding: "5px 10px", fontSize: "11px", fontFamily: "Arial, sans-serif", whiteSpace: "nowrap" }}>Dinner: {item.dinner ? "Included" : "Not Included"}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <p style={{ backgroundColor: "#fcecf3", color: "#b85d76", padding: "8px 10px", fontSize: "11px", borderRadius: "4px", marginTop: "10px", fontFamily: "Arial, sans-serif" }}>
                                Rooms and rates are subject to availability.
                            </p>
                        </section>

                        {/* FLIGHTS */}
                        {/* FLIGHTS */}
                        <section className="quotation-document-section" data-pdf-section>
                            <SectionHeading>FLIGHTS</SectionHeading>

                            {flights.map((item) => (
                                <div key={item.id} data-pdf-section style={{ marginBottom: "16px" }}>
                                    {item.mode === "snapshot" ? (
                                        item.image ? (
                                            <img
                                                data-pdf-section
                                                className="quotation-flight-snapshot"
                                                src={item.image}
                                                alt={item.label}
                                                style={{
                                                    display: "block",
                                                    width: "100%",
                                                    maxHeight: "240px",
                                                    objectFit: "contain",
                                                    border: "1px solid #edf1f5",
                                                }}
                                            />
                                        ) : (
                                            <div className="quotation-flight-name">{item.label}</div>
                                        )
                                    ) : (
                                        <div
                                            style={{
                                                border: "1px solid #dfe7f0",
                                                borderRadius: "10px",
                                                padding: "16px 18px",
                                                fontFamily: "Arial, sans-serif",
                                                backgroundColor: "#ffffff",
                                            }}
                                        >
                                            {/* Row 1: Route + Refund tag (SVG pill) */}
                                            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "4px" }}>
                                                <tbody>
                                                    <tr>
                                                        <td
                                                            style={{
                                                                fontSize: "18px",
                                                                fontWeight: 700,
                                                                color: "#202834",
                                                                verticalAlign: "top",
                                                                padding: 0,
                                                            }}
                                                        >
                                                            {item.route || item.label}
                                                        </td>
                                                        {item.refundTag && (
                                                            <td style={{ textAlign: "right", verticalAlign: "top", padding: 0 }}>
                                                                <svg width="118" height="20" viewBox="0 0 118 20" style={{ display: "inline-block" }}>
                                                                    <rect x="0" y="0" width="118" height="20" rx="3" fill="#d61c1c" />
                                                                    <text
                                                                        x="59"
                                                                        y="13.5"
                                                                        fill="#ffffff"
                                                                        fontSize="9.5"
                                                                        fontWeight="700"
                                                                        textAnchor="middle"
                                                                        fontFamily="Arial, sans-serif"
                                                                        letterSpacing="0.4px"
                                                                    >
                                                                        {item.refundTag}
                                                                    </text>
                                                                </svg>
                                                            </td>
                                                        )}
                                                    </tr>
                                                </tbody>
                                            </table>

                                            {/* Row 2: Date line + Fare rules */}
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    marginBottom: "12px",
                                                }}
                                            >
                                                <div style={{ fontSize: "12px", color: "#59677b" }}>{item.dateLine}</div>
                                                {item.fareRules && (
                                                    <div style={{ fontSize: "11px", color: "#1c63b7", fontWeight: 600 }}>
                                                        {item.fareRules}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Row 3: Airline (SVG badge) + Cabin class */}
                                            <table style={{ width: "100%", borderCollapse: "collapse", borderBottom: "1px solid #edf1f5", paddingBottom: "12px" }}>
                                                <tbody>
                                                    <tr>
                                                        <td style={{ verticalAlign: "middle", padding: "0 0 12px 0" }}>
                                                            <table style={{ borderCollapse: "collapse" }}>
                                                                <tbody>
                                                                    <tr>
                                                                        <td style={{ verticalAlign: "middle", padding: 0 }}>
                                                                            <svg width="28" height="28" viewBox="0 0 28 28" style={{ display: "block" }}>
                                                                                <rect x="0" y="0" width="28" height="28" rx="4" fill="#d61c1c" />
                                                                                <text
                                                                                    x="14"
                                                                                    y="19.5"
                                                                                    fill="#ffffff"
                                                                                    fontSize="14"
                                                                                    fontWeight="700"
                                                                                    textAnchor="middle"
                                                                                    fontFamily="Arial, sans-serif"
                                                                                >
                                                                                    {(item.airline || "A").charAt(0)}
                                                                                </text>
                                                                            </svg>
                                                                        </td>
                                                                        <td style={{ verticalAlign: "middle", paddingLeft: "10px" }}>
                                                                            <div style={{ fontSize: "13px", fontWeight: 700, color: "#202834", lineHeight: 1.2 }}>
                                                                                {item.airline} {item.flightCode}
                                                                            </div>
                                                                            <div style={{ fontSize: "10px", color: "#8b99aa", lineHeight: 1.2 }}>
                                                                                {item.aircraft || ""}
                                                                                {item.operatedBy ? ` || Operated By ${item.operatedBy}` : ""}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                </tbody>
                                                            </table>
                                                        </td>
                                                        <td
                                                            style={{
                                                                verticalAlign: "middle",
                                                                textAlign: "right",
                                                                padding: "0 0 12px 0",
                                                                fontSize: "11px",
                                                                color: "#202834",
                                                            }}
                                                        >
                                                            {item.cabinClass}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>

                                            {/* Row 4: Times box */}
                                            <div
                                                style={{
                                                    backgroundColor: "#f7f9fc",
                                                    borderRadius: "6px",
                                                    padding: "12px 14px",
                                                    marginTop: "12px",
                                                }}
                                            >
                                                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                                    <tbody>
                                                        {/* Departure row */}
                                                        <tr>
                                                            <td style={{ width: "44px", fontSize: "12px", fontWeight: 700, color: "#202834", verticalAlign: "middle", padding: "3px 0" }}>
                                                                {item.depTime}
                                                            </td>
                                                            <td style={{ width: "18px", verticalAlign: "middle", padding: "3px 0" }}>
                                                                <svg width="10" height="10" viewBox="0 0 10 10" style={{ display: "block" }}>
                                                                    <circle cx="5" cy="5" r="4" fill="#fff" stroke="#9aa5b4" strokeWidth="1.5" />
                                                                </svg>
                                                            </td>
                                                            <td style={{ fontSize: "12px", color: "#303b49", verticalAlign: "middle", padding: "3px 0" }}>
                                                                {item.depAirport}
                                                            </td>
                                                        </tr>
                                                        {/* Duration row */}
                                                        <tr>
                                                            <td style={{ width: "44px" }} />
                                                            <td style={{ width: "18px", textAlign: "center", padding: "2px 0" }}>
                                                                <svg width="10" height="18" viewBox="0 0 10 18" style={{ display: "block", margin: "0 auto" }}>
                                                                    <line x1="5" y1="0" x2="5" y2="18" stroke="#b9c2cf" strokeWidth="1" strokeDasharray="2 2" />
                                                                </svg>
                                                            </td>
                                                            <td style={{ fontSize: "11px", color: "#59677b", verticalAlign: "middle", padding: "2px 0" }}>
                                                                {item.duration}
                                                            </td>
                                                        </tr>
                                                        {/* Arrival row */}
                                                        <tr>
                                                            <td style={{ width: "44px", fontSize: "12px", fontWeight: 700, color: "#202834", verticalAlign: "middle", padding: "3px 0" }}>
                                                                {item.arrTime}
                                                            </td>
                                                            <td style={{ width: "18px", verticalAlign: "middle", padding: "3px 0" }}>
                                                                <svg width="10" height="10" viewBox="0 0 10 10" style={{ display: "block" }}>
                                                                    <circle cx="5" cy="5" r="4" fill="#fff" stroke="#9aa5b4" strokeWidth="1.5" />
                                                                </svg>
                                                            </td>
                                                            <td style={{ fontSize: "12px", color: "#303b49", verticalAlign: "middle", padding: "3px 0" }}>
                                                                {item.arrAirport}
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Row 5: Baggage row */}
                                            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "12px", borderTop: "1px solid #edf1f5" }}>
                                                <tbody>
                                                    <tr>
                                                        <td style={{ fontSize: "11px", color: "#303b49", verticalAlign: "middle", padding: "8px 0 0 0" }}>
                                                            <BaggageIcon />
                                                            <b>Cabin Baggage:</b> {item.cabinBaggage}
                                                        </td>
                                                        <td style={{ fontSize: "11px", color: "#303b49", verticalAlign: "middle", textAlign: "right", padding: "8px 0 0 0" }}>
                                                            <BaggageIcon />
                                                            <b>Check-In Baggage:</b> {item.checkInBaggage}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            ))}

                            <p className="quotation-note">Prices are dynamic and can change at any point of time.</p>
                        </section>

                        {/* ITINERARY */}
                        <section className="quotation-document-section">
                            <SectionHeading>Itinerary</SectionHeading>
                            {itinerary.map((item, index) => (
                                <div key={`${item.day}-${index}`} data-pdf-section style={{ marginBottom: "22px", pageBreakInside: "avoid", breakInside: "avoid" }}>
                                    <div style={{ border: "1px solid #e3e8ef", borderRadius: "4px", backgroundColor: "#ffffff", padding: "6px 10px", display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
                                        <svg width="32" height="36" viewBox="0 0 32 36" style={{ flexShrink: 0 }}>
                                            <rect x="0.5" y="0.5" width="31" height="35" rx="2" fill="#ffffff" stroke="#ed5531" strokeWidth="1" />
                                            <rect x="1" y="1" width="30" height="11" fill="#ed5531" />
                                            <text x="16" y="9.5" fill="#ffffff" fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily="Arial, sans-serif">Day</text>
                                            <text x="16" y="29" fill="#ed5531" fontSize="16" fontWeight="700" textAnchor="middle" fontFamily="Arial, sans-serif">{item.day}</text>
                                        </svg>
                                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                                            <div style={{ fontSize: "10px", color: "#65748a", fontFamily: "Arial, sans-serif", lineHeight: 1.2 }}>{formatDate(item.date)}</div>
                                            <div style={{ fontSize: "15px", fontWeight: 700, color: "#202834", fontFamily: "Arial, sans-serif", lineHeight: 1.2 }}>{item.title}</div>
                                        </div>
                                    </div>
                                    <div style={{ borderLeft: "2px solid #ef6a48", paddingLeft: "18px", margin: "0 0 14px 0", lineHeight: 1.65, fontSize: "12.5px", color: "#303b49", fontFamily: "Arial, sans-serif", whiteSpace: "pre-line" }}>
                                        {item.description}
                                    </div>
                                    <svg width="100%" height="30" viewBox="0 0 720 30" preserveAspectRatio="xMinYMid meet" style={{ display: "block", marginTop: "2px" }}>
                                        <rect x="0" y="0" width="175" height="24" rx="3" fill={item.breakfast ? "#dff3e4" : "#fce4e4"} />
                                        <text x="87" y="16" fill={item.breakfast ? "#2f7d4a" : "#9c2b2b"} fontSize="11" fontFamily="Arial, sans-serif" textAnchor="middle">Breakfast: {item.breakfast ? "Included" : "Not Included"}</text>
                                        <rect x="190" y="0" width="165" height="24" rx="3" fill={item.lunch ? "#dff3e4" : "#fce4e4"} />
                                        <text x="272" y="16" fill={item.lunch ? "#2f7d4a" : "#9c2b2b"} fontSize="11" fontFamily="Arial, sans-serif" textAnchor="middle">Lunch: {item.lunch ? "Included" : "Not Included"}</text>
                                        <rect x="370" y="0" width="165" height="24" rx="3" fill={item.dinner ? "#dff3e4" : "#fce4e4"} />
                                        <text x="452" y="16" fill={item.dinner ? "#2f7d4a" : "#9c2b2b"} fontSize="11" fontFamily="Arial, sans-serif" textAnchor="middle">Dinner: {item.dinner ? "Included" : "Not Included"}</text>
                                    </svg>
                                </div>
                            ))}
                        </section>

                        {/* VISA / INCLUSIONS / EXCLUSIONS */}
                        <section className="quotation-document-section" data-pdf-section>
                            <SectionHeading>VISA</SectionHeading>
                            <p>{destination} Visa</p>
                            <SectionHeading>Inclusions</SectionHeading>
                            <ul className="quotation-check-list">
                                {cleanList(inclusions).map((item, index) => (
                                    <li key={`${item}-${index}`}>{item}</li>
                                ))}
                            </ul>
                            <SectionHeading>Exclusions</SectionHeading>
                            <ul className="quotation-cross-list">
                                {cleanList(exclusions).map((item, index) => (
                                    <li key={`${item}-${index}`}>{item}</li>
                                ))}
                            </ul>
                        </section>

                        {/* FARE SUMMARY — sleek style from screenshot + Pay Now + Questions box */}
                        <section className="quotation-document-section" data-pdf-section>
                            <SectionHeading>Fare Summary</SectionHeading>

                            {/* Table 1: Package Fare */}
                            <div style={{ border: "1px solid #dfe5ec", borderRadius: "8px", overflow: "hidden", fontFamily: "Arial, sans-serif", fontSize: "13px", marginBottom: "10px" }}>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", backgroundColor: "#f1f3f5", padding: "10px 14px", borderBottom: "1px solid #e5e9ef" }}>
                                    <b style={{ color: "#303b49" }}>Travellers:</b>
                                    <span style={{ color: "#202834", fontWeight: 700 }}>{travellers} {travellers === 1 ? "Adult" : "Adults"}</span>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", backgroundColor: "#ffffff", padding: "10px 14px", borderBottom: "1px solid #e5e9ef" }}>
                                    <b style={{ color: "#303b49" }}>Per Adult:</b>
                                    <span style={{ color: "#202834", fontWeight: 700 }}>{formatMoney(packagePerAdult)}</span>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", backgroundColor: "#f1f3f5", padding: "10px 14px" }}>
                                    <b style={{ color: "#303b49" }}>Package Total:</b>
                                    <span style={{ color: "#202834", fontWeight: 700 }}>{formatMoney(packageTotal)}</span>
                                </div>
                            </div>

                            {/* Table 2: Flight Fare */}
                            <div style={{ border: "1px solid #dfe5ec", borderRadius: "8px", overflow: "hidden", fontFamily: "Arial, sans-serif", fontSize: "13px", marginBottom: "16px" }}>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", backgroundColor: "#f1f3f5", padding: "10px 14px", borderBottom: "1px solid #e5e9ef" }}>
                                    <b style={{ color: "#303b49" }}>Travellers:</b>
                                    <span style={{ color: "#202834", fontWeight: 700 }}>{travellers} {travellers === 1 ? "Adult" : "Adults"}</span>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", backgroundColor: "#ffffff", padding: "10px 14px", borderBottom: "1px solid #e5e9ef" }}>
                                    <b style={{ color: "#303b49" }}>Per Adult:</b>
                                    <span style={{ color: "#202834", fontWeight: 700 }}>{formatMoney(flightPerAdult)}</span>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", backgroundColor: "#f1f3f5", padding: "10px 14px" }}>
                                    <b style={{ color: "#303b49" }}>Flight Total:</b>
                                    <span style={{ color: "#202834", fontWeight: 700 }}>{formatMoney(flightTotal)}</span>
                                </div>
                            </div>

                            {/* Pay Now button */}
                            <div style={{ textAlign: "center", marginBottom: "18px" }}>
                                <span style={{ display: "inline-block", backgroundColor: "#22a06b", color: "#ffffff", borderRadius: "22px", padding: "10px 34px", fontSize: "14px", fontWeight: 700, fontFamily: "Arial, sans-serif" }}>
                                    Pay Now
                                </span>
                            </div>

                            {/* Have questions? box (no agent photo) */}
                            <div style={{ backgroundColor: "#fcefe8", border: "1px solid #e6c7b8", borderRadius: "8px", padding: "12px 16px", fontFamily: "Arial, sans-serif" }}>
                                <div style={{ fontSize: "11px", fontWeight: 700, color: "#303b49", marginBottom: "6px" }}>
                                    Have questions? Let us guide you
                                </div>
                                <div style={{ display: "grid", gap: "2px" }}>
                                    <b style={{ fontSize: "16px", color: "#202834" }}>{company.name}</b>
                                    <span style={{ fontSize: "12px", color: "#526074" }}>Call: {company.phone}</span>
                                    <span style={{ fontSize: "12px", color: "#526074" }}>Email: {company.email}</span>
                                </div>
                            </div>
                        </section>

                        {/* FIXED POLICIES & TERMS */}
                        <section className="quotation-document-section" data-pdf-section>
                            <SectionHeading>Payment Policy</SectionHeading>
                            <p style={{ fontSize: "12px", lineHeight: 1.6, color: "#303b49", fontFamily: "Arial, sans-serif" }}>
                                <b>Advance Booking Fee –</b><br />
                                • AT THE TIME OF BOOKING: 25% of total package cost Or Token amount of Rs 10,000/required. We need flight amount at the time of booking to ensure the confirmed booking in flights mentioned in quotation.<br />
                                • Payment slabs vary by destination and hotel deadlines. The accounts department will provide the applicable payment slab.<br />
                                • 30 days from the date of departure: 100% of total package cost.<br /><br />
                                <b>Booking Policy for Group Departures</b><br />
                                • The token amount is non-refundable.<br />
                                • A payment of 50% of the total package cost is required at the time of booking. (Seats are subject to availability at the time of booking.)<br />
                                • The remaining balance must be settled as per the specified payment schedule.<br /><br />
                                <b>Important:</b> The booking stands liable to be canceled if 100% payment is not received before 30 days from the date of departure. Booking policy is subject to change depending upon the travel period and destinations opted for. 100% payment may be required in advance for specific destinations or high end hotels.
                            </p>

                            <SectionHeading>Refund Policy</SectionHeading>
                            <p style={{ fontSize: "12px", lineHeight: 1.6, color: "#303b49", fontFamily: "Arial, sans-serif" }}>
                                <b>If you cancel your Holiday –</b><br />
                                You may cancel your package at any time. Cancellation shall be effective only on the receipt of a written notification or an e-mail in this regard from the person who made the booking. The following cancellation charges shall be applicable:<br />
                                • Prior to 30 days or more: Booking Fee (Rs- 10,000/-).<br />
                                • Between 30-20 days ahead of departure: 50% of tour cost.<br />
                                • Between 20-15 days of departure: 75% of tour cost.<br />
                                • 15 days to date of departure: 100%.<br />
                                • In case of no show: 100% of Tour cost.<br />
                                • No refund shall be made in case of non-refundable flights.<br /><br />
                                <b>If we change or cancel your holiday:</b><br />
                                • We do plan the arrangements in advance. It is unlikely that we will have to make any changes to your travel arrangements.<br />
                                • Occasionally, we may have to make changes and we reserve the right to do so at any time. If there are any changes, we will advise you of them at the earliest possible date.<br />
                                • We also reserve the right under any circumstances to cancel your travel arrangements by assigning reasons to you.<br />
                                • If we are unable to provide the booked travel arrangements due to reasons beyond our control (e.g. bad weather): We shall first try to offer alternative dates for the tour, if the tour hasn't already commenced.<br />
                                • If the tour has already commenced, then we shall refund the booking price/fee charged to you on a pro-rata basis depending on the portion of the tour utilized by you.<br />
                                • In all circumstances, however, our liability shall be limited to refunding to you the price we charged as tour fees.<br /><br />
                                <b>If you want to change your holiday plan:</b><br />
                                After confirmation of services, if you wish to change your travel arrangements in any way (e.g. your chosen departure date or accommodation), we will do our utmost to make these changes but it may not always be possible. Any request for changes must be in writing from the person who made the booking. All cost incurred due to amendment will be borne by you.
                            </p>

                            <SectionHeading>Policy & Important Terms</SectionHeading>
                            <p style={{ fontSize: "12px", lineHeight: 1.6, color: "#303b49", fontFamily: "Arial, sans-serif" }}>
                                At Prime Vista Journey Private Limited, we are committed to ensuring complete transparency in our operations. To maintain clarity and fairness for all parties involved, we have outlined a universal cancellation policy and terms that apply to all bookings made with us. While we strive to accommodate any unforeseen circumstances, certain factors beyond our control, such as airline, hotel, and supplier constraints, necessitate the following cancellation fees.<br /><br />
                                <b>Cancellation and Rescheduling Policy</b><br />
                                • Review the cancellation terms carefully before proceeding with cancellation or rescheduling.<br />
                                • Due to third-party suppliers' constraints, including airlines and hotels, Prime Vista Journey must adhere to their policies.<br />
                                • All cancellation and rescheduling fees are set by the suppliers and will be communicated during booking.<br />
                                • These fees may vary depending on the supplier's terms and the timing of the cancellation.<br /><br />
                                <b>Hotel Services</b><br />
                                • The hotel is fully responsible for providing all hotel-related services, including accommodations, amenities, and customer service.<br />
                                • Prime Vista Journey acts solely as an intermediary and does not assume responsibility for any hotel services.<br />
                                • We recommend guests independently verify hotel details such as: Location, Room types, Facilities.<br />
                                • Any concerns regarding the hotel's services must be addressed directly with the hotel management.<br />
                                • Prime Vista Journey is not liable for any dissatisfaction or issues during your hotel stay.<br />
                                • Check-in: 2:00 PM | Check-out: 12:00 PM (Early check-in and late check-out are subject to availability and additional charges).<br /><br />
                                <b>Airline Responsibility</b><br />
                                • Airlines are responsible for all changes, rescheduling, or cancellations to flight schedules.<br />
                                • Prime Vista Journey only acts as an intermediary for flight bookings and does not take responsibility for any airline modifications.<br />
                                • In case of flight changes, cancellations, or rescheduling, passengers must: Directly contact the airline for assistance. Stay updated with flight status and airline notifications.<br />
                                • Prime Vista Journey is not responsible for any inconvenience or additional costs incurred due to airline changes.<br /><br />
                                <b>Hotel Deposits and Taxes</b><br />
                                • Some hotels may require deposits or collect taxes at the time of check-in, as per their policy.<br />
                                • These payments are outside the control of Prime Vista Journey.
                            </p>
                        </section>

                        {/* FOOTER BANNER — Full page dark partner logo image */}
                        <section data-pdf-section data-pdf-newpage style={{ backgroundColor: "#000", padding: "0" }}>
                            <img
                                src="/qend.png"
                                alt="PrimeVistaJourney Partners Footer"
                                style={{ display: "block", width: "100%", height: "auto" }}
                            />
                        </section>
                    </article>
                </main>
            </div>
        </>
    );
}