// QuotesPage.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Plus,
  Trash2,
  Download,
  Eye,
  BedDouble,
  Plane,
  Map,
  Users,
  ListChecks,
  Send,
  Save,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { getCompanyProfile, type CompanyProfile } from "@/data/company";
import { createPortal } from "react-dom";

interface ApiDestination {
  id: number;
  country: string;
  state: string;
  slug: string;
  bannerImage?: string;
}

interface ApiPackage {
  id: number;
  destination_id: number;
  packageId?: string;
  title: string;
  duration?: string;
  startingFrom?: string;
  thumbnail?: string;
  inclusions?: string[];
  exclusions?: string[];
  itinerary?: unknown[];
}

interface ApiPackageDetail {
  package_id?: number;
  overview?: string;
  inclusions?: string[];
  exclusions?: string[];
  itinerary?: Array<{
    day?: string;
    title?: string;
    description?: string;
    meals?: string;
  }>;
  startingFrom?: string;
  duration?: string;
  title?: string;
  thumbnail?: string;
}

interface HotelItem {
  id: string;
  name: string;
  category: string;
  room: string;
  checkIn: string;
  checkOut: string;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
}

interface FlightItem {
  id: string;
  label: string;
  image: string;
}

const loadImageForCapture = async (url: string): Promise<string> => {
  if (!url || url.startsWith("data:")) return url;
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return url;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read image"));
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
};

const dummyItinerary = [
  {
    day: 1,
    date: "2026-02-22",
    title: "Arrival into Sharjah Airport - Check-in - Marina Dhow Cruise",
    description:
      "Meet at the airport and private transfer to the hotel. Evening Marina Dhow cruise with international buffet dinner and entertainment.",
    breakfast: false,
    lunch: false,
    dinner: true,
  },
  {
    day: 2,
    date: "2026-02-23",
    title: "Half Day City Tour + Aquarium + Burj Khalifa",
    description:
      "Explore historic and modern Dubai, Dubai Aquarium and the 124th floor observation deck at Burj Khalifa.",
    breakfast: true,
    lunch: false,
    dinner: false,
  },
  {
    day: 3,
    date: "2026-02-24",
    title: "Desert Safari with BBQ Dinner",
    description:
      "Dune bashing, camel ride, sandboarding and evening entertainment with BBQ dinner.",
    breakfast: true,
    lunch: false,
    dinner: true,
  },
];

const defaultInclusions = [
  "Accommodation",
  "Daily breakfast",
  "Return airport transfers",
  "Sightseeing as per itinerary",
  "Visa",
  "All applicable transfers",
];

