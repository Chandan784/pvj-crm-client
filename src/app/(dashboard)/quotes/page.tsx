"use client";

import { useMemo, useState } from "react";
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
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";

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
    new Date(`${value}T12:00:00`).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const toggle = (key: string) =>
    setOpen((current) => ({ ...current, [key]: !current[key] }));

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
      <div className="quotation-page">
        <aside className="quotation-editor">
          <div className="quotation-editor-heading">
            <div>
              <h1>New quotation</h1>
              <p>Changes update the preview instantly.</p>
            </div>
            <Button variant="primary" onClick={() => window.print()}>
              <Download size={16} /> Print / PDF
            </Button>
          </div>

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
                      {["3 Star", "4 Star", "5 Star", "Luxury"].map((value) => (
                        <option key={value}>{value}</option>
                      ))}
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
              <ChevronDown className={open.itinerary ? "open" : ""} size={18} />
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
                                updateItinerary(index, meal, e.target.checked)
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
                    <div className="editable-list-row" key={item}>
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
                    <div className="editable-list-row" key={item}>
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
            <small>A4</small>
          </div>
          <article className="quotation-preview">
            <section className="quotation-cover">
              <div className="quotation-brand">
                PERFECT ITINERARY FOR YOUR TRIP!
              </div>
              <div className="quotation-cover-photo">
                <span className="quotation-script">days in</span>
                <strong>{destination}</strong>
              </div>
              <div className="quotation-cover-content">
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
                    <b>vikram</b>
                    <span>Call: 8506088808</span>
                    <span>Email: vikram.vikram@travellandindia.com</span>
                  </div>
                  <small>
                    Quotation created on {new Date().toLocaleString("en-GB")}
                  </small>
                </div>
              </div>
            </section>

            <section className="quotation-document-section">
              <h3>STAYS</h3>
              <div className="quotation-hotel">
                <b>{hotel}</b>
                <span>{destination}</span>
                <small>{hotelStars}</small>
                <p>
                  Check-In: {formatDate(departureDate)} | Check-Out:{" "}
                  {formatDate(checkOutDate)}
                </p>
                <div className="quotation-room">
                  <b>Room 1</b>
                  <span>{room}</span>
                  <span>
                    {adults} Adults{children ? `, ${children} Children` : ""}
                  </span>
                  <span>
                    Breakfast: Included · Lunch: Not Included · Dinner: Not
                    Included
                  </span>
                </div>
              </div>
              <p className="quotation-note">
                Rooms and rates are subject to availability.
              </p>
            </section>

            <section className="quotation-document-section">
              <h3>FLIGHTS</h3>
              <p>Flight details will be added from package/flight data.</p>
              <p className="quotation-note">
                Prices are dynamic and can change at any point of time.
              </p>
            </section>

            <section className="quotation-document-section">
              <h3>Itinerary</h3>
              {itinerary.map((item) => (
                <div className="quotation-itinerary-day" key={item.day}>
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

            <section className="quotation-document-section">
              <h3>VISA</h3>
              <p>{destination} Visa</p>
              <h3>Inclusions</h3>
              <ul className="quotation-check-list">
                {inclusions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <h3>Exclusions</h3>
              <ul className="quotation-cross-list">
                {exclusions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="quotation-document-section">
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
