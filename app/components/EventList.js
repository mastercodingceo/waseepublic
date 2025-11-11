"use client";

import Link from "next/link";
import React from "react";
import EventItem from "./EventItem";

export default function EventList({ events = [], mapLinkBase = "/map" }) {
  return (
    <div style={{
      display: "flex",
      flexWrap: "wrap",
      gap: 12,
      alignItems: "flex-start",
      marginTop: 6
    }}>
      {events.map((ev) => (
        <div key={ev.id || ev.storeName} style={{ width: "calc(50% - 6px)" /* 두 개씩 */ }}>
          <EventItem ev={ev} mapLinkBase={mapLinkBase} />
        </div>
      ))}
    </div>
  );
}