const defaultExclusions = [
  "5% TCS",
  "Any meals not mentioned",
  "Tourism dirham",
];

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
  const [packagePerAdult, setPackagePerAdult] = useState(94750);
  const [flightPerAdult, setFlightPerAdult] = useState(21700);
  const [itinerary, setItinerary] = useState(dummyItinerary);
  const [inclusions, setInclusions] = useState(defaultInclusions);
  const [exclusions, setExclusions] = useState(defaultExclusions);
  const [newInclusion, setNewInclusion] = useState("");
  const [newExclusion, setNewExclusion] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({
    trip: true,
    hotel: true,
    itinerary: true,
    fare: true,
  });
  const [company, setCompany] = useState<CompanyProfile>(getCompanyProfile());
  const [hotels, setHotels] = useState<HotelItem[]>([
    {
      id: "hotel-1",
      name: "Howard Johnson by Wyndham Bur Dubai",
      category: "4 Star",
      room: "1 x 1 Queen Bed, Non-Smoking",
      checkIn: "2026-02-22",
      checkOut: "2026-02-28",
      breakfast: true,
      lunch: false,
      dinner: false,
    },
  ]);
  const [flights, setFlights] = useState<FlightItem[]>([
    {
      id: "flight-1",
      label: "Mumbai - Sharjah / Dubai - Mumbai",
      image: "/pvjflight.jpeg",
    },
  ]);
  const [flightName, setFlightName] = useState("");
  const [flightImage, setFlightImage] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);
  const previewRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      setLeadId(params.get("leadId") ?? params.get("lead") ?? "");
      setQuotationId(params.get("quotationId") ?? "");
      const savedCompany = getCompanyProfile();
      setCompany(savedCompany);
      if (savedCompany.logo) {
        void loadImageForCapture(savedCompany.logo).then((logo) =>
          setCompany((current) => ({ ...current, logo })),
        );
      }
    });

    Promise.all([
      fetch("https://api.primevistajourney.com/api/destinations").catch(
        () => null,
      ),
      fetch("https://api.primevistajourney.com/api/packages").catch(() => null),
    ]).then(async ([destinationResponse, packageResponse]) => {
      try {
        const destinationData = destinationResponse?.ok
          ? await destinationResponse.json()
          : [];
        setDestinations(Array.isArray(destinationData) ? destinationData : []);
      } catch {
        setDestinations([]);
      }
      try {
        const packageData = packageResponse?.ok
          ? await packageResponse.json()
          : [];
        setPackages(Array.isArray(packageData) ? packageData : []);
      } catch {
        setPackages([]);
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!leadId) return;

    fetch(
      `https://api.primevistajourney.com/api/crm/leads/${leadId}/quotations`,
    )
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (result?.data) setSavedQuotations(result.data);
      })
      .catch(() => setSavedQuotations([]));

    fetch(`https://api.primevistajourney.com/api/crm/leads/${leadId}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        const lead = result?.data ?? result;
        if (lead?.name) {
          setLeadName(lead.name);
          setClientName(lead.name);
        }
        if (lead?.phone) setLeadPhone(String(lead.phone));
      })
      .catch(() => undefined);
  }, [leadId]);

  const filteredPackages = useMemo(
    () =>
      destinationId
        ? packages.filter(
            (item) => String(item.destination_id) === destinationId,
          )
        : packages,
    [destinationId, packages],
  );

  const selectDestination = (id: string) => {
    setDestinationId(id);
    setPackageId("");
    const selected = destinations.find((item) => String(item.id) === id);
    if (selected) {
      setDestination(selected.state || selected.country);
      void loadImageForCapture(selected.bannerImage ?? "").then(
        setDestinationImage,
      );
    }
  };

  const selectPackage = async (id: string) => {
    setPackageId(id);
    const selected = packages.find((item) => String(item.id) === id);
    if (!selected) return;

    setHotel(selected.title);
    void loadImageForCapture(selected.thumbnail ?? "").then(setPackageImage);

    if (selected.startingFrom)
      setPackagePerAdult(Number(selected.startingFrom) || 0);

    const durationMatch = selected.duration?.match(/(\d+)/);
    if (durationMatch) setNights(Math.max(1, Number(durationMatch[1]) - 1));

    const detailKey =
      selected.packageId && /^\d+$/.test(selected.packageId)
        ? selected.packageId
        : String(selected.id);

    try {
      const response = await fetch(
        `https://api.primevistajourney.com/api/package-details/${detailKey}`,
      );
      if (!response.ok) return;

      const result = await response.json();
      const detail: ApiPackageDetail | undefined = result?.data ?? result;
      if (!detail) return;

      if (Array.isArray(detail.inclusions)) setInclusions(detail.inclusions);
      if (Array.isArray(detail.exclusions)) setExclusions(detail.exclusions);

      if (Array.isArray(detail.itinerary)) {
        setItinerary(
          detail.itinerary.map((item, index) => {
            const dayNumber =
              Number(String(item.day ?? "").match(/\d+/)?.[0]) || index + 1;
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
          }),
        );
      }

      if (detail.startingFrom)
        setPackagePerAdult(Number(detail.startingFrom) || 0);

      if (detail.duration) {
        const match = detail.duration.match(/(\d+)/);
        if (match) setNights(Math.max(1, Number(match[0]) - 1));
      }
    } catch {
      // Keep package summary values if detailed itinerary is unavailable.
    }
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

  const checkOutDate = useMemo(() => {
    const date = new Date(`${departureDate}T12:00:00`);
    date.setDate(date.getDate() + nights);
    return date.toISOString().slice(0, 10);
  }, [departureDate, nights]);

  const formatMoney = (value: number) =>
    `INR ${Math.round(value).toLocaleString("en-IN")}`;

  const formatDate = (value: string) =>
    new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const toggle = (key: string) =>
    setOpen((current) => ({ ...current, [key]: !current[key] }));

  const quotationPayload = {
    title: `${destination} - ${clientName}`,
    currency: "INR",
    trip_data: {
      clientName,
      destination,
      destinationId,
      packageId,
      departureDate,
      nights,
      adults,
      children,
      hotel,
      hotelStars,
      room,
    },
    itinerary,
    hotels: [{ name: hotel, category: hotelStars, room }],
    flights: [],
    inclusions,
    exclusions,
    fare_summary: {
      packagePerAdult,
      packageTotal,
      flightPerAdult,
      flightTotal,
    },
    policies: {},
    notes: "",
  };

  const saveQuotation = async () => {
    if (!leadId) {
      toast.error("Open this quotation from a lead to save it");
      return;
    }

    const endpoint = `https://api.primevistajourney.com/api/crm/leads/${leadId}/quotations`;

    let saveResponse = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(quotationPayload),
    });

    if (!saveResponse.ok) {
      saveResponse = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });

      if (!saveResponse.ok) {
        toast.error("Quotation API could not create a record");
        return;
      }
    }

    const result = await saveResponse.json();
    const savedQuotationId = result?.data?.id;

    if (savedQuotationId) {
      const drafts = JSON.parse(
        localStorage.getItem("crm.quotationDrafts") ?? "{}",
      ) as Record<string, unknown>;

      drafts[String(savedQuotationId)] = {
        leadId,
        payload: quotationPayload,
      };

      localStorage.setItem("crm.quotationDrafts", JSON.stringify(drafts));

      const updateResponse = await fetch(
        `${endpoint}/${savedQuotationId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(quotationPayload),
        },
      );

      if (!updateResponse.ok) {
        toast.warning(
          "API record created; detailed fields are stored locally until the quotation field contract is available.",
        );
      }
    }

    toast.success("Quotation record saved");

    const refresh = await fetch(endpoint);
    const refreshResult = refresh.ok ? await refresh.json() : null;
    if (refreshResult?.data) setSavedQuotations(refreshResult.data);
  };

  const sendToWhatsApp = () => {
    if (!leadPhone) {
      toast.error("This lead does not have a phone number");
      return;
    }

    const message = [
      `Quotation for ${clientName}`,
      `${destination} · ${nights} nights / ${duration} days`,
      `Package: ${
        packages.find((item) => String(item.id) === packageId)?.title || hotel
      }`,
      `Estimated package fare: ${formatMoney(packageTotal)}`,
      "Please reply to confirm and we will share the detailed quotation.",
    ].join("\n");

    window.open(
      `https://wa.me/${leadPhone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const downloadPdf = async () => {
    if (pdfLoading) return;

    if (!previewRef.current) {
      toast.error("Quotation preview is not ready");
      return;
    }

    const preview = previewRef.current;
setPdfLoading(true);
setPdfProgress(5);

try {
  // Allow React to render the modal before starting PDF generation.
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => resolve()),
    ),
  );

  setPdfProgress(10);

      setPdfProgress(15);

      const canvas = await html2canvas(preview, {
        scale: 3,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        width: preview.scrollWidth,
        height: preview.scrollHeight,
        windowWidth: preview.scrollWidth,
        windowHeight: preview.scrollHeight,
        onclone: (clonedDocument) => {
          const cloned = clonedDocument.querySelector<HTMLElement>(
            ".quotation-preview",
          );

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
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pageWidth = pdf.internal.pageSize.getWidth();

      // PDF margins
      const marginLeft = 10;
      const marginRight = 10;
      const marginTop = 4;
      const marginBottom = 10;

      const printableWidth = pageWidth - marginLeft - marginRight;
      const printableHeight =
        pdf.internal.pageSize.getHeight() - marginTop - marginBottom;

      const sourcePageHeight = Math.floor(
        (canvas.width * printableHeight) / printableWidth,
      );

      // Find section boundaries
      const previewRect = preview.getBoundingClientRect();
      const cssToCanvasScale = canvas.width / previewRect.width;

      const safeBreaks = Array.from(
        preview.querySelectorAll<HTMLElement>("[data-pdf-section]"),
      )
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return Math.round(
            (rect.top - previewRect.top) * cssToCanvasScale,
          );
        })
        .filter(
          (position) => position > 0 && position < canvas.height,
        )
        .sort((a, b) => a - b);

      let sourceY = 0;
      let pageIndex = 0;

      while (sourceY < canvas.height) {
        const hardEnd = Math.min(
          sourceY + sourcePageHeight,
          canvas.height,
        );

        let sourceEnd = hardEnd;

        if (hardEnd < canvas.height) {
          const earliestGoodBreak =
            sourceY + Math.floor(sourcePageHeight * 0.65);

          const candidates = safeBreaks.filter(
            (position) =>
              position >= earliestGoodBreak &&
              position <= hardEnd,
          );

          if (candidates.length > 0) {
            sourceEnd = candidates[candidates.length - 1];
          }
        }

        if (sourceEnd <= sourceY) sourceEnd = hardEnd;

        const sliceHeight = sourceEnd - sourceY;
        const pageCanvas = document.createElement("canvas");

        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeight;

        const context = pageCanvas.getContext("2d");

        if (!context) {
          throw new Error("Unable to prepare PDF page");
        }

        context.fillStyle = "#ffffff";
        context.fillRect(
          0,
          0,
          pageCanvas.width,
          pageCanvas.height,
        );

        context.drawImage(
          canvas,
          0,
          sourceY,
          canvas.width,
          sliceHeight,
          0,
          0,
          pageCanvas.width,
          pageCanvas.height,
        );

        if (pageIndex > 0) pdf.addPage();

        const renderedHeight =
          (sliceHeight * printableWidth) / canvas.width;

        pdf.addImage(
          pageCanvas.toDataURL("image/jpeg", 0.95),
          "JPEG",
          marginLeft,
          marginTop,
          printableWidth,
          Math.min(renderedHeight, printableHeight),
          undefined,
          "FAST",
        );

        sourceY = sourceEnd;
        pageIndex++;

        const pageProgress =
          45 + Math.round((sourceY / canvas.height) * 45);

        setPdfProgress(Math.min(pageProgress, 90));

        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
      }

      setPdfProgress(95);

      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );

      pdf.save(
        `PVJ-Quotation-${clientName.replace(
          /[^a-z0-9]+/gi,
          "-",
        )}.pdf`,
      );

      setPdfProgress(100);
      toast.success("PDF downloaded successfully");
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Unable to generate PDF. Please try again.");
    } finally {
      window.setTimeout(() => {
        setPdfLoading(false);
        setPdfProgress(0);
      }, 900);
    }
  };

  const updateItinerary = (
    index: number,
    field: "title" | "description" | "breakfast" | "lunch" | "dinner",
    value: string | boolean,
  ) =>
    setItinerary((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );

  const addItineraryDay = () =>
    setItinerary((current) => {
      const day = current.length + 1;
      const date = new Date(`${departureDate}T12:00:00`);
      date.setDate(date.getDate() + day - 1);

      return [
        ...current,
        {
          day,
          date: date.toISOString().slice(0, 10),
          title: "New activity",
          description: "Activity description",
          breakfast: true,
          lunch: false,
          dinner: false,
        },
      ];
    });

  return (
    <>
      <Header
        title="Quotation Builder"
        subtitle="Create and preview travel quotations."
      />

   {pdfLoading &&
  typeof document !== "undefined" &&
  createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Generating quotation PDF"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(5px)",
        padding: "20px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "#ffffff",
          borderRadius: "18px",
          padding: "32px",
          textAlign: "center",
          boxShadow: "0 25px 80px rgba(0,0,0,0.25)",
          color: "#172033",
        }}
      >
        <div
          style={{
            width: "58px",
            height: "58px",
            borderRadius: "16px",
            background: "#eaf2ff",
            color: "#2563eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 18px",
          }}
        >
          <Download size={27} />
        </div>

        <h3 style={{ fontSize: "20px", fontWeight: 700 }}>
          {pdfProgress === 100
            ? "Download complete!"
            : "Generating your quotation"}
        </h3>

        <p style={{ color: "#64748b", fontSize: "14px", marginTop: "8px" }}>
          {pdfProgress === 100
            ? "Your PDF is ready."
            : "Please wait while we prepare your PDF."}
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "28px",
            marginBottom: "10px",
            fontSize: "13px",
          }}
        >
          <span style={{ color: "#64748b" }}>
            {pdfProgress === 100 ? "Completed" : "Processing"}
          </span>

          <strong style={{ color: "#2563eb" }}>{pdfProgress}%</strong>
        </div>

        <div
          style={{
            height: "10px",
            background: "#e8edf5",
            borderRadius: "20px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${pdfProgress}%`,
              background: "linear-gradient(90deg, #2563eb, #60a5fa)",
              borderRadius: "20px",
              transition: "width 0.3s ease",
            }}
          />
        </div>

        <p style={{ color: "#94a3b8", fontSize: "12px", marginTop: "18px" }}>
          Please don't close this page.
        </p>
      </div>
    </div>,
    document.body,
  )}

      <div className="quotation-page">
        <aside className="quotation-editor">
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
                    setQuotationId(e.target.value);
                    if (!e.target.value) return;

                    const drafts = JSON.parse(
                      localStorage.getItem("crm.quotationDrafts") ?? "{}",
                    ) as Record<
                      string,
                      {
                        payload?: {
                          trip_data?: {
                            clientName?: string;
                            destination?: string;
                            departureDate?: string;
                            nights?: number;
                            adults?: number;
                            children?: number;
                            hotel?: string;
                            hotelStars?: string;
                            room?: string;
                          };
                          itinerary?: typeof dummyItinerary;
                          inclusions?: string[];
                          exclusions?: string[];
                          fare_summary?: {
                            packagePerAdult?: number;
                            flightPerAdult?: number;
                          };
                        };
                      }
                    >;

                    const payload = drafts[e.target.value]?.payload;

                    if (!payload) {
                      toast.info(`Quotation #${e.target.value} selected`);
                      return;
                    }

                    const trip = payload.trip_data;

                    if (trip?.clientName) setClientName(trip.clientName);
                    if (trip?.destination) setDestination(trip.destination);
                    if (trip?.departureDate)
                      setDepartureDate(trip.departureDate);
                    if (trip?.nights) setNights(trip.nights);
                    if (trip?.adults) setAdults(trip.adults);

                    if (typeof trip?.children === "number")
                      setChildren(trip.children);

                    if (trip?.hotel) setHotel(trip.hotel);
                    if (trip?.hotelStars) setHotelStars(trip.hotelStars);
                    if (trip?.room) setRoom(trip.room);

                    if (payload.itinerary) setItinerary(payload.itinerary);
                    if (payload.inclusions) setInclusions(payload.inclusions);
                    if (payload.exclusions) setExclusions(payload.exclusions);

                    if (payload.fare_summary?.packagePerAdult)
                      setPackagePerAdult(
                        payload.fare_summary.packagePerAdult,
                      );

                    if (payload.fare_summary?.flightPerAdult)
                      setFlightPerAdult(payload.fare_summary.flightPerAdult);

                    toast.success(`Quotation #${e.target.value} loaded`);
                  }}
                >
                  <option value="">
                    Saved quotations ({savedQuotations.length})
                  </option>

                  {savedQuotations.map((quotation) => (
                    <option value={String(quotation.id)} key={quotation.id}>
                      #{quotation.id} · {quotation.status || "DRAFT"}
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
                <select
                  value={destinationId}
                  onChange={(e) => selectDestination(e.target.value)}
                >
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
                    <option value={String(item.id)} key={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="quotation-section">
            <button
              className="quotation-section-heading"
              onClick={() => toggle("trip")}
            >
              <span>
                <Users size={17} /> Trip details
              </span>
              <ChevronDown className={open.trip ? "open" : ""} size={18} />
            </button>

            {open.trip && (
              <div className="quotation-fields">
                <label>
                  Client name
                  <input
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                  />
                </label>

                <label>
                  Destination
                  <input
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  />
                </label>

                <div className="quotation-field-grid">
                  <label>
                    Departure date
                    <input
                      type="date"
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                    />
                  </label>

                  <label>
                    Nights
                    <input
                      type="number"
                      min="1"
                      value={nights}
                      onChange={(e) => setNights(Number(e.target.value))}
                    />
                  </label>
                </div>

                <div className="quotation-field-grid">
                  <label>
                    Adults
                    <input
                      type="number"
                      min="1"
                      value={adults}
                      onChange={(e) => setAdults(Number(e.target.value))}
                    />
                  </label>

                  <label>
                    Children
                    <input
                      type="number"
                      min="0"
                      value={children}
                      onChange={(e) => setChildren(Number(e.target.value))}
                    />
                  </label>
                </div>

                <div className="auto-summary">
                  Auto: {duration} days · {nights} nights · {travellers}{" "}
                  travellers
                </div>
              </div>
            )}
          </section>

          <section className="quotation-section">
            <button
              className="quotation-section-heading"
              onClick={() => toggle("hotel")}
            >
              <span>
                <BedDouble size={17} /> Stay
              </span>
              <ChevronDown className={open.hotel ? "open" : ""} size={18} />
            </button>

            {open.hotel && (
              <div className="quotation-fields">
                <label>
                  Hotel name
                  <input
                    value={hotel}
                    onChange={(e) => setHotel(e.target.value)}
                  />
                </label>

                <div className="quotation-field-grid">
                  <label>
                    Category
                    <select
                      value={hotelStars}
                      onChange={(e) => setHotelStars(e.target.value)}
                    >
                      {["3 Star", "4 Star", "5 Star", "Luxury"].map(
                        (value) => (
                          <option key={value}>{value}</option>
                        ),
                      )}
                    </select>
                  </label>

                  <label>
                    Room
                    <input
                      value={room}
                      onChange={(e) => setRoom(e.target.value)}
                    />
                  </label>
                </div>

                <div className="quote-items-editor">
                  {hotels.map((item) => (
                    <div className="quote-item-row" key={item.id}>
                      <div>
                        <b>{item.name}</b>
                        <small>
                          {item.category} · {item.room}
                        </small>
                      </div>

                      <button
                        onClick={() =>
                          setHotels((current) =>
                            current.filter(
                              (hotelItem) => hotelItem.id !== item.id,
                            ),
                          )
                        }
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}

                  <button
                    className="add-row-button"
                    onClick={() =>
                      setHotels((current) => [
                        ...current,
                        {
                          id: `hotel-${Date.now()}`,
                          name: hotel,
                          category: hotelStars,
                          room,
                          checkIn: departureDate,
                          checkOut: checkOutDate,
                          breakfast: true,
                          lunch: false,
                          dinner: false,
                        },
                      ])
                    }
                  >
                    <Plus size={15} /> Add stay
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="quotation-section">
            <button
              className="quotation-section-heading"
              onClick={() => toggle("flights")}
            >
              <span>
                <Plane size={17} /> Flights
              </span>
              <ChevronDown className={open.flights ? "open" : ""} size={18} />
            </button>

            {open.flights && (
              <div className="quotation-fields">
                <div className="quote-items-editor">
                  {flights.map((item) => (
                    <div className="quote-flight-row" key={item.id}>
                      {item.image && <img src={item.image} alt={item.label} />}

                      <div>
                        <b>{item.label}</b>
                      </div>

                      <button
                        onClick={() =>
                          setFlights((current) =>
                            current.filter((flight) => flight.id !== item.id),
                          )
                        }
                        aria-label={`Remove ${item.label}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>

                <label>
                  Flight / route label
                  <input
                    value={flightName}
                    onChange={(e) => setFlightName(e.target.value)}
                    placeholder="Mumbai to Dubai"
                  />
                </label>

                <label>
                  Flight snapshot image URL
                  <input
                    value={flightImage}
                    onChange={(e) => setFlightImage(e.target.value)}
                    placeholder="https://..."
                  />
                </label>

                <label>
                  Or upload flight image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;

                      const reader = new FileReader();
                      reader.onload = () =>
                        setFlightImage(String(reader.result));
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>

                <button
                  className="add-row-button"
                  onClick={async () => {
                    if (!flightName.trim()) return;

                    const image = await loadImageForCapture(flightImage.trim());

                    setFlights((current) => [
                      ...current,
                      {
                        id: `flight-${Date.now()}`,
                        label: flightName.trim(),
                        image,
                      },
                    ]);

                    setFlightName("");
                    setFlightImage("");
                  }}
                >
                  <Plus size={15} /> Add flight snapshot
                </button>
              </div>
            )}
          </section>

          <section className="quotation-section">
            <button
              className="quotation-section-heading"
              onClick={() => toggle("itinerary")}
            >
              <span>
                <Map size={17} /> Itinerary
              </span>
              <ChevronDown
                className={open.itinerary ? "open" : ""}
                size={18}
              />
            </button>

            {open.itinerary && (
              <div className="itinerary-editor">
                {itinerary.map((item, index) => (
                  <div className="itinerary-editor-card" key={item.day}>
                    <div className="itinerary-editor-card-heading">
                      <b>Day {item.day}</b>

                      <button
                        onClick={() =>
                          setItinerary((current) =>
                            current.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          )
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <input
                      value={item.title}
                      onChange={(e) =>
                        updateItinerary(index, "title", e.target.value)
                      }
                    />

                    <textarea
                      value={item.description}
                      onChange={(e) =>
                        updateItinerary(index, "description", e.target.value)
                      }
                    />

                    <div className="meal-toggles">
                      {(["breakfast", "lunch", "dinner"] as const).map(
                        (meal) => (
                          <label key={meal}>
                            <input
                              type="checkbox"
                              checked={item[meal]}
                              onChange={(e) =>
                                updateItinerary(
                                  index,
                                  meal,
                                  e.target.checked,
                                )
                              }
                            />{" "}
                            {meal}
                          </label>
                        ),
                      )}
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
            <button
              className="quotation-section-heading"
              onClick={() => toggle("fare")}
            >
              <span>
                <Plane size={17} /> Fare & inclusions
              </span>
              <ChevronDown className={open.fare ? "open" : ""} size={18} />
            </button>

            {open.fare && (
              <div className="quotation-fields">
                <div className="quotation-field-grid">
                  <label>
                    Package / adult
                    <input
                      type="number"
                      value={packagePerAdult}
                      onChange={(e) =>
                        setPackagePerAdult(Number(e.target.value))
                      }
                    />
                  </label>

                  <label>
                    Flight / adult
                    <input
                      type="number"
                      value={flightPerAdult}
                      onChange={(e) =>
                        setFlightPerAdult(Number(e.target.value))
                      }
                    />
                  </label>
                </div>

                <div className="list-editor">
                  <b>
                    <ListChecks size={15} /> Inclusions
                  </b>

                  {inclusions.map((item, index) => (
                    <div className="editable-list-row" key={`${item}-${index}`}>
                      <input
                        value={item}
                        onChange={(e) =>
                          setInclusions((current) =>
                            current.map((value, i) =>
                              i === index ? e.target.value : value,
                            ),
                          )
                        }
                      />

                      <button
                        onClick={() =>
                          setInclusions((current) =>
                            current.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}

                  <div className="editable-list-row">
                    <input
                      value={newInclusion}
                      onChange={(e) => setNewInclusion(e.target.value)}
                      placeholder="Add inclusion"
                    />

                    <button
                      onClick={() => {
                        if (newInclusion.trim()) {
                          setInclusions((current) => [
                            ...current,
                            newInclusion.trim(),
                          ]);
                          setNewInclusion("");
                        }
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <div className="list-editor">
                  <b>Exclusions</b>

                  {exclusions.map((item, index) => (
                    <div className="editable-list-row" key={`${item}-${index}`}>
                      <input
                        value={item}
                        onChange={(e) =>
                          setExclusions((current) =>
                            current.map((value, i) =>
                              i === index ? e.target.value : value,
                            ),
                          )
                        }
                      />

                      <button
                        onClick={() =>
                          setExclusions((current) =>
                            current.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}

                  <div className="editable-list-row">
                    <input
                      value={newExclusion}
                      onChange={(e) => setNewExclusion(e.target.value)}
                      placeholder="Add exclusion"
                    />

                    <button
                      onClick={() => {
                        if (newExclusion.trim()) {
                          setExclusions((current) => [
                            ...current,
                            newExclusion.trim(),
                          ]);
                          setNewExclusion("");
                        }
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </aside>

        <main className="quotation-preview-shell">
          <div className="quotation-preview-toolbar">
            <span>
              <Eye size={16} /> Live preview
            </span>

            <div className="quotation-preview-actions">
              {leadId && (
                <Button variant="secondary" onClick={saveQuotation}>
                  <Save size={14} /> Save
                </Button>
              )}

              <Button variant="secondary" onClick={sendToWhatsApp}>
                <Send size={14} /> WhatsApp
              </Button>

              <Button
                variant="primary"
                onClick={downloadPdf}
                disabled={pdfLoading}
              >
                <Download size={14} />
                {pdfLoading ? "Generating PDF..." : "Download PDF"}
              </Button>
            </div>
          </div>

          <article className="quotation-preview" ref={previewRef}>
            <section className="quotation-cover">
              <div className="quotation-brand">
                {company.logo && (
                  <img src={company.logo} alt={company.name} />
                )}
                <span>PERFECT ITINERARY FOR YOUR TRIP!</span>
              </div>

              <div
                className="quotation-cover-photo"
                data-pdf-section
                style={
                  packageImage || destinationImage
                    ? {
                        backgroundImage: `linear-gradient(#15263a22,#15263a22), url("${packageImage || destinationImage}")`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }
                    : undefined
                }
              >
                <span className="quotation-script">days in</span>
                <strong>{destination}</strong>
              </div>

              <div className="quotation-cover-content" data-pdf-section>
                <h2>
                  {clientName}&apos;s {duration} Days trip to{" "}
                  <b>{destination}</b>
                </h2>

                <div className="quotation-nights">
                  {nights}
                  <span>
                    Nights in
                    <br />
                    <b>{destination}</b>
                  </span>
                </div>

                <div className="quotation-facts">
                  <div>
                    <b>DEPARTURE:</b>
                    <span>{formatDate(departureDate)}</span>
                  </div>
                  <div>
                    <b>DURATION:</b>
                    <span>
                      {nights} nights, {duration} days
                    </span>
                  </div>
                  <div>
                    <b>TRAVELLERS:</b>
                    <span>
                      {adults} Adults{children ? `, ${children} Children` : ""}
                    </span>
                  </div>
                  <div>
                    <b>INCLUSIONS:</b>
                    <span>Land package · Hotel · Flight · Visa</span>
                  </div>
                </div>

                <div className="quotation-agent">
                  <div>
                    <small>Curated by</small>
                    <b>{company.name}</b>
                    <span>Call: {company.phone}</span>
                    <span>Email: {company.email}</span>
                  </div>

                  <small>
                    Quotation created on{" "}
                    {new Intl.DateTimeFormat("en-IN", {
                      timeZone: "Asia/Kolkata",
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    }).format(new Date())}
                  </small>
                </div>
              </div>
            </section>

            <section className="quotation-document-section" data-pdf-section>
              <h3>STAYS</h3>

              {hotels.map((item) => (
                <div className="quotation-hotel" key={item.id}>
                  <b>{item.name}</b>
                  <span>{destination}</span>
                  <small>{item.category}</small>
                  <p>
                    Check-In: {formatDate(item.checkIn)} | Check-Out:{" "}
                    {formatDate(item.checkOut)}
                  </p>

                  <div className="quotation-room">
                    <b>Room 1</b>
                    <span>{item.room}</span>
                    <span>
                      {adults} Adults{children ? `, ${children} Children` : ""}
                    </span>
                    <span>
                      Breakfast: {item.breakfast ? "Included" : "Not Included"}{" "}
                      · Lunch: {item.lunch ? "Included" : "Not Included"} ·
                      Dinner: {item.dinner ? "Included" : "Not Included"}
                    </span>
                  </div>
                </div>
              ))}

              <p className="quotation-note">
                Rooms and rates are subject to availability.
              </p>
            </section>

            <section className="quotation-document-section" data-pdf-section>
              <h3>FLIGHTS</h3>

              {flights.map((item) =>
                item.image ? (
                  <img
                    className="quotation-flight-snapshot"
                    src={item.image}
                    alt={item.label}
                    key={item.id}
                  />
                ) : (
                  <div className="quotation-flight-name" key={item.id}>
                    {item.label}
                  </div>
                ),
              )}

              <p className="quotation-note">
                Prices are dynamic and can change at any point of time.
              </p>
            </section>

            <section className="quotation-document-section">
              <h3>Itinerary</h3>

              {itinerary.map((item) => (
                <div
                  className="quotation-itinerary-day"
                  data-pdf-section
                  key={item.day}
                >
                  <div className="quotation-day-label">
                    <span>Day</span>
                    <b>{item.day}</b>
                    <small>{formatDate(item.date)}</small>
                  </div>

                  <h4>{item.title}</h4>
                  <p>{item.description}</p>

                  <div className="quotation-meals">
                    <span className={item.breakfast ? "included" : ""}>
                      Breakfast: {item.breakfast ? "Included" : "Not Included"}
                    </span>
                    <span className={item.lunch ? "included" : ""}>
                      Lunch: {item.lunch ? "Included" : "Not Included"}
                    </span>
                    <span className={item.dinner ? "included" : ""}>
                      Dinner: {item.dinner ? "Included" : "Not Included"}
                    </span>
                  </div>
                </div>
              ))}
            </section>

            <section className="quotation-document-section" data-pdf-section>
              <h3>VISA</h3>
              <p>{destination} Visa</p>

              <h3>Inclusions</h3>
              <ul className="quotation-check-list">
                {inclusions.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>

              <h3>Exclusions</h3>
              <ul className="quotation-cross-list">
                {exclusions.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="quotation-document-section" data-pdf-section>
              <h3>Fare Summary</h3>

              <div className="quotation-fare">
                <div>
                  <b>Travellers:</b>
                  <span>
                    {travellers} {travellers === 1 ? "Adult" : "Travellers"}
                  </span>
                </div>
                <div>
                  <b>Per Adult:</b>
                  <span>{formatMoney(packagePerAdult)}</span>
                </div>
                <div>
                  <b>Package Total:</b>
                  <span>{formatMoney(packageTotal)}</span>
                </div>
              </div>

              <div className="quotation-fare">
                <div>
                  <b>Travellers:</b>
                  <span>{travellers} Travellers</span>
                </div>
                <div>
                  <b>Per Adult:</b>
                  <span>{formatMoney(flightPerAdult)}</span>
                </div>
                <div>
                  <b>Flight Total:</b>
                  <span>{formatMoney(flightTotal)}</span>
                </div>
              </div>
            </section>
          </article>
        </main>
      </div>
    </>
  );
}
