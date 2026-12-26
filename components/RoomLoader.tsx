"use client";
import dynamic from "next/dynamic";
const Room = dynamic(() => import("./Room"), { ssr: false, loading: () => <p role="status">Loading video...</p> });
export default Room;
